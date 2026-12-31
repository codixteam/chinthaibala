import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Camera,
  Clapperboard,
  Film,
  HeartHandshake,
  Instagram,
  Lightbulb,
  Megaphone,
  Play,
  Share2,
  Sparkles,
  Store,
  Youtube,
} from 'lucide-react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ACCENT_MAP } from '../components/accentStyles'
import { GlassCard, RevealBlock, SectionHeading, StatusPill } from '../components/GlassUI'
import { BRAND_LOGO_FULL_URL, CREATOR_PROFILE } from '../data/siteData'
import { apiService } from '../services/api'
import type { CreatorMilestone, CreatorProfile } from '../types'

const COLLAB_DISCIPLINES = [
  { label: 'Content Creation', icon: Sparkles, accent: 'bg-[#16D9A0] text-[#052E22]' },
  { label: 'Filming', icon: Camera, accent: 'bg-[#38BDF8] text-[#082F49]' },
  { label: 'Editing', icon: Film, accent: 'bg-[#7C3AED] text-white' },
  { label: 'Creative Planning', icon: Lightbulb, accent: 'bg-[#FF7849] text-[#2A0E03]' },
  { label: 'Collaborations', icon: Megaphone, accent: 'bg-[#10121C] text-[#16D9A0]' },
]

const VISION_PILLARS = [
  {
    title: 'Educational Resources',
    desc: 'Structured study materials, question banks, and PDFs built for calm, focused revision.',
    icon: BookOpen,
    accent: ACCENT_MAP.mint,
  },
  {
    title: 'Creative Storytelling',
    desc: 'Vlogs, acting reels, music covers, and short-film projects powered by teamwork.',
    icon: Clapperboard,
    accent: ACCENT_MAP.violet,
  },
  {
    title: 'Local Business Support',
    desc: 'Spotlighting regional brands and small businesses with honest on-camera delivery.',
    icon: Store,
    accent: ACCENT_MAP.orange,
  },
  {
    title: 'Community Building',
    desc: 'Connecting students, creators, and partners through shared learning and growth.',
    icon: HeartHandshake,
    accent: ACCENT_MAP.sky,
  },
]

function AnimatedCounter({
  value,
  label,
  sub,
  href,
  external,
}: {
  value: string | number
  label: string
  sub: string
  href: string
  external?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 'some' })
  const reduceMotion = useReducedMotion()
  const raw = String(value)
  const [display, setDisplay] = useState(raw)

  useEffect(() => {
    if (!inView || reduceMotion) {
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
    const duration = 850
    const start = performance.now()
    let rafId = 0

    const step = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - start) / duration))
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(`${(target * eased).toFixed(decimals)}${suffix}`)
      if (progress < 1) rafId = requestAnimationFrame(step)
    }

    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [inView, raw, reduceMotion])

  const inner = (
    <>
      <p className="font-display text-2xl font-extrabold text-[#10121C] tabular-nums sm:text-4xl lg:text-5xl">
        {display}
      </p>
      <p className="mt-1 text-xs font-bold text-[#10121C] sm:mt-2 sm:text-sm">{label}</p>
      <p className="mt-0.5 text-[11px] font-medium text-[#5B6476]">{sub}</p>
    </>
  )

  return (
    <div ref={ref}>
      {external ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="glass glass-refract interactive-card pressable block rounded-2xl px-3 py-5 text-center sm:rounded-3xl sm:p-6"
        >
          {inner}
        </a>
      ) : (
        <Link
          to={href}
          className="glass glass-refract interactive-card pressable block rounded-2xl px-3 py-5 text-center sm:rounded-3xl sm:p-6"
        >
          {inner}
        </Link>
      )}
    </div>
  )
}

