import { ArrowUpRight, ChevronLeft, ChevronRight, Instagram, Play, Youtube } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { extractInstagramReelCode } from '../data/siteData'
import type { ReelItem } from '../types'
import { ACCENT_MAP } from './accentStyles'
import { GlassModal, StatusPill } from './GlassUI'

function Thumbnail({ item, fit = false }: { item: ReelItem; fit?: boolean }) {
  const [failed, setFailed] = useState(false)
  if (!item.thumbnailUrl || failed) {
    return (
      <div className={`grid h-full place-items-center bg-gradient-to-br text-white ${ACCENT_MAP[item.accent].reelSurface}`}>
        {item.platform === 'youtube' ? <Youtube /> : <Instagram />}
      </div>
    )
  }
  return (
    <img src={item.thumbnailUrl} alt="" loading="lazy" onError={() => setFailed(true)}
      className={`h-full w-full ${fit ? "object-contain" : "object-cover"}`} />
  )
}

function AutoScrollRow({
  title,
  items,
  featured,
  pausedExternally,
  onSelect,
}: {
  title: string
  items: ReelItem[]
  featured: boolean
  pausedExternally: boolean
  onSelect: (item: ReelItem) => void
}) {
  const rowRef = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)

  const stepBy = (dir: 1 | -1) => {
    const el = rowRef.current
    if (!el) return
    const card = el.querySelector<HTMLElement>('[data-media-card]')
    const delta = (card?.offsetWidth ?? 320) + 20
    const maxScroll = el.scrollWidth - el.clientWidth
    if (maxScroll <= 4) return
    if (dir === 1 && el.scrollLeft >= maxScroll - 8) {
      el.scrollTo({ left: 0, behavior: 'smooth' })
    } else if (dir === -1 && el.scrollLeft <= 8) {
      el.scrollTo({ left: maxScroll, behavior: 'smooth' })
    } else {
      el.scrollBy({ left: dir * delta, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    if (paused || pausedExternally || items.length <= 1) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => stepBy(1), 3200)
    return () => window.clearInterval(id)
  }, [paused, pausedExternally, items.length])

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        {title ? (
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#10121C]">{title}</h2>
        ) : (
          <span className={`text-[11px] font-bold tracking-[0.12em] uppercase ${featured ? 'text-[#16D9A0]' : 'text-[#5B21B6]'}`}>
            Auto-scrolling rail
          </span>
        )}
        {items.length > 1 && (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => stepBy(-1)}
              aria-label="Scroll previous"
              className={`pressable inline-flex h-10 w-10 items-center justify-center rounded-full ${
                featured
                  ? 'border border-white/15 bg-white/10 text-white hover:bg-white/20'
                  : 'glass-pill text-[#10121C] hover:bg-white'
              }`}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => stepBy(1)}
              aria-label="Scroll next"
              className={`pressable inline-flex h-10 w-10 items-center justify-center rounded-full ${
                featured
                  ? 'border border-white/15 bg-white/10 text-white hover:bg-white/20'
                  : 'glass-pill text-[#10121C] hover:bg-white'
              }`}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={rowRef}
        className="scroll-x-clean flex snap-x snap-mandatory gap-4 pb-2 sm:gap-5"
      >
        {items.map((item) => {
          const isVlog = item.format === 'vlog'
          return (
            <button
              key={item.id}
              data-media-card=""
              type="button"
              onClick={() => onSelect(item)}
              className={`interactive-card pressable group flex shrink-0 snap-start flex-row items-stretch overflow-hidden rounded-2xl bg-white text-left text-[#10121C] shadow-sm ring-1 ring-black/6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500 sm:rounded-3xl ${
                isVlog
                  ? 'w-[86vw] sm:w-[27rem] lg:w-[29rem]'
                  : 'w-[80vw] sm:w-[22rem] lg:w-[24rem]'
              }`}
            >
              <div className={`relative shrink-0 overflow-hidden bg-[#10121C] ${
                isVlog ? 'w-32 sm:w-44 md:w-48' : 'w-28 sm:w-32'
              }`}>
                <div className={`h-full w-full ${isVlog ? 'aspect-video' : 'aspect-[4/5]'}`}>
                  <Thumbnail item={item} fit={false} />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                  {item.platform === 'youtube' ? <Youtube className="h-3 w-3 text-[#FF7849]" /> : <Instagram className="h-3 w-3 text-[#16D9A0]" />}
                  <span className="hidden sm:inline">{item.platform === 'youtube' ? 'YouTube' : 'Instagram'}</span>
                </span>
                <span className="absolute inset-0 m-auto grid h-9 w-9 place-items-center rounded-full bg-white/95 text-[#10121C] shadow-md transition-transform duration-200 group-hover:scale-110 sm:h-10 sm:w-10">
                  <Play className="ml-0.5 h-3.5 w-3.5 sm:h-4 sm:w-4" fill="currentColor" aria-hidden="true" />
                </span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3.5 sm:p-4.5">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] font-bold tracking-wide uppercase">
                    <span className="text-[#5B21B6]">{item.category}</span>
                    {item.publishedDateLabel && <span className="text-[#64748B]">• {item.publishedDateLabel}</span>}
                  </div>
                  <h3 className="font-display mt-1 line-clamp-2 text-[14.5px] leading-snug font-extrabold tracking-tight sm:text-base">
                    {item.title}
                  </h3>
                  {(featured || isVlog) && item.caption && (
                    <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[#475569] sm:text-xs">
                      {item.caption}
                    </p>
                  )}
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 pt-1.5 text-[11px] font-semibold text-[#475569]">
                  <span className="truncate">{item.durationLabel}</span>
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#10121C]/6 text-[#5B21B6] transition-colors group-hover:bg-[#7C3AED] group-hover:text-white">
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function MediaGallery({ items, featured = false }: { items: ReelItem[]; featured?: boolean }) {
  const [selected, setSelected] = useState<ReelItem | null>(null)
  const [playing, setPlaying] = useState(false)
  const instagram = selected && extractInstagramReelCode(selected.url)
  const embed = selected?.youtubeId
    ? `https://www.youtube-nocookie.com/embed/${selected.youtubeId}?rel=0`
    : instagram ? `https://www.instagram.com/reel/${instagram}/embed/` : null
  const groups = featured ? [{ title: '', items }] : [
    { title: 'Reels & Shorts', items: items.filter(item => item.format !== 'vlog') },
    { title: 'YouTube Vlogs & Videos', items: items.filter(item => item.format === 'vlog') },
  ]

  return (
    <div className="space-y-12">
      {groups.map((group) => group.items.length > 0 && (
        <AutoScrollRow
          key={group.title || 'featured'}
          title={group.title}
          items={group.items}
          featured={featured}
          pausedExternally={Boolean(selected)}
          onSelect={(item) => { setPlaying(false); setSelected(item) }}
        />
      ))}
      <GlassModal open={Boolean(selected)} title={selected?.title ?? 'Video Preview'} onClose={() => {
        setPlaying(false)
        setSelected(null)
      }}>
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusPill label={selected.platform === 'youtube' ? 'YouTube' : 'Instagram'} tone="violet" />
              <StatusPill label={selected.category} />
              {selected.publishedDateLabel && <StatusPill label={selected.publishedDateLabel} tone="mint" />}
            </div>
            <div className={`relative mx-auto overflow-hidden rounded-2xl bg-[#10121C] ${selected.format === 'vlog' ? 'aspect-video' : 'aspect-[9/16] max-w-xs'}`}>
              {playing && embed ? (
                <iframe title={selected.title} src={embed} className="h-full w-full"
                  allow="encrypted-media; picture-in-picture" allowFullScreen />
              ) : (
                <>
                  <Thumbnail item={selected} fit />
                  {embed && (
                    <button type="button" onClick={() => setPlaying(true)}
                      className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold">
                        <Play className="h-4 w-4" fill="currentColor" />
                        {selected.youtubeId ? 'Load Video Player' : 'Load Instagram Reel'}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
            <p className="text-sm leading-relaxed text-[#475569]">{selected.caption}</p>
            <a href={selected.url} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#10121C] px-5 py-3 text-sm font-bold text-white">
              {selected.platform === 'youtube' ? 'Watch on YouTube' : 'Watch on Instagram'}
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        )}
      </GlassModal>
    </div>
  )
}
