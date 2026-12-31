import { ArrowUpRight, ChevronLeft, ChevronRight, Instagram, Play, Youtube } from 'lucide-react'
import { useRef, useState } from 'react'
import { extractInstagramReelCode } from '../data/siteData'
import type { ReelItem } from '../types'
import { GlassModal } from './GlassUI'

function Artwork({ item }: { item: ReelItem }) {
  const [failed, setFailed] = useState(false)
  const thumbnail = failed ? null : item.thumbnailUrl
  return (
    <img
      src={thumbnail || '/images/chinthai-portrait.webp'}
      onError={() => setFailed(true)}
      alt=""
      className={`absolute inset-0 h-full w-full object-cover ${thumbnail ? '' : 'object-[50%_30%]'}`}
    />
  )
}

function Format({ item }: { item: ReelItem }) {
  const Icon = item.platform === 'youtube' ? Youtube : Instagram
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
      <Icon className={`size-4 ${item.platform === 'youtube' ? 'text-[#ff655a]' : 'text-[#fa91cf]'}`} aria-hidden />
      {item.format === 'vlog' ? 'YouTube' : item.format === 'short' ? 'Short' : 'Reel'}
    </span>
  )
}

function Spotlight({ items, onPlay }: { items: ReelItem[]; onPlay: (item: ReelItem) => void }) {
  const [activeId, setActiveId] = useState(items[0].id)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const index = Math.max(0, items.findIndex(item => item.id === activeId))
  const active = items[index]
  const queue = Array.from({ length: Math.min(3, items.length - 1) }, (_, offset) =>
    items[(index + offset + 1) % items.length],
  )

  function step(direction: number) {
    setActiveId(items[(index + direction + items.length) % items.length].id)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-7">
      <div
        className="relative isolate flex min-h-[320px] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-[#222537] p-5 sm:min-h-[390px] sm:p-9"
        onTouchStart={event => {
          const touch = event.touches[0]
          touchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
        }}
        onTouchEnd={event => {
          const start = touchStart.current
          touchStart.current = null
          if (!start || event.touches.length || items.length < 2) return
          const touch = event.changedTouches[0]
          const dx = touch.clientX - start.x
          const dy = touch.clientY - start.y
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1)
        }}
      >
        <div key={active.id} className="feature-art absolute inset-0">
          <Artwork item={active} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#080a13] via-[#080a13]/45 to-black/10" />
        <div className="relative">
          <div aria-live="polite">
            <div key={active.id} className="content-enter">
              <div className="flex items-center gap-3 text-white">
                <Format item={active} />
                <span className="text-xs font-bold tracking-wider text-[#44edbd] uppercase">{active.category}</span>
              </div>
              <h2 className="font-display mt-3 max-w-xl text-2xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">
                {active.title}
              </h2>
            </div>
          </div>
          <div className="mt-6 flex items-center justify-between gap-2">
            <button type="button" onClick={() => onPlay(active)}
              className="pressable inline-flex min-h-12 items-center gap-2 rounded-full bg-[#46e8b6] px-5 text-sm font-bold text-[#10121c] hover:bg-[#85f8d4]">
              <Play className="size-4" fill="currentColor" aria-hidden /> Watch now
            </button>
            {items.length > 1 && (
              <div className="flex gap-2">
                {[-1, 1].map(direction => {
                  const Icon = direction === -1 ? ChevronLeft : ChevronRight
                  return (
                    <button key={direction} type="button" aria-label={direction === -1 ? 'Previous feature' : 'Next feature'}
                      onClick={() => step(direction)}
                      className="pressable grid size-11 place-items-center rounded-full border border-white/25 bg-white/10 backdrop-blur-md hover:bg-white/25">
                      <Icon className="size-5" aria-hidden />
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      {queue.length > 0 && (
        <div className="flex flex-col justify-center gap-3">
          <h3 className="mb-1 text-lg font-bold">Up next</h3>
          <div className="snap-rail flex gap-3 lg:flex-col lg:overflow-visible">
            {queue.map(item => (
              <button key={item.id} type="button" onClick={() => onPlay(item)}
                className="group pressable flex w-[85%] shrink-0 snap-start items-center gap-3 rounded-2xl bg-white/6 p-3 text-left hover:bg-white/12 sm:w-[48%] lg:w-full">
                <span className="relative aspect-[4/3] w-[30%] max-w-28 shrink-0 overflow-hidden rounded-xl bg-slate-800">
                  <Artwork item={item} />
                  <span className="absolute inset-0 grid place-items-center bg-black/20">
                    <Play className="size-5 drop-shadow-md" fill="currentColor" aria-hidden />
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="text-white/70"><Format item={item} /></span>
                  <span className="mt-1 line-clamp-2 text-sm leading-snug font-semibold group-hover:text-[#46e8b6]">{item.title}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function VideoCard({ item, onPlay }: { item: ReelItem; onPlay: () => void }) {
  return (
    <button type="button" onClick={onPlay}
      className="group pressable interactive-card overflow-hidden rounded-3xl bg-white text-left shadow-sm ring-1 ring-black/5 hover:shadow-lg">
      <span className="relative block aspect-video overflow-hidden bg-[#222537] text-white">
        <span className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105">
          <Artwork item={item} />
        </span>
        <span className="absolute top-3 left-3 rounded-full bg-black/65 px-3 py-1.5 backdrop-blur-md">
          <Format item={item} />
        </span>
        <span className="absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-white text-[#10121c] group-hover:bg-[#46e8b6]">
          <Play className="ml-0.5 size-4" fill="currentColor" aria-hidden />
        </span>
      </span>
      <span className="block p-5">
        <span className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="text-[#6d28d9]">{item.category}</span>
          {item.publishedDateLabel && <span>· {item.publishedDateLabel}</span>}
        </span>
        <span className="mt-2 block text-lg leading-snug font-bold tracking-tight text-[#10121c]">{item.title}</span>
      </span>
    </button>
  )
}

export function MediaGallery({ items, library = false }: {
  items: ReelItem[]
  library?: boolean
}) {
  const [selected, setSelected] = useState<ReelItem | null>(null)
  const [playing, setPlaying] = useState(false)
  const instagram = selected && extractInstagramReelCode(selected.url)
  const embed = selected?.youtubeId
    ? `https://www.youtube-nocookie.com/embed/${selected.youtubeId}?rel=0`
    : instagram ? `https://www.instagram.com/reel/${instagram}/embed/` : null
  const index = items.findIndex(item => item.id === selected?.id)

  function select(item: ReelItem | null) {
    setPlaying(false)
    setSelected(item)
  }

  return (
    <>
      {!library && items.length > 0 && <Spotlight items={items} onPlay={select} />}
      {library && (
        <div className="result-list grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(item => <VideoCard key={item.id} item={item} onPlay={() => select(item)} />)}
        </div>
      )}
      <GlassModal open={Boolean(selected)} title={selected?.title ?? 'Video'} onClose={() => select(null)}>
        {selected && (
          <div className="space-y-4">
            <div key={selected.id} className={`content-enter relative mx-auto overflow-hidden rounded-2xl bg-[#10121c] ${selected.format === 'vlog' ? 'aspect-video' : 'aspect-[9/16] w-full max-w-[min(19rem,29dvh)]'}`}>
              {playing && embed ? (
                <iframe title={selected.title} src={embed} className="h-full w-full"
                  allow="encrypted-media; picture-in-picture" allowFullScreen />
              ) : (
                <>
                  <Artwork key={selected.id} item={selected} />
                  <div className="absolute inset-0 grid place-items-center bg-black/30">
                    {embed && (
                      <button type="button" onClick={() => setPlaying(true)}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold">
                        <Play className="size-4" fill="currentColor" aria-hidden /> Load player
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <a href={selected.url} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#10121c] px-4 py-3 text-sm font-bold text-white">
                Watch on {selected.platform === 'youtube' ? 'YouTube' : 'Instagram'}
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
              {items.length > 1 && index >= 0 && (
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <button type="button" aria-label="Previous video" disabled={index === 0}
                    className="pressable grid size-11 place-items-center rounded-full bg-white disabled:opacity-40"
                    onClick={() => select(items[index - 1])}><ChevronLeft aria-hidden /></button>
                  {index + 1} / {items.length}
                  <button type="button" aria-label="Next video" disabled={index === items.length - 1}
                    className="pressable grid size-11 place-items-center rounded-full bg-white disabled:opacity-40"
                    onClick={() => select(items[index + 1])}><ChevronRight aria-hidden /></button>
                </div>
              )}
            </div>
            {selected.caption && <p className="text-sm leading-relaxed text-slate-600">{selected.caption}</p>}
          </div>
        )}
      </GlassModal>
    </>
  )
}
