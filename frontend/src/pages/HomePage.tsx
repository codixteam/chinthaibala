import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clapperboard,
  FileText,
  Flame,
  HeartPulse,
  Instagram,
  Megaphone,
  MessageCircle,
  Play,
  Sparkles,
  Users,
  Youtube,
} from 'lucide-react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ACCENT_MAP } from '../components/accentStyles'
import { RevealBlock, SectionHeading } from '../components/GlassUI'
import { MagneticWrap } from '../components/MagneticButton'
import { MediaGallery } from '../components/MediaGallery'
import { CREATOR_PROFILE, VERIFIED_MEDIA_ITEMS } from '../data/siteData'
import { apiService } from '../services/api'
import type { CreatorProfile, PdfResourceItem, QuestionBankItem } from '../types'

function ClickableHeroStat({
  value,
  label,
  icon: Icon,
  tint,
  href,
  external,
}: {
  value: string | number
  label: string
  icon: typeof Instagram
  tint: string
  href: string
  external?: boolean
}) {
  const reduceMotion = useReducedMotion()
  const raw = String(value)
  const [display, setDisplay] = useState(raw)

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(raw)
      return
    }
    const match = raw.match(/^([\d.]+)(.*)$/)
    if (!match) {
      setDisplay(raw)
      return
    }
    const target = Number.parseFloat(match[1])
    const suffix = match[2] ?? ''
    const decimals = match[1].includes('.') ? match[1].split('.')[1].length : 0
    const duration = 600
    const start = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / duration))
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(`${(target * eased).toFixed(decimals)}${suffix}`)
      if (t < 1) rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [raw, reduceMotion])

  const content = (
    <>
      <Icon className={`h-4 w-4 shrink-0 ${tint}`} aria-hidden="true" />
      <div className="leading-tight">
        <p className="text-sm font-extrabold text-[#10121C] tabular-nums sm:text-base">{display}</p>
        <p className="text-[10px] font-semibold text-[#5B6476] sm:text-[11px]">{label}</p>
      </div>
    </>
  )

  const cls =
    'pressable flex min-h-[44px] items-center gap-2 rounded-xl px-2 py-1 transition-colors hover:bg-white/70 sm:gap-2.5'

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls}>
        {content}
      </a>
    )
  }
  return (
    <Link to={href} className={cls}>
      {content}
    </Link>
  )
}

