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
import { CREATOR_PROFILE } from '../data/siteData'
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
  const [imgFailed, setImgFailed] = useState(false)
  const style = ACCENT_MAP[milestone.accent]

  if (milestone.thumbnailUrl && !imgFailed) {
    return (
      <div className="relative aspect-video w-full overflow-hidden bg-[#10121C]">
        <img
          src={milestone.thumbnailUrl}
          alt={`${milestone.title} thumbnail`}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10121C]/70 via-transparent to-transparent" />
        <span aria-hidden="true" className={`absolute right-4 bottom-4 inline-flex h-11 w-11 items-center justify-center rounded-full shadow-lg ${style.iconBg}`}>
          <Play className="ml-0.5 h-4.5 w-4.5" fill="currentColor" />
        </span>
      </div>
    )
  }

  return (
    <div
      className={`relative flex min-h-32 w-full flex-col items-start justify-end overflow-hidden bg-gradient-to-br p-6 text-white ${style.reelSurface}`}
    >
      <p className="font-display text-5xl font-extrabold tracking-tight text-white/25 sm:text-6xl">
        {milestone.year}
      </p>
      <p className="mt-1 text-xs font-bold tracking-[0.12em] text-white/90 uppercase">
        Chinthai Bala Journey
      </p>
    </div>
  )
}

function TimelineEntry({
  milestone,
  onLeft,
  last,
}: {
  milestone: CreatorMilestone
  onLeft: boolean
  last: boolean
}) {
  const ref = useRef<HTMLLIElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 60%', 'end 60%'],
  })
  const markerOpacity = useTransform(scrollYProgress, [0, 0.06], [0, 1])

  return (
    <li
      ref={ref}
      className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 pb-14 last:pb-0 sm:gap-x-5 lg:grid-cols-[1fr_4rem_1fr]"
    >
      {/* Each segment spans the distance to the next marker, including the gap. */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-4 flex -translate-x-1/2 justify-center lg:left-1/2"
      >
        {!last && (
          <div className="h-full w-0.5 bg-[#10121C]/12">
            <motion.div
              className="h-full origin-top bg-gradient-to-b from-[#7C3AED] to-[#38BDF8]"
              style={{ scaleY: reduceMotion ? 1 : scrollYProgress }}
            />
          </div>
        )}
        <span className="absolute top-0 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full bg-white shadow-sm ring-1 ring-[#7C3AED]/30">
          <motion.span
            className="h-3 w-3 rounded-full bg-[#7C3AED] ring-4 ring-[#7C3AED]/15"
            style={{ opacity: reduceMotion ? 1 : markerOpacity }}
          />
        </span>
      </div>

      <p
        className={`font-display col-start-2 row-start-1 mb-3 -mt-3 text-lg font-extrabold text-[#5B21B6] lg:mb-0 lg:-mt-5 lg:text-3xl ${
          onLeft ? 'lg:col-start-3' : 'lg:col-start-1 lg:text-right'
        }`}
      >
        {milestone.year}
      </p>

      <motion.article
        initial={reduceMotion ? false : { opacity: 0.75, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: reduceMotion ? 0 : 0.38, ease: [0.23, 1, 0.32, 1] }}
        className={`glass glass-refract col-start-2 row-start-2 overflow-hidden rounded-3xl shadow-lg lg:row-start-1 lg:-mt-6 ${
          onLeft ? 'lg:col-start-1' : 'lg:col-start-3'
        }`}
      >
        <MilestoneMedia milestone={milestone} />
        <div className="p-5 sm:p-7">
          {milestone.verificationNote && (
            <StatusPill label="Pending confirmation" tone="amber" />
          )}
          <h3 className="font-display text-xl font-extrabold text-[#10121C] sm:text-2xl">
            {milestone.title}
          </h3>
          <p className="mt-2 text-sm font-semibold text-[#334155]">{milestone.summary}</p>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">{milestone.details}</p>

          {milestone.verificationNote && (
            <p className="mt-3.5 rounded-2xl border border-amber-500/30 bg-amber-50/85 px-3.5 py-2.5 text-xs font-medium text-amber-950">
              {milestone.verificationNote}
            </p>
          )}
          {milestone.linkUrl && (
            <a
              href={milestone.linkUrl}
              target="_blank"
              rel="noreferrer"
              className="pressable mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#10121C] px-4 py-2 text-xs font-bold text-white hover:bg-[#231942]"
            >
              {milestone.linkUrl.includes('youtube') ? (
                <Youtube className="h-3.5 w-3.5 text-[#FF7849]" aria-hidden="true" />
              ) : (
                <Instagram className="h-3.5 w-3.5 text-[#16D9A0]" aria-hidden="true" />
              )}
              <span>{milestone.linkLabel || 'View link'}</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
            </a>
          )}
        </div>
      </motion.article>
    </li>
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
      {/* HERO */}
      <section className="mx-auto max-w-6xl px-4 pt-26 pb-12 sm:px-6 sm:pt-32 sm:pb-16">
        <div className="grid items-center gap-9 lg:grid-cols-12">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0.92, transform: 'translateY(12px)' }}
            animate={{ opacity: 1, transform: 'translateY(0)' }}
            transition={{ duration: 0.38, ease: [0.23, 1, 0.32, 1] }}
            className="lg:col-span-7"
          >
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="glass-subtle inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold tracking-[0.1em] text-[#10121C] uppercase">
                <span className="bg-gradient-brand h-2 w-2 rounded-full" aria-hidden="true" />
                Our Journey
              </span>
            </div>

            <h1 className="font-display text-[clamp(2rem,7.2vw,4.4rem)] font-extrabold text-[#10121C]">
              One Identity.{' '}
              <span className="text-gradient-brand">Many Talents.</span>{' '}
              One Team.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-lg">
              What began as the journey of a nursing student has grown into a creative community built on passion, learning, storytelling and teamwork. Behind Chinthai Bala is a team that supports our ideas and brings our vision to life.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#timeline"
                className="bg-gradient-cta pressable inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#7C3AED]/18"
              >
                <span>Explore Timeline</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={profile.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="glass-pill pressable btn-glass-hover inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-[#10121C]"
              >
                <Instagram className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
                <span>{profile.handle}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </motion.div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-[17rem] sm:max-w-[20rem] lg:max-w-[24rem]">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-[#10121C] shadow-xl ring-1 ring-white/25">
                <img
                  src={profile.portraitUrl ?? '/images/chinthai-portrait.webp'}
                  alt={`${profile.name} — ${profile.roles}`}
                  width={720}
                  height={900}
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_18%]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TIMELINE */}
      <section id="timeline" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-12 sm:px-6 sm:py-20">
        <RevealBlock>
          <SectionHeading
            eyebrow="Timeline"
            title={
              <>
                Every chapter that <span className="font-editorial font-normal">shaped</span> us.
              </>
            }
          />
        </RevealBlock>

        {profile.milestones.length > 0 ? (
          <ol aria-label="Journey chapters" className="pt-6">
            {profile.milestones.map((milestone, index) => (
              <TimelineEntry
                key={milestone.id}
                milestone={milestone}
                onLeft={index % 2 === 0}
                last={index === profile.milestones.length - 1}
              />
            ))}
          </ol>
        ) : (
          <p className="text-sm text-[#475569]">No milestones have been published yet.</p>
        )}
      </section>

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
