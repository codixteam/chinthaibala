import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clapperboard,
  Film,
  Megaphone,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { ACCENT_MAP } from '../components/accentStyles'
import { GlassCard, RevealBlock, SectionHeading, StatusPill } from '../components/GlassUI'
import { BRAND_PORTRAIT_URL, COLLAB_SERVICES, COLLAB_WORKFLOW, SOCIAL_LINKS } from '../data/siteData'
import { apiService, PublicApiError } from '../services/api'
import type { BusinessPromotionItem, ContactSubmissionResponse } from '../types'

const SERVICE_ICONS = [Clapperboard, Store, ShieldCheck, Sparkles, Film]

export function PromotionsPage() {
  const formRef = useRef<HTMLFormElement>(null)
  const submitLockRef = useRef(false)

  const [items, setItems] = useState<BusinessPromotionItem[]>([])
  const [name, setName] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [promotionType, setPromotionType] = useState(COLLAB_SERVICES[0].title)
  const [timeline, setTimeline] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<ContactSubmissionResponse | null>(null)
  const [errMsg, setErrMsg] = useState('')

  useEffect(() => {
    let active = true
    apiService
      .getPromotions()
      .then((data) => {
        if (active) setItems(data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const handleBookSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (submitLockRef.current || submitting) return
    const form = formRef.current
    if (!form) return
    if (!form.checkValidity()) {
      form.reportValidity()
      setErrMsg('Please complete the highlighted fields before submitting.')
      return
    }

    const structuredMessage = [
      `Business: ${businessName.trim()}`,
      `Promotion Type: ${promotionType}`,
      phone.trim() ? `Phone: ${phone.trim()}` : null,
      `Preferred Timeline: ${timeline.trim() || 'Flexible'}`,
      '',
      description.trim(),
    ]
      .filter((line) => line !== null)
      .join('\n')

    setErrMsg('')
    submitLockRef.current = true
    setSubmitting(true)
    try {
      const res = await apiService.submitContact({
        name: name.trim(),
        email: email.trim(),
        inquiryType: 'Business Promotion',
        message: structuredMessage,
      })
      setResult(res)
      setName('')
      setBusinessName('')
      setEmail('')
      setPhone('')
      setTimeline('')
      setDescription('')
      form.reset()
    } catch (err) {
      setErrMsg(
        err instanceof PublicApiError
          ? `${err.message} You can also reach out directly at ${SOCIAL_LINKS.instagramHandle} on Instagram.`
          : 'Unable to confirm your booking right now. Please retry shortly.',
      )
    } finally {
      submitLockRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div>
      {/* Bold Cinematic Hero */}
      <section className="relative mx-auto max-w-6xl px-4 pt-24 pb-10 sm:px-6 sm:pt-28">
        <div className="relative overflow-hidden rounded-3xl bg-[#10121C] p-6 text-white shadow-2xl sm:p-10 lg:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 86% 18%, rgba(255,120,73,0.44), transparent 44%), radial-gradient(circle at 18% 85%, rgba(124,58,237,0.48), transparent 48%), radial-gradient(circle at 60% 6%, rgba(22,217,160,0.22), transparent 42%)',
            }}
          />
          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[#16D9A0] uppercase">
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                Collaborations &amp; Media
              </p>
              <h1 className="font-display mt-3 text-[clamp(2rem,6vw,4.1rem)] font-extrabold leading-[1.02]">
                Partner with <span className="text-gradient-light">Chinthai Bala</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                Promotional reels, local business spotlights, brand collaborations, product showcases, and acting or media projects produced with our team.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#book-promotion"
                  className="pressable inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#16D9A0] px-6 py-3 text-sm font-extrabold text-[#052E22] hover:bg-[#3CE6B5]"
                >
                  <span>Book a Collaboration</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="glass-dark pressable inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white"
                >
                  <span>{SOCIAL_LINKS.instagramHandle}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
            <div className="hidden lg:col-span-4 lg:block">
              <div className="relative mx-auto aspect-[4/5] max-w-[14rem] overflow-hidden rounded-3xl ring-2 ring-white/25">
                <img
                  src={BRAND_PORTRAIT_URL}
                  alt="Chinthai Bala creator collaborations"
                  width={448}
                  height={560}
                  className="h-full w-full object-cover object-[50%_18%]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visually Varied 5-Service Bento */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <SectionHeading
          eyebrow="Services"
          title="Built for brands & local businesses."
          description="Custom deliverables tailored per campaign — no rigid fixed pricing until discussed."
        />
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
          {COLLAB_SERVICES.map((service, idx) => {
            const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length]
            const style = ACCENT_MAP[service.accent]
            const isHorizontal = idx < 2 || idx === COLLAB_SERVICES.length - 1
            const isSpotlight = idx === COLLAB_SERVICES.length - 1
            return (
              <RevealBlock key={service.id} delay={idx * 0.04} className={isSpotlight ? 'lg:col-span-12' : idx < 2 ? service.span : 'lg:col-span-6'}>
                <GlassCard
                  className={`flex h-full p-6 ${style.ring} ${
                    isSpotlight
                      ? 'flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between'
                      : isHorizontal
                        ? 'flex-row items-center gap-5'
                        : 'flex-row items-center gap-4'
                  }`}
                >
                  <div className="flex items-center gap-4 sm:gap-5">
                    <span
                      className={`inline-flex shrink-0 items-center justify-center rounded-2xl shadow-sm ${style.iconBg} ${
                        isHorizontal ? 'h-13 w-13 sm:h-14 sm:w-14' : 'h-11 w-11'
                      }`}
                    >
                      <Icon className={isHorizontal ? 'h-6 w-6' : 'h-5 w-5'} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="heading-tight text-lg font-extrabold text-[#10121C] sm:text-xl">
                        {service.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{service.desc}</p>
                    </div>
                  </div>
                  {isSpotlight && (
                    <a
                      href="#book-promotion"
                      className="pressable inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-[#10121C] px-5 py-2.5 text-xs font-bold text-white"
                    >
                      <span>Discuss a Project</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#16D9A0]" aria-hidden="true" />
                    </a>
                  )}
                </GlassCard>
              </RevealBlock>
            )
          })}
        </div>
      </section>

      {/* Confirmed Previous Collaborations Portfolio */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <SectionHeading
          eyebrow="Portfolio"
          title="Confirmed collaborations"
          description="Only verified, client-approved brand campaigns appear here."
        />
        {items.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-3">
            {items.map((promo, idx) => {
              const style = ACCENT_MAP[promo.accent]
              return (
                <RevealBlock key={promo.id} delay={idx * 0.04}>
                  <GlassCard interactive className={`flex h-full flex-col justify-between gap-5 ${style.ring}`}>
                    <div>
                      <StatusPill label={promo.tier} tone={promo.accent} />
                      <h3 className="heading-tight mt-3 text-xl font-extrabold text-[#10121C]">
                        {promo.offerTitle}
                      </h3>
                      <p className="mt-1 text-xs font-bold text-[#5B6476]">{promo.brandName}</p>
                      <p className="mt-3 text-sm leading-relaxed text-[#475569]">{promo.description}</p>
                    </div>
                    {promo.externalUrl ? (
                      <a
                        href={promo.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="pressable inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#10121C] px-4 py-3 text-sm font-bold text-white"
                      >
                        {promo.ctaLabel} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : (
                      <a
                        href="#book-promotion"
                        className="pressable inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#10121C] px-4 py-3 text-sm font-bold text-white"
                      >
                        Enquire <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </GlassCard>
                </RevealBlock>
              )
            })}
          </div>
        ) : (
          <GlassCard className="p-7 text-center sm:p-9">
            <p className="text-sm font-bold text-[#10121C]">
              Confirmed collaboration showcases will appear here once published
            </p>
            <p className="mx-auto mt-1.5 max-w-lg text-xs text-[#475569] sm:text-sm">
              We publish only approved campaign details and verified performance metrics shared by our partners.
            </p>
          </GlassCard>
        )}
      </section>

      {/* Workflow */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="glass rounded-3xl p-6 sm:p-8">
          <p className="text-[11px] font-bold tracking-[0.12em] text-[#5B21B6] uppercase">
            How We Work
          </p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {COLLAB_WORKFLOW.map((item, idx) => (
              <div key={item.step} className="relative flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#10121C] text-xs font-extrabold text-[#16D9A0]">
                    {idx + 1}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#10121C]">{item.step}</h3>
                </div>
                <p className="pl-10 text-xs leading-relaxed text-[#475569]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Booking Form */}
      <section id="book-promotion" className="mx-auto max-w-4xl scroll-mt-28 px-4 py-10 pb-16 sm:px-6">
        <div className="glass-strong rounded-3xl p-6 sm:p-9">
          <p className="text-[11px] font-bold tracking-[0.12em] text-[#5B21B6] uppercase">
            Direct Booking
          </p>
          <h2 className="font-display mt-2 text-2xl font-extrabold text-[#10121C] sm:text-3xl">
            Book a Collaboration
          </h2>
          <p className="mt-2 text-sm text-[#475569]">
            Enquiries are delivered directly to our Content Studio inbox once confirmed by the server.
          </p>

          {result ? (
            <div className="mt-6 rounded-2xl border border-[#16D9A0]/40 bg-[#16D9A0]/10 p-6 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-[#057A57]" aria-hidden="true" />
              <h3 className="mt-3 text-lg font-extrabold text-[#10121C]">Enquiry saved</h3>
              <p className="mt-1 text-sm text-[#334155]">{result.message}</p>
              <p className="mt-3 inline-flex rounded-full bg-white px-4 py-1 text-xs font-bold text-[#065F46]">
                Reference: {result.referenceId}
              </p>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="glass-pill pressable min-h-[44px] rounded-full px-5 py-2.5 text-xs font-bold text-[#10121C]"
                >
                  Send another enquiry
                </button>
              </div>
            </div>
          ) : (
            <form ref={formRef} onSubmit={handleBookSubmit} noValidate className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="promo-name" className="block text-sm font-semibold text-[#10121C]">
                    Name
                  </label>
                  <input
                    id="promo-name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="field-input mt-1.5 min-h-[46px]"
                  />
                  <div className="field-error">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Enter your name (at least 2 characters).</span>
                  </div>
                </div>
                <div>
                  <label htmlFor="promo-business" className="block text-sm font-semibold text-[#10121C]">
                    Business Name
                  </label>
                  <input
                    id="promo-business"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="organization"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Brand, store, or company"
                    className="field-input mt-1.5 min-h-[46px]"
                  />
                  <div className="field-error">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Enter your business or brand name.</span>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="promo-email" className="block text-sm font-semibold text-[#10121C]">
                    Email
                  </label>
                  <input
                    id="promo-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@brand.com"
                    className="field-input mt-1.5 min-h-[46px]"
                  />
                  <div className="field-error">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Enter a valid email address.</span>
                  </div>
                </div>
                <div>
                  <label htmlFor="promo-phone" className="block text-sm font-semibold text-[#10121C]">
                    Phone Number <span className="font-normal text-[#5B6476]">(optional)</span>
                  </label>
                  <input
                    id="promo-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="field-input mt-1.5 min-h-[46px]"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="promo-type" className="block text-sm font-semibold text-[#10121C]">
                    Promotion Type
                  </label>
                  <select
                    id="promo-type"
                    value={promotionType}
                    onChange={(e) => setPromotionType(e.target.value)}
                    className="field-input mt-1.5 min-h-[46px]"
                  >
                    {COLLAB_SERVICES.map((svc) => (
                      <option key={svc.id} value={svc.title}>{svc.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="promo-timeline" className="block text-sm font-semibold text-[#10121C]">
                    Preferred Timeline
                  </label>
                  <input
                    id="promo-timeline"
                    type="text"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    placeholder="e.g., Next 2 weeks, January launch"
                    className="field-input mt-1.5 min-h-[46px]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="promo-desc" className="block text-sm font-semibold text-[#10121C]">
                  Campaign Description
                </label>
                <textarea
                  id="promo-desc"
                  rows={4}
                  required
                  minLength={10}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your campaign goals, deliverables, location, or product details…"
                  className="field-input mt-1.5 resize-y"
                />
                <div className="field-error">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Include at least 10 characters about your campaign.</span>
                </div>
              </div>

              {errMsg && (
                <p role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errMsg}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="bg-gradient-cta pressable inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Submitting…' : 'Submit Collaboration Enquiry'}</span>
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  )
}
