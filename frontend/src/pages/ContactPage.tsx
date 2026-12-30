import { AlertCircle, ArrowUpRight, CheckCircle2, Instagram, MessageCircle, Send, Youtube } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { GlassCard, PageHero, RevealBlock } from '../components/GlassUI'
import { CREATOR_PROFILE } from '../data/siteData'
import { apiService, PublicApiError } from '../services/api'
import type { ContactSubmissionPayload, ContactSubmissionResponse, CreatorProfile } from '../types'

export function ContactPage() {
  const formRef = useRef<HTMLFormElement>(null)
  const submitLockRef = useRef(false)
  const [profile, setProfile] = useState<CreatorProfile>(CREATOR_PROFILE)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [inquiryType, setInquiryType] =
    useState<ContactSubmissionPayload['inquiryType']>('Student Help')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<ContactSubmissionResponse | null>(null)
  const [errorAnnouncement, setErrorAnnouncement] = useState('')

  useEffect(() => {
    let active = true
    apiService
      .getProfile()
      .then((data) => {
        if (active) setProfile(data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (submitLockRef.current || submitting) return
    const form = formRef.current
    if (!form) return
    if (!form.checkValidity()) {
      form.reportValidity()
      setErrorAnnouncement('Please review the highlighted fields before submitting.')
      return
    }
    setErrorAnnouncement('')
    submitLockRef.current = true
    setSubmitting(true)
    try {
      const composedMessage = phone.trim()
        ? `Phone: ${phone.trim()}\n\n${message.trim()}`
        : message.trim()
      const response = await apiService.submitContact({
        name: name.trim(),
        email: email.trim(),
        inquiryType,
        message: composedMessage,
      })
      setResult(response)
      setName('')
      setEmail('')
      setPhone('')
      setMessage('')
      form.reset()
    } catch (err) {
      setErrorAnnouncement(
        err instanceof PublicApiError
          ? `${err.message} Please retry or message ${profile.handle} on Instagram.`
          : 'Unable to confirm your message right now. Please try again.',
      )
    } finally {
      submitLockRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHero
        compact
        eyebrow="Contact"
        title="Start a conversation"
        subtitle="Questions about study resources, collaborations, or local business promotions? Send a message or connect on Instagram and YouTube."
      />

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="contact-grid grid gap-6 lg:grid-cols-12">
          <RevealBlock delay={0.05} className="contact-form min-w-0 lg:col-span-7">
            <GlassCard className="p-6 sm:p-8">
              <div aria-live="polite" className="visually-hidden">
                {errorAnnouncement}
              </div>

              {result ? (
                <div className="py-8 text-center">
                  <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#16D9A0]/18 text-[#057A57]">
                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <h2 className="heading-tight mt-4 text-2xl font-extrabold text-[#10121C]">
                    Message received
                  </h2>
                  <p className="mt-2 text-sm text-[#475569]">{result.message}</p>
                  <p className="mt-3 inline-flex rounded-full border border-[#16D9A0]/40 bg-[#16D9A0]/12 px-4 py-1.5 text-xs font-bold text-[#065F46]">
                    Reference: {result.referenceId}
                  </p>
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={() => setResult(null)}
                      className="glass-pill pressable min-h-[44px] rounded-full px-5 py-2.5 text-sm font-bold text-[#10121C]"
                    >
                      Send another message
                    </button>
                  </div>
                </div>
              ) : (
                <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="block text-sm font-semibold text-[#10121C]">
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        required
                        minLength={2}
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="field-input mt-1.5 min-h-[46px]"
                      />
                      <div className="field-error">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Enter your name (at least 2 characters).</span>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="block text-sm font-semibold text-[#10121C]">
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="field-input mt-1.5 min-h-[46px]"
                      />
                      <div className="field-error">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Enter a valid email address.</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-phone" className="block text-sm font-semibold text-[#10121C]">
                        Phone Number <span className="font-normal text-[#5B6476]">(optional)</span>
                      </label>
                      <input
                        id="contact-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 ..."
                        className="field-input mt-1.5 min-h-[46px]"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-type" className="block text-sm font-semibold text-[#10121C]">
                        Topic
                      </label>
                      <select
                        id="contact-type"
                        name="inquiryType"
                        value={inquiryType}
                        onChange={(e) =>
                          setInquiryType(e.target.value as ContactSubmissionPayload['inquiryType'])
                        }
                        className="field-input mt-1.5 min-h-[46px]"
                      >
                        <option value="Student Help">Student Help</option>
                        <option value="Business Promotion">Business Promotion</option>
                        <option value="Collaboration">Collaboration</option>
                        <option value="General">General</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-sm font-semibold text-[#10121C]">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      required
                      minLength={10}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="How can Chinthai Bala and team help you?"
                      className="field-input mt-1.5 resize-y"
                    />
                    <div className="field-error">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Please include at least 10 characters.</span>
                    </div>
                  </div>

                  {errorAnnouncement && (
                    <p
                      role="alert"
                      className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{errorAnnouncement}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-gradient-cta pressable inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#7C3AED]/18 disabled:opacity-65"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>{submitting ? 'Sending…' : 'Send Message'}</span>
                  </button>
                </form>
              )}
            </GlassCard>
          </RevealBlock>

          <RevealBlock className="contact-channels grid content-start gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            <a
              href={profile.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="glass glass-refract interactive-card pressable flex items-center gap-4 rounded-3xl p-5"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/20">
                <Instagram className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold tracking-wider text-[#5B21B6] uppercase">Instagram</p>
                <p className="truncate text-base font-extrabold text-[#10121C]">{profile.handle}</p>
                <p className="mt-0.5 text-xs text-[#475569]">Reels, updates &amp; DMs</p>
              </div>
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#10121C] text-white">
                <ArrowUpRight className="h-4 w-4 text-[#16D9A0]" aria-hidden="true" />
              </span>
            </a>

            <a
              href={profile.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="glass glass-refract interactive-card pressable flex items-center gap-4 rounded-3xl p-5"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FF7849] text-[#2A0E03]">
                <Youtube className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold tracking-wider text-[#9A3412] uppercase">YouTube</p>
                <p className="truncate text-base font-extrabold text-[#10121C]">Chinthai Bala</p>
                <p className="mt-0.5 text-xs text-[#475569]">Vlogs, covers &amp; study videos</p>
              </div>
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#10121C]/10 bg-white text-[#10121C]">
                <ArrowUpRight className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
              </span>
            </a>

            {/* WhatsApp displayed ONLY when an official number or channel URL is configured */}
            {profile.whatsappUrl && (
              <a
                href={profile.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="glass glass-refract interactive-card pressable flex items-center gap-4 rounded-3xl p-5"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#16D9A0] text-[#052E22]">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold tracking-wider text-[#065F46] uppercase">WhatsApp</p>
                  <p className="truncate text-base font-extrabold text-[#10121C]">Official Channel</p>
                  <p className="mt-0.5 text-xs text-[#475569]">Direct announcements &amp; updates</p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#16D9A0] text-[#052E22]">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </a>
            )}
          </RevealBlock>
        </div>
      </section>
    </div>
  )
}
