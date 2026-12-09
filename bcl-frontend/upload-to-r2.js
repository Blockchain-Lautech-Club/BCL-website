/**
 * Upload Local Photos (Any Size — No 10MB Limit!) -> Cloudflare R2
 *
 * Usage:
 *   cd bcl-frontend && node upload-to-r2.js "/path/to/confluence2.0"
 *   (or for a single track):
 *   cd bcl-frontend && node upload-to-r2.js "/path/to/Human Layer" "gallery/confluence2.0/Human Layer"
 *
 * Automatically uploads all images (including >10MB originals) to R2,
 * skips duplicates, and updates gallery-images.json & gallery-catalog.json.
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
  console.error('Missing R2 credentials in .env.local');
  process.exit(1);
}

const sourceDir = process.argv[2];
const targetPrefix = process.argv[3] || 'gallery/confluence2.0';

if (!sourceDir || !fs.existsSync(sourceDir)) {
  console.error('Usage: node upload-to-r2.js "/path/to/photos" [target-folder-prefix]');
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

const IMAGE_EXT = /\.(jpg|jpeg|png|webp)$/i;
const CONCURRENCY = 8;

function collectFiles(dir, rel = '') {
  const results = [];
  for (const item of fs.readdirSync(dir)) {
    if (item.startsWith('.')) continue;
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      results.push(...collectFiles(full, rel ? `${rel}/${item}` : item));
    } else if (IMAGE_EXT.test(item)) {
      const folderKey = rel ? `${targetPrefix}/${rel}` : targetPrefix;
      const safeName = item.replace(/[^a-zA-Z0-9._-]/g, '_');
      results.push({
        filePath: full,
        folderKey,
        key: `${folderKey}/${safeName}`,
        publicId: path.parse(item).name,
        ext: path.extname(item).toLowerCase(),
      });
    }
  }
  return results;
}

async function existsInR2(key) {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }));
    return true;
  } catch {
    return false;
  }
}

async function uploadOne(file) {
  try {
    if (await existsInR2(file.key)) {
      return { ok: true, skipped: true, file };
    }
    const body = fs.readFileSync(file.filePath);
    const contentType =
      file.ext === '.png' ? 'image/png' : file.ext === '.webp' ? 'image/webp' : 'image/jpeg';

    await s3.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: file.key,
        Body: body,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );
    return { ok: true, skipped: false, file };
  } catch (err) {
    return { ok: false, file, error: err.message || String(err) };
  }
}

async function run() {
  const allFiles = collectFiles(sourceDir);
  console.log(`Found ${allFiles.length} images in ${sourceDir}`);

  const catalogPath = path.join(__dirname, 'lib', 'gallery-catalog.json');
  const imagesPath = path.join(__dirname, 'lib', 'gallery-images.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const imagesStore = JSON.parse(fs.readFileSync(imagesPath, 'utf8'));

  // Skip photos already in gallery-images.json (including Cloudinary-migrated _suffix public_ids)
  const files = allFiles.filter((f) => {
    const existing = imagesStore[f.folderKey] || [];
    return !existing.some(
      (x) => x.public_id === f.publicId || x.public_id.startsWith(`${f.publicId}_`)
    );
  });
  console.log(`Skipping ${allFiles.length - files.length} already in gallery; uploading ${files.length} missing/new photos...`);

  let uploaded = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < files.length; i += CONCURRENCY) {
    const batch = files.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map(uploadOne));
    for (const r of results) {
      if (r.ok) {
        if (r.skipped) skipped++;
        else uploaded++;

        const r2Url = `${R2_PUBLIC_URL}/${r.file.key.split('/').map(encodeURIComponent).join('/')}`;
        const list = (imagesStore[r.file.folderKey] = imagesStore[r.file.folderKey] || []);
        if (!list.some((x) => x.url === r2Url || x.public_id === r.file.publicId)) {
          list.push({
            public_id: r.file.publicId,
            url: r2Url,
            width: 2000,
            height: 1500,
          });
        }
      } else {
        failed++;
        console.error(`Failed ${r.file.filePath}: ${r.error}`);
      }
    }
    console.log(`Progress: ${uploaded + skipped + failed}/${files.length} (${uploaded} new, ${skipped} already in R2, ${failed} failed)`);
  }

  // Update counts in catalog
  for (const album of catalog) {
    if (album.subfolders && album.subfolders.length > 0) {
      let total = 0;
      for (const sf of album.subfolders) {
        if (imagesStore[sf.path]) {
          sf.count = imagesStore[sf.path].length;
        }
        total += sf.count || 0;
      }
      album.count = total;
    } else if (imagesStore[album.path]) {
      album.count = imagesStore[album.path].length;
    }
  }

  fs.writeFileSync(imagesPath, JSON.stringify(imagesStore, null, 2), 'utf8');
  fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2), 'utf8');
  console.log('\n✅ Done! Run: git add . && git commit -m "add >10MB photos" && git push origin main');
}

run();
