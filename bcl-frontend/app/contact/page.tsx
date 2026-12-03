"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Pill } from "@/components/section-intro"
import {
  MapPin,
  Mail,
  Phone,
  Clock,
  CheckCircle,
  Send,
  Users,
  Calendar,
  Images,
  ArrowRight,
  MessageSquare,
} from "lucide-react"
import { contact as contactData } from "@/lib/data.json"

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    category: "",
    message: "",
  })
  const [categoryError, setCategoryError] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.category) {
      setCategoryError(true)
      return
    }
    setCategoryError(false)
    setIsSubmitting(true)

    const primaryEmail = contactData.emails[0] || "blockchainlautech@gmail.com"
    const mailSubject = `[${formData.category.toUpperCase()}] ${formData.subject}`
    const mailBody = [
      `Name: ${formData.name}`,
      `Email: ${formData.email}`,
      formData.phone ? `Phone: ${formData.phone}` : null,
      `Inquiry Type: ${formData.category}`,
      "",
      formData.message,
    ]
      .filter((line) => line !== null)
      .join("\n")

    const mailtoUrl = `mailto:${primaryEmail}?subject=${encodeURIComponent(
      mailSubject
    )}&body=${encodeURIComponent(mailBody)}`
    window.location.href = mailtoUrl

    await new Promise((resolve) => setTimeout(resolve, 600))
    setIsSubmitting(false)
    setIsSubmitted(true)
  }

  const handleReset = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      subject: "",
      category: "",
      message: "",
    })
    setCategoryError(false)
    setIsSubmitted(false)
  }

  const contactCards = [
    {
      icon: MapPin,
      title: "Visit Us",
      iconBg: "bg-blue-50 text-blue-600",
      items: [{ label: contactData.address, href: null as string | null }],
    },
    {
      icon: Mail,
      title: "Email Us",
      iconBg: "bg-indigo-50 text-indigo-600",
      items: contactData.emails.map((email) => ({
        label: email,
        href: `mailto:${email}`,
      })),
    },
    {
      icon: Phone,
      title: "Call or WhatsApp",
      iconBg: "bg-emerald-50 text-emerald-600",
      items: contactData.phones.map((phone) => ({
        label: phone,
        href: `https://wa.me/${phone.replace(/[^0-9]/g, "")}`,
      })),
    },
    {
      icon: Clock,
      title: "Office Hours",
      iconBg: "bg-purple-50 text-purple-600",
      items: [
        { label: contactData.officeHours.weekdays, href: null },
        { label: contactData.officeHours.saturday, href: null },
        { label: contactData.officeHours.sunday, href: null },
      ],
    },
  ]

  const quickLinks = [
    {
      icon: Users,
      title: "Join the Club",
      description: "Become a member and start building with us on campus.",
      cta: "Join BCL",
      href: "/join",
    },
    {
      icon: Calendar,
      title: "Upcoming Events",
      description: "Explore our workshops, hackathons, and community meetups.",
      cta: "View Events",
      href: "/events",
    },
    {
      icon: Images,
      title: "Event Gallery",
      description: "Browse HD photos from Confluence and past club events.",
      cta: "Open Gallery",
      href: "/gallery",
    },
  ]

  if (isSubmitted) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-blue-50/60 via-white to-gray-50 flex items-center justify-center px-4 py-16">
        <Card className="w-full max-w-lg rounded-3xl border border-gray-100 shadow-xl text-center">
          <CardContent className="p-8 sm:p-12">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle className="h-9 w-9" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
              Message Ready to Send!
            </h1>
            <p className="text-gray-600 mb-8 leading-relaxed">
              Your email client has been opened with your message addressed to{" "}
              <span className="font-semibold text-gray-900">
                {contactData.emails[0]}
              </span>
              . We typically respond within 24 hours.
            </p>
            <div className="space-y-3">
              <Button
                onClick={handleReset}
                className="w-full h-12 rounded-full text-base font-semibold"
              >
                Send Another Message
              </Button>
              <Button
                variant="outline"
                asChild
                className="w-full h-12 rounded-full text-base bg-transparent"
              >
                <Link href="/">Return to Homepage</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50/50 via-white to-gray-50">
      {/* Hero Header */}
      <section className="relative overflow-hidden border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <Pill>Contact Us</Pill>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-gray-900 leading-[1.1]">
                Let&apos;s build and{" "}
                <span className="text-primary">connect</span> together.
              </h1>
              <p className="text-lg sm:text-xl text-gray-600 max-w-2xl leading-relaxed">
                Have questions about membership, partnerships, speaking
                opportunities, or upcoming events? Reach out to the Blockchain
                Club LAUTECH team.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-60 sm:h-72 lg:h-80 w-full overflow-hidden rounded-3xl shadow-xl ring-1 ring-gray-200/70">
                <Image
                  src="/event/confluence-4.jpg"
                  alt="Blockchain Club LAUTECH Community"
                  fill
                  priority
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center gap-2 text-white text-sm font-medium">
                  <MapPin className="h-4 w-4 shrink-0 text-blue-300" />
                  <span>LAUTECH Campus, Ogbomoso</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Info + Form */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Contact Details */}
          <div className="lg:col-span-5 space-y-5">
            {contactCards.map((card) => (
              <Card
                key={card.title}
                className="rounded-2xl border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow"
              >
                <CardContent className="p-5 sm:p-6 flex items-start gap-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}
                  >
                    <card.icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-bold text-gray-900 mb-1.5">
                      {card.title}
                    </h2>
                    <div className="space-y-1">
                      {card.items.map((item, idx) =>
                        item.href ? (
                          <a
                            key={idx}
                            href={item.href}
                            target={
                              item.href.startsWith("http") ? "_blank" : undefined
                            }
                            rel={
                              item.href.startsWith("http")
                                ? "noopener noreferrer"
                                : undefined
                            }
                            className="block text-sm sm:text-base text-gray-600 hover:text-primary font-medium transition-colors break-all"
                          >
                            {item.label}
                          </a>
                        ) : (
                          <p
                            key={idx}
                            className="text-sm sm:text-base text-gray-600 leading-relaxed"
                          >
                            {item.label}
                          </p>
                        )
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Community Socials Card */}
            <Card className="rounded-2xl border border-blue-100 bg-blue-50/50 shadow-sm">
              <CardContent className="p-5 sm:p-6">
                <h2 className="text-base font-bold text-gray-900 mb-2">
                  Follow Our Channels
                </h2>
                <p className="text-sm text-gray-600 mb-4">
                  Stay updated with announcements, cohorts, and event recaps.
                </p>
                <div className="flex flex-wrap gap-2">
                  {contactData.socials
                    .filter((social) => social.name !== "github")
                    .map((social) => (
                    <Link
                      key={social.name}
                      href={social.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-gray-700 shadow-xs ring-1 ring-gray-200 hover:bg-primary hover:text-white hover:ring-primary transition-all"
                    >
                      {social.name}
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7">
            <Card className="rounded-3xl border border-gray-100 bg-white shadow-xl">
              <CardContent className="p-6 sm:p-10">
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
                    Send us a message
                  </h2>
                </div>
                <p className="text-gray-600 mb-8">
                  Fill out the form below and our team will get back to you as
                  soon as possible.
                </p>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="name" className="text-gray-700 font-medium">
                        Full Name *
                      </Label>
                      <Input
                        id="name"
                        value={formData.name}
                        placeholder="John Doe"
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        className="mt-2 h-12 rounded-xl border-gray-200 bg-gray-50/60 focus:bg-white"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="email" className="text-gray-700 font-medium">
                        Email Address *
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        placeholder="example@gmail.com"
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        className="mt-2 h-12 rounded-xl border-gray-200 bg-gray-50/60 focus:bg-white"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="phone" className="text-gray-700 font-medium">
                        Phone Number
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        placeholder="+234 800 000 0000"
                        onChange={(e) =>
                          setFormData({ ...formData, phone: e.target.value })
                        }
                        className="mt-2 h-12 rounded-xl border-gray-200 bg-gray-50/60 focus:bg-white"
                      />
                    </div>

                    <div>
                      <Label
                        htmlFor="category"
                        className="text-gray-700 font-medium"
                      >
                        Inquiry Type *
                      </Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) => {
                          setFormData({ ...formData, category: value })
                          setCategoryError(false)
                        }}
                      >
                        <SelectTrigger
                          id="category"
                          className={`mt-2 h-12 rounded-xl bg-gray-50/60 focus:bg-white ${
                            categoryError ? "border-red-500" : "border-gray-200"
                          }`}
                        >
                          <SelectValue placeholder="Select inquiry type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="membership">
                            Membership Inquiry
                          </SelectItem>
                          <SelectItem value="events">
                            Event Information
                          </SelectItem>
                          <SelectItem value="partnership">
                            Partnership Opportunity
                          </SelectItem>
                          <SelectItem value="speaking">
                            Speaking Engagement
                          </SelectItem>
                          <SelectItem value="technical">
                            Technical Support
                          </SelectItem>
                          <SelectItem value="media">Media Inquiry</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      {categoryError && (
                        <p className="text-xs text-red-600 mt-1.5">
                          Please select an inquiry type.
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="subject" className="text-gray-700 font-medium">
                      Subject *
                    </Label>
                    <Input
                      id="subject"
                      value={formData.subject}
                      placeholder="Brief description of your inquiry"
                      onChange={(e) =>
                        setFormData({ ...formData, subject: e.target.value })
                      }
                      className="mt-2 h-12 rounded-xl border-gray-200 bg-gray-50/60 focus:bg-white"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="message" className="text-gray-700 font-medium">
                      Message *
                    </Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      placeholder="Tell us more about how we can help..."
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      className="mt-2 min-h-[150px] rounded-xl border-gray-200 bg-gray-50/60 p-4 focus:bg-white"
                      required
                      rows={5}
                    />
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    className="w-full h-13 rounded-full text-base font-semibold shadow-md hover:shadow-lg transition-all"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    {isSubmitting ? "Opening Email..." : "Send Message"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Quick Links Strip */}
      <section className="border-t border-gray-100 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {quickLinks.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group rounded-2xl border border-gray-100 bg-gray-50/60 p-6 transition-all hover:-translate-y-1 hover:bg-white hover:shadow-lg"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1.5">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-600 mb-4">{item.description}</p>
                <span className="inline-flex items-center text-sm font-semibold text-primary">
                  {item.cta}
                  <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
