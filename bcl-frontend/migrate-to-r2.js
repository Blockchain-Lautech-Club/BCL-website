/**
 * Migrate Gallery Photos from Cloudinary CDN -> Cloudflare R2
 *
 * Prerequisites in .env.local:
 *   R2_ACCOUNT_ID=...
 *   R2_ACCESS_KEY_ID=...
 *   R2_SECRET_ACCESS_KEY=...
 *   R2_BUCKET_NAME=bcl-gallery
 *   R2_PUBLIC_URL=https://pub-xxxx.r2.dev
 *
 * Run:
 *   cd bcl-frontend && node migrate-to-r2.js
 */
const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');

// Load .env.local
const env = {};
if (fs.existsSync('.env.local')) {
  fs.readFileSync('.env.local', 'utf8')
    .split('\n')
    .forEach((line) => {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) {
        let val = match[2].trim();
        if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
        env[match[1].trim()] = val;
      }
    });
}

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID || env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID || env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY || env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME || env.R2_BUCKET_NAME || 'bcl-gallery';
const R2_PUBLIC_URL = (process.env.R2_PUBLIC_URL || env.R2_PUBLIC_URL || '').replace(/\/+$/, '');

if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_PUBLIC_URL) {
  console.error('Missing R2 credentials in .env.local!');
  console.error('Required: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL');
  process.exit(1);
}

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

const CONCURRENCY = 10;

// Convert Cloudinary optimized URL to 2K HD or original URL for migration
function getSourceUrl(url) {
  if (!url) return '';
  // Use w_2000,q_auto:best,f_auto (crisp 2K HD, ~200-500KB each so all 3500+ photos easily fit under 10GB!)
  if (url.includes('res.cloudinary.com')) {
    return url.replace(/\/upload\/(?:w_\d+,q_auto(?::\w+)?,f_auto\/)?/, '/upload/w_2000,q_auto:best,f_jpg/');
  }
  return url;
}

function getKeyFromCloudinaryUrl(folderKey, img, idx) {
  const safeBase = (img.public_id || `photo_${idx}`)
    .replace(/^gallery\//, '')
    .replace(/[^a-zA-Z0-9/_-]/g, '_');
  // Avoid duplicating folder prefix if public_id already includes it
  if (safeBase.includes('/')) {
    return `gallery/${safeBase}.jpg`;
  }
  return `${folderKey}/${safeBase}.jpg`;
}

async function existsInR2(key) {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }));
    return true;
  } catch {
    return false;
  }
}

async function migrateItem(task) {
  const { key, sourceUrl } = task;
  try {
    if (await existsInR2(key)) {
      return { ok: true, skipped: true, key };
    }

    const res = await fetch(sourceUrl);
    if (!res.ok) {
      return { ok: false, key, error: `HTTP ${res.status}` };
    }
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    await s3.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: key,
        Body: buffer,
        ContentType: 'image/jpeg',
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );
    return { ok: true, skipped: false, key, bytes: buffer.length };
  } catch (err) {
    return { ok: false, key, error: err.message || String(err) };
  }
}

async function run() {
  const catalogPath = path.join(__dirname, 'lib', 'gallery-catalog.json');
  const imagesPath = path.join(__dirname, 'lib', 'gallery-images.json');

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const imagesStore = JSON.parse(fs.readFileSync(imagesPath, 'utf8'));

  // Build deduplicated upload map: sourceUrl -> key
  const uniqueTasks = new Map();
  const urlMap = new Map(); // oldUrl -> newR2Url

  for (const [folderKey, imgs] of Object.entries(imagesStore)) {
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      if (!img.url || !img.url.includes('res.cloudinary.com')) continue;

      const sourceUrl = getSourceUrl(img.url);
      let key = uniqueTasks.get(sourceUrl)?.key;
      if (!key) {
        key = getKeyFromCloudinaryUrl(folderKey, img, i);
        uniqueTasks.set(sourceUrl, { key, sourceUrl });
      }
      const r2Url = `${R2_PUBLIC_URL}/${key.split('/').map(encodeURIComponent).join('/')}`;
      urlMap.set(img.url, r2Url);
    }
  }

  const tasks = Array.from(uniqueTasks.values());
  console.log(`Found ${tasks.length} unique photos to migrate to Cloudflare R2 (${R2_BUCKET_NAME})...`);

  let done = 0;
  let skipped = 0;
  let failed = 0;
  let totalBytes = 0;

  for (let i = 0; i < tasks.length; i += CONCURRENCY) {
    const batch = tasks.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map(migrateItem));
    for (const r of results) {
      if (r.ok) {
        done++;
        if (r.skipped) skipped++;
        if (r.bytes) totalBytes += r.bytes;
      } else {
        failed++;
        console.error(`  ❌ Failed ${r.key}: ${r.error}`);
      }
    }
    const mb = (totalBytes / (1024 * 1024)).toFixed(1);
    console.log(`Progress: ${done + failed}/${tasks.length} (${done} ok, ${skipped} already in R2, ${failed} failed, ${mb} MB uploaded)`);
  }

  if (failed > 0) {
    console.warn(`\n⚠️ ${failed} photos failed. Re-run node migrate-to-r2.js to retry failed items before updating JSONs.`);
    process.exit(1);
  }

  // Update gallery-images.json
  for (const imgs of Object.values(imagesStore)) {
    for (const img of imgs) {
      const mapped = urlMap.get(img.url);
      if (mapped) img.url = mapped;
    }
  }

  // Update gallery-catalog.json covers
  for (const album of catalog) {
    if (album.subfolders && album.subfolders.length > 0) {
      for (const sf of album.subfolders) {
        const imgs = imagesStore[sf.path];
        if (imgs && imgs.length > 0) {
          sf.coverImage = imgs[0].url;
        }
      }
      if (album.subfolders[0]?.coverImage) {
        album.coverImage = album.subfolders[0].coverImage;
      }
    } else {
      const imgs = imagesStore[album.path];
      if (imgs && imgs.length > 0) {
        album.coverImage = imgs[0].url;
      }
    }
  }

  fs.writeFileSync(imagesPath, JSON.stringify(imagesStore, null, 2), 'utf8');
  fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2), 'utf8');

  console.log('\n🎉 Migration complete! All gallery-images.json and gallery-catalog.json URLs now point to Cloudflare R2.');
}

run();