function MilestoneMedia({ milestone }: { milestone: CreatorMilestone }) {
  const [failed, setFailed] = useState(false)
  const accent = ACCENT_MAP[milestone.accent]
  const Icon = milestone.linkUrl?.includes('instagram') ? Instagram : Play

  const artwork = milestone.thumbnailUrl && !failed ? (
    <img
      src={milestone.thumbnailUrl}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
    />
  ) : (
    <div className="absolute inset-0 grid place-items-center bg-white/60">
      <div className={`absolute inset-0 bg-gradient-to-br opacity-10 ${accent.reelSurface}`} />
      <span className="font-display absolute -bottom-3 left-5 text-[clamp(3rem,9vw,7rem)] font-extrabold tracking-tight text-[#10121C]/8">
        {milestone.year}
      </span>
      {milestone.linkUrl ? (
        <Icon className={`relative size-12 sm:size-16 ${accent.text}`} strokeWidth={1.4} aria-hidden />
      ) : (
        <img src={BRAND_LOGO_FULL_URL} alt="" className="relative size-20 rounded-full shadow-lg sm:size-28" />
      )}
    </div>
  )

  const frame = 'relative block aspect-video w-full overflow-hidden rounded-3xl bg-white/70 shadow-lg shadow-slate-900/10 ring-1 ring-white'
  if (!milestone.linkUrl) return <div className={frame} aria-hidden>{artwork}</div>

  return (
    <a
      href={milestone.linkUrl}
      target="_blank"
      rel="noreferrer"
      aria-label={`${milestone.linkLabel || 'Open'} ? ${milestone.title}`}
      className={`group pressable ${frame}`}
    >
      {artwork}
      <span className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-white text-[#10121C] shadow-lg group-hover:bg-[#7C3AED] group-hover:text-white">
        <Play className="ml-0.5 size-5" fill="currentColor" aria-hidden />
      </span>
    </a>
  )
}

function TimelineEntry({
  milestone,
  index,
  last,
}: {
  milestone: CreatorMilestone
  index: number
  last: boolean
}) {
  const ref = useRef<HTMLLIElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 55%', 'end 55%'],
  })
  const markerScale = useTransform(scrollYProgress, [0, 0.15], [0.65, 1])
  const accent = ACCENT_MAP[milestone.accent]
  const reverse = index % 2 !== 0
  const Platform = milestone.linkUrl?.includes('youtube') ? Youtube : Instagram

  return (
    <li
      id={`chapter-${index}`}
      ref={ref}
      className="relative grid scroll-mt-6 grid-cols-[1.25rem_minmax(0,1fr)] gap-x-4 gap-y-5 pb-14 last:pb-0 sm:gap-x-6 sm:pb-20 lg:grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)] lg:items-start lg:gap-x-10"
    >
      <div aria-hidden className="absolute top-5 left-2.5 h-full w-0.5 -translate-x-1/2 lg:left-1/2">
        {!last && (
          <div className="h-full w-0.5 bg-[#10121C]/10">
            <motion.div
              className="h-full origin-top bg-gradient-brand"
              style={{ scaleY: reduceMotion ? 1 : scrollYProgress }}
            />
          </div>
        )}
        <motion.span
          className={`absolute -top-2 left-1/2 size-4 -translate-x-1/2 rounded-full ring-4 ring-white ${accent.solidBg}`}
          style={{ scale: reduceMotion ? 1 : markerScale }}
        />
      </div>

      <motion.article
        initial={reduceMotion ? false : { opacity: 0.55, transform: 'translateY(18px)' }}
        whileInView={{ opacity: 1, transform: 'translateY(0)' }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.34, ease: [0.23, 1, 0.32, 1] }}
        className={`col-start-2 row-start-1 min-w-0 [overflow-wrap:anywhere] ${reverse ? 'lg:col-start-3' : 'lg:col-start-1'}`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-editorial text-4xl leading-10 text-[#5B21B6] sm:text-5xl sm:leading-10">{milestone.year}</span>
          {milestone.verificationNote && (
            <StatusPill label="Pending confirmation" tone="amber" />
          )}
        </div>
        <h3 className="font-display mt-3 text-2xl leading-tight font-extrabold text-balance text-[#10121C] sm:text-3xl">
          {milestone.title}
        </h3>
        <p className="mt-3 text-base font-semibold text-[#334155]">{milestone.summary}</p>
        <p className="mt-2 text-sm leading-relaxed text-[#475569] sm:text-base">{milestone.details}</p>
        {milestone.verificationNote && (
          <p className="mt-3 text-sm leading-relaxed text-amber-900">{milestone.verificationNote}</p>
        )}
        {milestone.linkUrl && (
          <a
            href={milestone.linkUrl}
            target="_blank"
            rel="noreferrer"
            className="glass-pill pressable btn-glass-hover mt-4 inline-flex min-h-11 max-w-full items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-[#5B21B6]"
          >
            <Platform className="size-5 shrink-0" aria-hidden />
            <span>{milestone.linkLabel || 'View link'}</span>
            <ArrowUpRight className="size-4 shrink-0" aria-hidden />
          </a>
        )}
      </motion.article>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0.6, transform: 'translateY(22px) scale(0.97)' }}
        whileInView={{ opacity: 1, transform: 'translateY(0) scale(1)' }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className={`col-start-2 row-start-2 min-w-0 lg:row-start-1 ${reverse ? 'lg:col-start-1' : 'lg:col-start-3'}`}
      >
        <MilestoneMedia key={milestone.thumbnailUrl} milestone={milestone} />
      </motion.div>
    </li>
  )
}