export function HomePage() {
  const reduceMotion = useReducedMotion()
  const heroRef = useRef<HTMLElement>(null)
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const sx = useSpring(px, { stiffness: 120, damping: 20 })
  const sy = useSpring(py, { stiffness: 120, damping: 20 })
  const bx = useSpring(px, { stiffness: 80, damping: 22 })
  const by = useSpring(py, { stiffness: 80, damping: 22 })

  const [media, setMedia] = useState(VERIFIED_MEDIA_ITEMS.slice(0, 4))
  const [profile, setProfile] = useState<CreatorProfile>(CREATOR_PROFILE)
  const [questionBanks, setQuestionBanks] = useState<QuestionBankItem[]>([])
  const [pdfs, setPdfs] = useState<PdfResourceItem[]>([])
  const [resourcesLoading, setResourcesLoading] = useState(true)
  const [resourcesError, setResourcesError] = useState(false)

  const handleHeroPointer = (e: PointerEvent<HTMLElement>) => {
    if (reduceMotion || e.pointerType !== 'mouse' || !heroRef.current) return
    const r = heroRef.current.getBoundingClientRect()
    px.set(((e.clientX - r.left) / r.width - 0.5) * 20)
    py.set(((e.clientY - r.top) / r.height - 0.5) * 14)
  }

  const resetHeroPointer = () => {
    px.set(0)
    py.set(0)
  }

  const loadMaterials = () => {
    setResourcesLoading(true)
    setResourcesError(false)
    Promise.all([apiService.getQuestionBanks(), apiService.getPdfLibrary()])
      .then(([qbs, pdfRes]) => {
        setQuestionBanks(qbs.items.slice(0, 3))
        setPdfs(pdfRes.items.slice(0, 3))
        setResourcesLoading(false)
      })
      .catch(() => {
        setQuestionBanks([])
        setPdfs([])
        setResourcesError(true)
        setResourcesLoading(false)
      })
  }

  useEffect(() => {
    let active = true
    apiService
      .getProfile()
      .then((prof) => {
        if (active) setProfile(prof)
      })
      .catch(() => {})
    apiService.getReels().then(items => {
      if (active) setMedia(items.slice(0, 4))
    }).catch(() => {})
    loadMaterials()
    return () => {
      active = false
    }
  }, [])

  const recentMaterials = [
    ...pdfs.map((p) => ({
      id: `pdf-${p.id}`,
      to: '/pdf-library',
      kind: 'PDF Guide',
      title: p.title,
      meta: `${p.subject} · ${p.sizeLabel} · ${p.updatedLabel}`,
      accent: p.accent,
    })),
    ...questionBanks.map((qb) => ({
      id: `qb-${qb.id}`,
      to: '/question-banks',
      kind: 'Question Bank',
      title: qb.title,
      meta: `${qb.subject} · ${qb.questionCount} questions`,
      accent: qb.accent,
    })),
  ].slice(0, 4)

  return (
    <div className="overflow-x-clip">
      {/* A. Cinematic Liquid Glass Hero */}
      <section
        ref={heroRef}
        onPointerMove={handleHeroPointer}
        onPointerLeave={resetHeroPointer}
        className="hero-liquid-stage aurora-running relative w-full pt-24 pb-8 sm:pt-28 sm:pb-10 lg:pt-30 lg:pb-12"
      >
        <div
          aria-hidden="true"
          className="hero-liquid-blob hero-morph-a -top-16 -left-12 h-72 w-72 opacity-42 blur-3xl sm:h-96 sm:w-96"
          style={{ background: 'radial-gradient(circle, rgba(22,217,160,0.62), transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="hero-liquid-blob hero-morph-b -top-12 right-[-4rem] h-80 w-80 opacity-40 blur-3xl sm:h-[26rem] sm:w-[26rem]"
          style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.56), transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="hero-liquid-blob hero-morph-a bottom-[-5rem] right-[18%] h-64 w-64 opacity-30 blur-3xl sm:h-80 sm:w-80"
          style={{ background: 'radial-gradient(circle, rgba(255,120,73,0.44), transparent 70%)' }}
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          {/* MOBILE / TABLET (< lg): Editorial Full-Bleed Portrait Cover Hero */}
          <div className="lg:hidden">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0.92, transform: 'translateY(10px)' }}
              animate={{ opacity: 1, transform: 'translateY(0)' }}
              transition={{ duration: 0.36, ease: [0.23, 1, 0.32, 1] }}
              className="relative aspect-[4/5] max-h-[30.5rem] w-full overflow-hidden rounded-[2rem] bg-[#10121C] shadow-2xl shadow-[#10121C]/22 ring-1 ring-white/50"
            >
              <img
                src={profile.portraitUrl ?? '/images/chinthai-portrait.webp'}
                alt={`${profile.name} — ${profile.roles}`}
                width={720}
                height={900}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover object-[50%_18%]"
              />
              {/* Editorial scrim for crisp legible typography */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(16,18,28,0.18) 0%, rgba(16,18,28,0.04) 34%, rgba(16,18,28,0.68) 68%, rgba(16,18,28,0.95) 100%)',
                }}
              />
              {/* Top role chip */}
              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#10121C]/52 px-3 py-1 text-[10.5px] font-bold tracking-wide text-white backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#16D9A0]" aria-hidden="true" />
                  Student Nurse • Actor • Creator
                </span>
              </div>
              {/* Bottom overlaid creator identity */}
              <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
                <h1 className="font-display text-[clamp(2.2rem,10.5vw,3.3rem)] leading-[0.96] font-extrabold tracking-[-0.04em] uppercase">
                  CHINTHAI <span className="text-gradient-light">BALA</span>
                </h1>
                <p className="mt-1.5 font-editorial text-lg text-white/95 sm:text-xl">
                  One Identity. Many Talents. One Team.
                </p>
                <p className="mt-1.5 line-clamp-2 max-w-md text-[12.5px] leading-relaxed text-slate-200">
                  {profile.bioSummary}
                </p>
              </div>
            </motion.div>

            {/* Tight, balanced CTAs right below cover poster */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                to="/question-banks"
                className="bg-gradient-cta pressable inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl px-3.5 py-3 text-[12.5px] font-bold text-white shadow-lg shadow-[#7C3AED]/20"
              >
                <span>Explore Study Hub</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                to="/promotions#book-promotion"
                className="glass-strong pressable inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl px-3.5 py-3 text-[12.5px] font-bold text-[#10121C]"
              >
                <span>Collaborate</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#7C3AED]" aria-hidden="true" />
              </Link>
            </div>

            {/* Compact horizontal stats bar */}
            <div className="mt-3.5">
              <div className="glass glass-refract grid grid-cols-3 gap-1 rounded-2xl p-1.5">
                <ClickableHeroStat
                  value={profile.audienceStats.instagramFollowers}
                  label="Instagram"
                  icon={Instagram}
                  tint="text-[#7C3AED]"
                  href={profile.instagramUrl}
                  external
                />
                <ClickableHeroStat
                  value={profile.audienceStats.youtubeSubscribers}
                  label="YouTube"
                  icon={Youtube}
                  tint="text-[#EA580C]"
                  href={profile.youtubeUrl}
                  external
                />
                <ClickableHeroStat
                  value={profile.audienceStats.youtubeUploads}
                  label="Uploads"
                  icon={Play}
                  tint="text-[#057A57]"
                  href="/reels"
                />
              </div>
              <p className="mt-1.5 px-1 text-center text-[10.5px] font-medium text-[#5B6476]">
                Observed {profile.audienceStats.observedLabel}
              </p>
            </div>
          </div>

          {/* DESKTOP (lg+): Lush Two-Column Liquid Glass Split */}
          <div className="hidden items-center gap-10 lg:grid lg:grid-cols-12">
            <div className="lg:col-span-7">
              <motion.p
                initial={reduceMotion ? false : { opacity: 0.9, transform: 'translateY(8px)' }}
                animate={{ opacity: 1, transform: 'translateY(0)' }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                className="text-sm font-bold tracking-[0.06em] text-[#5B21B6]"
              >
                Student Nurse <span className="mx-1 text-[#0D9B73]">•</span> Actor{' '}
                <span className="mx-1 text-[#EA580C]">•</span> Content Creator
              </motion.p>

              <motion.h1
                initial={reduceMotion ? false : { opacity: 0.9, transform: 'translateY(14px)' }}
                animate={{ opacity: 1, transform: 'translateY(0)' }}
                transition={{ duration: 0.42, ease: [0.23, 1, 0.32, 1] }}
                className="font-display mt-2.5 text-[clamp(3.6rem,5.4vw,5.1rem)] leading-[0.96] font-extrabold tracking-[-0.045em] text-[#10121C] uppercase"
              >
                CHINTHAI <span className="text-hero-gradient">BALA</span>
              </motion.h1>

              <motion.p
                initial={reduceMotion ? false : { opacity: 0.9, transform: 'translateY(10px)' }}
                animate={{ opacity: 1, transform: 'translateY(0)' }}
                transition={{ duration: 0.38, delay: 0.06, ease: [0.23, 1, 0.32, 1] }}
                className="mt-3.5 font-editorial text-[1.75rem] text-[#10121C]"
              >
                One Identity. Many Talents. One Team.
              </motion.p>

              <motion.p
                initial={reduceMotion ? false : { opacity: 0.9, transform: 'translateY(8px)' }}
                animate={{ opacity: 1, transform: 'translateY(0)' }}
                transition={{ duration: 0.38, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
                className="mt-3.5 max-w-xl text-[15.5px] leading-relaxed text-[#334155]"
              >
                {profile.bioSummary}
              </motion.p>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0.92, transform: 'translateY(8px)' }}
                animate={{ opacity: 1, transform: 'translateY(0)' }}
                transition={{ duration: 0.36, delay: 0.14, ease: [0.23, 1, 0.32, 1] }}
                className="mt-7 flex flex-wrap items-center gap-3.5"
              >
                <MagneticWrap>
                  <Link
                    to="/question-banks"
                    className="bg-gradient-cta pressable inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/20"
                  >
                    <span>Explore Study Hub</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </MagneticWrap>
                <MagneticWrap>
                  <Link
                    to="/promotions#book-promotion"
                    className="glass-pill pressable btn-glass-hover inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-[#10121C]"
                  >
                    <span>Collaborate With Us</span>
                    <ArrowUpRight className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
                  </Link>
                </MagneticWrap>
              </motion.div>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0.92, transform: 'translateY(8px)' }}
                animate={{ opacity: 1, transform: 'translateY(0)' }}
                transition={{ duration: 0.38, delay: 0.18, ease: [0.23, 1, 0.32, 1] }}
                className="mt-8 max-w-md"
              >
                <div className="glass glass-refract inline-grid grid-cols-3 gap-4 rounded-2xl px-3.5 py-2.5">
                  <ClickableHeroStat
                    value={profile.audienceStats.instagramFollowers}
                    label="Instagram"
                    icon={Instagram}
                    tint="text-[#7C3AED]"
                    href={profile.instagramUrl}
                    external
                  />
                  <ClickableHeroStat
                    value={profile.audienceStats.youtubeSubscribers}
                    label="YouTube"
                    icon={Youtube}
                    tint="text-[#EA580C]"
                    href={profile.youtubeUrl}
                    external
                  />
                  <ClickableHeroStat
                    value={profile.audienceStats.youtubeUploads}
                    label="Uploads"
                    icon={Play}
                    tint="text-[#057A57]"
                    href="/reels"
                  />
                </div>
                <p className="mt-2 px-1 text-[11px] font-medium text-[#5B6476]">
                  Observed {profile.audienceStats.observedLabel}
                </p>
              </motion.div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-[23.5rem] py-2">
                {/* Layered tilted glass backplate */}
                <motion.div
                  aria-hidden="true"
                  style={reduceMotion ? undefined : { x: bx, y: by }}
                  className="absolute inset-0 -rotate-3 rounded-[2.5rem] bg-gradient-to-br from-[#16D9A0]/50 via-[#38BDF8]/40 to-[#7C3AED]/55 shadow-2xl shadow-[#7C3AED]/22"
                />
                <motion.div
                  aria-hidden="true"
                  style={reduceMotion ? undefined : { x: sx, y: sy }}
                  className="absolute inset-1 rotate-2 rounded-[2.35rem] border border-white/85 bg-white/45 backdrop-blur-md"
                />
                {/* Editorial rounded portrait card */}
                <motion.div
                  style={reduceMotion ? undefined : { x: sx, y: sy }}
                  className="relative aspect-[4/5] w-full overflow-hidden rounded-[2.25rem] bg-[#10121C] shadow-2xl shadow-[#10121C]/22 ring-2 ring-white/95"
                >
                  <img
                    src={profile.portraitUrl ?? '/images/chinthai-portrait.webp'}
                    alt={`${profile.name} — ${profile.roles}`}
                    width={720}
                    height={900}
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_18%]"
                  />
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* B. Interactive Study Hub Bento Grid */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
        <RevealBlock>
          <SectionHeading
            eyebrow="Study Hub"
            title={
              <>
                Built for calm, <span className="font-editorial font-normal">focused</span> revision.
              </>
            }
            description="Structured question banks, high-priority prompts, and downloadable PDF notes."
            action={
              <Link
                to="/question-banks"
                className="inline-flex min-h-[44px] items-center gap-1 text-xs font-bold text-[#7C3AED] hover:underline sm:text-sm"
              >
                Open Study Hub <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
        </RevealBlock>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-12 lg:grid-rows-2">
          <RevealBlock className="sm:col-span-2 lg:col-span-7 lg:row-span-2">
            <Link
              to="/pdf-library"
              className="interactive-card pressable group relative flex h-full min-h-[13.5rem] flex-col justify-between overflow-hidden rounded-3xl bg-[#10121C] p-6 text-white shadow-lg sm:min-h-[17rem] sm:p-8"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-85"
                style={{
                  background:
                    'radial-gradient(circle at 86% 18%, rgba(22,217,160,0.38), transparent 46%), radial-gradient(circle at 12% 92%, rgba(56,189,248,0.24), transparent 44%)',
                }}
              />
              <div className="relative flex items-start justify-between gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16D9A0] text-[#052E22]">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="glass-dark inline-flex h-10 w-10 items-center justify-center rounded-full text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <div className="relative mt-6 sm:mt-10">
                <p className="text-[11px] font-bold tracking-[0.12em] text-[#16D9A0] uppercase">
                  PDF Library
                </p>
                <h3 className="font-display mt-2 text-2xl font-extrabold sm:text-3xl lg:text-4xl">
                  Notes, guides &amp; printable booklets.
                </h3>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
                  Inline browser preview with direct one-tap PDF download.
                </p>
              </div>
            </Link>
          </RevealBlock>

          <RevealBlock delay={0.05} className="lg:col-span-5">
            <Link
              to="/question-banks"
              className="glass glass-refract interactive-card pressable group flex h-full items-center gap-4 rounded-3xl p-5 sm:gap-5 sm:p-6"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#38BDF8] text-[#082F49] sm:h-14 sm:w-14">
                <BookOpen className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="heading-tight text-lg font-extrabold text-[#10121C] sm:text-xl">Question Banks</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] sm:text-sm">
                  Practice sets filtered by course, subject, and difficulty.
                </p>
              </div>
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#10121C]/10 bg-white text-[#10121C] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </RevealBlock>

          <RevealBlock delay={0.09} className="lg:col-span-5">
            <Link
              to="/important-questions"
              className="glass glass-refract interactive-card pressable group flex h-full items-center gap-4 rounded-3xl p-5 sm:gap-5 sm:p-6"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FF7849] text-[#2A0E03] sm:h-14 sm:w-14">
                <Flame className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="heading-tight text-lg font-extrabold text-[#10121C] sm:text-xl">Important Questions</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] sm:text-sm">
                  High-priority revision prompts with collapsed answer outlines.
                </p>
              </div>
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#10121C]/10 bg-white text-[#10121C] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </RevealBlock>
        </div>
      </section>

      {/* C. Recently Published Resources — Live API Only */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <RevealBlock>
          <SectionHeading
            eyebrow="Latest Releases"
            title="Published study materials"
            description="Only verified, published PDFs and question banks appear here."
          />
        </RevealBlock>

        {resourcesLoading ? (
          <div className="glass divide-y divide-[#10121C]/8 overflow-hidden rounded-3xl">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-18 animate-pulse bg-white/40 px-5 py-4" />
            ))}
          </div>
        ) : resourcesError ? (
          <div className="glass flex flex-col items-start justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#10121C]">Study library service is currently unavailable</p>
              <p className="mt-1 text-xs text-[#475569]">
                Please check back shortly or follow {profile.handle} on Instagram for announcements.
              </p>
            </div>
            <button
              type="button"
              onClick={loadMaterials}
              className="pressable min-h-[44px] shrink-0 rounded-full bg-[#10121C] px-5 py-2 text-xs font-bold text-white"
            >
              Retry
            </button>
          </div>
        ) : recentMaterials.length === 0 ? (
          <div className="glass flex flex-col items-start justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#10121C]">No published resources yet</p>
              <p className="mt-1 text-xs text-[#475569]">
                Official notes, booklets, and question banks will appear here automatically once published in Content Studio.
              </p>
            </div>
            <Link
              to="/contact"
              className="pressable inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-[#10121C] px-5 py-2 text-xs font-bold text-white"
            >
              Request a Topic <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="glass divide-y divide-[#10121C]/8 overflow-hidden rounded-3xl">
            {recentMaterials.map((item) => {
              const accent = ACCENT_MAP[item.accent]
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="pressable flex min-h-[64px] items-center gap-4 px-5 py-4 transition-colors hover:bg-white/75"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${accent.iconBg}`}
                  >
                    {item.kind === 'PDF Guide' ? (
                      <FileText className="h-4.5 w-4.5" aria-hidden="true" />
                    ) : (
                      <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold tracking-wider text-[#5B6476] uppercase">
                      {item.kind}
                    </p>
                    <h3 className="truncate text-sm font-bold text-[#10121C] sm:text-[15px]">
                      {item.title}
                    </h3>
                    <p className="truncate text-xs text-[#5B6476]">{item.meta}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#10121C]" aria-hidden="true" />
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* D. Featured Reels & Vlogs */}
      <section className="my-12 bg-[#10121C] py-14 text-white sm:my-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealBlock>
            <SectionHeading
              dark
              eyebrow="Reels & Vlogs"
              title="Featured videos"
              description="Verified YouTube uploads and published reels. Video embeds load only when you choose to play."
              action={
                <Link to="/reels" className="inline-flex items-center gap-2 text-sm font-bold text-white">
                  All Reels &amp; Vlogs <ArrowUpRight className="h-4 w-4 text-[#16D9A0]" aria-hidden="true" />
                </Link>
              }
            />
          </RevealBlock>
          <MediaGallery items={media} featured />
        </div>
      </section>

      {/* E. Concise Intro to Chinthai Bala & The Team */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <RevealBlock className="lg:col-span-5">
            <p className="text-[11px] font-bold tracking-[0.12em] text-[#5B21B6] uppercase">
              Who We Are
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold text-[#10121C] sm:text-4xl">
              Chinthai Bala <span className="font-editorial font-normal">&amp; Team.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-[15px]">
              What started as a nursing student sharing honest stories has grown into a creative effort supported across filming, editing, planning, and collaborations — never a one-person operation.
            </p>
            <Link
              to="/about"
              className="bg-gradient-cta pressable mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white"
            >
              <span>Explore Our Journey</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </RevealBlock>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {[
              { title: 'Student Nurse', desc: 'Nursing notes, revision guides, and exam prep resources.', icon: HeartPulse, accent: ACCENT_MAP.mint },
              { title: 'Actor', desc: 'Expressive short-form storytelling and short-film projects.', icon: Clapperboard, accent: ACCENT_MAP.violet },
              { title: 'Content Creator', desc: 'Vlogs, lifestyle reels, and local business spotlights.', icon: Sparkles, accent: ACCENT_MAP.orange },
              { title: 'Team Driven', desc: 'Collaborative filming, editing, planning, and execution.', icon: Users, accent: ACCENT_MAP.sky },
            ].map((item, idx) => {
              const Icon = item.icon
              return (
                <RevealBlock key={item.title} delay={idx * 0.04}>
                  <div className="glass glass-refract flex h-full items-center gap-4 rounded-2xl p-4 sm:p-5">
                    <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ${item.accent.iconBg}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-extrabold text-[#10121C]">{item.title}</h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">{item.desc}</p>
                    </div>
                  </div>
                </RevealBlock>
              )
            })}
          </div>
        </div>
      </section>

      {/* F. Collaboration CTA Banner */}
      <section className="mx-auto max-w-6xl px-4 py-10 pb-14 sm:px-6 sm:pb-16">
        <RevealBlock>
          <div className="relative overflow-hidden rounded-3xl bg-[#10121C] p-6 text-white shadow-xl sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 88% 15%, rgba(255,120,73,0.42), transparent 44%), radial-gradient(circle at 65% 90%, rgba(124,58,237,0.46), transparent 48%), radial-gradient(circle at 12% 10%, rgba(22,217,160,0.22), transparent 40%)',
              }}
            />
            <div className="relative grid items-end gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[#FF9B73] uppercase">
                  <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                  Collaborations &amp; Promotions
                </p>
                <h2 className="font-display mt-2 text-2xl font-extrabold sm:text-4xl lg:text-5xl">
                  Ready to collaborate with us?
                </h2>
                <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                  Promotional reels, local business promotions, brand collaborations, product showcases, and media projects.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
                <Link
                  to="/promotions#book-promotion"
                  className="pressable inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#16D9A0] px-6 py-3 text-sm font-extrabold text-[#052E22] hover:bg-[#3CE6B5]"
                >
                  <span>Book a Promotion</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {profile.whatsappUrl && (
                  <a
                    href={profile.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="glass-dark pressable inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white"
                  >
                    <MessageCircle className="h-4 w-4 text-[#16D9A0]" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

    </div>
  )
}