function JourneyTimeline({ milestones }: { milestones: CreatorMilestone[] }) {
  const years = new Map<string, number>()
  milestones.forEach(({ year }, index) => {
    if (/^\d{4}$/.test(year) && !years.has(year)) years.set(year, index)
  })

  return (
    <section id="timeline" className="max-w-6xl scroll-mt-4">
      <RevealBlock className="mb-10 sm:mb-14">
        <SectionHeading
          eyebrow="Our timeline"
          title={<>Every chapter that <span className="font-editorial text-[#5B21B6]">shaped</span> us.</>}
        />
        {years.size > 1 && (
          <nav aria-label="Jump to year" className="flex flex-wrap gap-2">
            {Array.from(years, ([year, index]) => (
              <a key={year} href={`#chapter-${index}`}
                className="glass-pill pressable btn-glass-hover inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold text-[#5B21B6]">
                {year}
              </a>
            ))}
          </nav>
        )}
      </RevealBlock>
      {milestones.length ? (
        <ol aria-label="Journey chapters">
          {milestones.map((milestone, index) => (
            <TimelineEntry key={milestone.id} milestone={milestone} index={index} last={index === milestones.length - 1} />
          ))}
        </ol>
      ) : (
        <p className="text-sm text-[#475569]">No milestones have been published yet.</p>
      )}
    </section>
  )
}

export function AboutPage() {
  const [profile, setProfile] = useState<CreatorProfile>(CREATOR_PROFILE)
  const reduceMotion = useReducedMotion()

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

  return (
    <div className="overflow-x-clip">
      <section className="about-intro max-w-6xl">
        <div className="glass relative isolate overflow-hidden rounded-[1.75rem] text-[#10121C] md:grid md:grid-cols-[1.2fr_1fr] md:rounded-[2rem]">
          <div className="relative aspect-[5/4] overflow-hidden md:col-start-2 md:row-start-1 md:aspect-auto">
            <motion.img
              src={profile.portraitUrl ?? '/images/chinthai-portrait.webp'}
              alt={profile.name}
              width={720}
              height={900}
              fetchPriority="high"
              initial={reduceMotion ? false : { scale: 1.04 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
              className="absolute inset-0 h-full w-full object-cover object-[50%_22%]"
            />
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent md:hidden" />
          </div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0.75, transform: 'translateY(10px)' }}
            animate={{ opacity: 1, transform: 'translateY(0)' }}
            transition={{ duration: 0.34, ease: [0.23, 1, 0.32, 1] }}
            className="relative px-5 pt-3 pb-6 sm:px-8 sm:pb-8 md:col-start-1 md:row-start-1 md:self-center md:py-12 lg:p-14"
          >
            <h1 className="font-display text-gradient-brand w-fit font-extrabold tracking-tight text-balance">{profile.name}</h1>
            <p className="mt-2 text-xs leading-relaxed font-bold text-[#5B21B6] sm:text-sm">{profile.roles}</p>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#475569] sm:text-base lg:text-lg">
              Chinthai’s journey began in nursing school. Today, the team creates study guides, vlogs and short films.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-7">
              <a
                href="#timeline"
                className="bg-gradient-cta pressable inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-sm font-bold text-white shadow-md shadow-[#7C3AED]/20"
              >
                Explore timeline
                <ArrowDown className="size-4" aria-hidden />
              </a>
              <a
                href={profile.instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Instagram ${profile.handle}`}
                className="glass-pill pressable btn-glass-hover inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-full text-sm font-semibold text-[#10121C] sm:px-5"
              >
                <Instagram className="size-5 text-[#7C3AED]" aria-hidden />
                <span className="hidden sm:inline">{profile.handle}</span>
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      <JourneyTimeline milestones={profile.milestones} />

      {/* TEAM SECTION */}
      <section className="my-12 bg-[#10121C] py-14 text-white sm:my-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealBlock>
            <SectionHeading
              dark
              eyebrow="Our Team"
              title="Behind Every Frame, There’s a Team."
              description="Chinthai Bala is supported across content creation, filming, editing, creative planning, and collaborations — never a one-person operation."
            />
          </RevealBlock>

          <div className="flex flex-wrap gap-2">
            {COLLAB_DISCIPLINES.map((role) => {
              const Icon = role.icon
              return (
                <span
                  key={role.label}
                  className="glass-dark inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white"
                >
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full ${role.accent}`}>
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  {role.label}
                </span>
              )
            })}
          </div>

          <div className="mt-7 sm:mt-9">
            {profile.teamMembers.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {profile.teamMembers.map((member) => (
                  <article key={member.id} className="glass-dark flex flex-col justify-between rounded-3xl p-5 sm:p-6">
                    <div>
                      <div className="flex items-center gap-3">
                        {member.photoUrl ? (
                          <img
                            src={member.photoUrl}
                            alt={member.name}
                            width={56}
                            height={56}
                            loading="lazy"
                            decoding="async"
                            className="h-14 w-14 rounded-2xl object-cover ring-1 ring-white/20"
                          />
                        ) : (
                          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16D9A0]/20 text-base font-extrabold text-[#16D9A0]">
                            {member.name.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <h3 className="text-base font-extrabold text-white">{member.name}</h3>
                          <p className="text-xs font-semibold text-[#16D9A0]">{member.role}</p>
                        </div>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-slate-300">{member.bio}</p>
                    </div>
                    {member.socialUrl && (
                      <a
                        href={member.socialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold text-[#38BDF8] hover:underline"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Profile <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="glass-dark flex flex-col items-start justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-base font-bold text-white">Team profiles awaiting client confirmation</p>
                  <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-300">
                    Confirmed team members, photos, roles, descriptions, and social profiles are managed directly in Content Studio.
                  </p>
                </div>
                <Link
                  to="/contact"
                  className="pressable inline-flex min-h-[46px] shrink-0 items-center gap-2 rounded-full bg-[#16D9A0] px-5 py-2.5 text-xs font-extrabold text-[#052E22]"
                >
                  Work With Our Team <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* COMMUNITY STATS */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <RevealBlock>
          <SectionHeading
            eyebrow="Community"
            title="Growing together across platforms."
            description={`Verified public statistics observed on ${profile.audienceStats.observedLabel}.`}
          />
        </RevealBlock>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">
          <AnimatedCounter
            value={profile.audienceStats.instagramFollowers}
            label="Instagram followers"
            sub={profile.handle}
            href={profile.instagramUrl}
            external
          />
          <AnimatedCounter
            value={profile.audienceStats.youtubeSubscribers}
            label="YouTube subscribers"
            sub="Watch on YouTube"
            href={profile.youtubeUrl}
            external
          />
          <AnimatedCounter
            value={profile.audienceStats.youtubeUploads}
            label="YouTube uploads"
            sub="Browse Reels & Vlogs"
            href="/reels"
          />
        </div>
      </section>

      {/* VISION */}
      <section className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6">
        <RevealBlock>
          <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-br from-[#16D9A0]/16 via-white/85 to-[#7C3AED]/14 p-6 shadow-lg sm:p-9">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold tracking-[0.12em] text-[#5B21B6] uppercase">
                Our Vision
              </p>
              <h2 className="font-display mt-2 text-2xl font-extrabold text-[#10121C] sm:text-4xl lg:text-5xl">
                Learn together. Create together.{' '}
                <span className="text-gradient-brand">Grow together.</span>
              </h2>
            </div>

            <div className="mt-7 grid gap-4 sm:grid-cols-2 sm:gap-5">
              {VISION_PILLARS.map((pillar) => {
                const Icon = pillar.icon
                return (
                  <GlassCard key={pillar.title} className="flex h-full items-start gap-4 p-5 sm:p-6">
                    <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${pillar.accent.iconBg}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="heading-tight text-base font-extrabold text-[#10121C]">
                        {pillar.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#475569] sm:text-sm">{pillar.desc}</p>
                    </div>
                  </GlassCard>
                )
              })}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/question-banks"
                className="bg-gradient-cta pressable inline-flex min-h-[46px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white"
              >
                Explore Study Hub <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/promotions#book-promotion"
                className="glass-pill pressable btn-glass-hover inline-flex min-h-[46px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-[#10121C]"
              >
                Collaborate With Us <ArrowUpRight className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </RevealBlock>
      </section>
    </div>
  )
}
