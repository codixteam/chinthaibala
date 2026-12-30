import { ArrowUpRight, Instagram, Play, Youtube } from 'lucide-react'
import { useState } from 'react'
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
      {groups.map((group, index) => group.items.length > 0 && (
        <section key={group.title}>
          {group.title && <h2 className="font-display mb-5 text-2xl font-extrabold tracking-tight text-[#10121C]">{group.title}</h2>}
          <div className={`grid gap-4 sm:gap-6 ${
            featured || index === 1
              ? 'sm:grid-cols-2'
              : group.items.length === 3
                ? 'sm:grid-cols-3'
                : 'grid-cols-2 lg:grid-cols-4'
          }`}>
            {group.items.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => { setPlaying(false); setSelected(item) }}
                className="group flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white text-left text-[#10121C] shadow-sm ring-1 ring-black/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500 sm:rounded-3xl"
              >
                <div className={`relative w-full overflow-hidden bg-[#10121C] ${
                  featured || item.format === 'vlog' ? 'aspect-video' : 'aspect-[9/16]'
                }`}>
                  <Thumbnail item={item} fit={featured && item.format !== 'vlog'} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[11px] font-semibold text-white">
                    {item.platform === 'youtube' ? <Youtube className="h-4 w-4" /> : <Instagram className="h-4 w-4" />}
                    {item.platform === 'youtube' ? 'YouTube' : 'Instagram'}
                  </span>
                  <span className="absolute inset-0 m-auto grid h-11 w-11 place-items-center rounded-full bg-white/95 text-[#10121C] shadow-lg sm:h-14 sm:w-14">
                    <Play className="ml-0.5 h-5 w-5" fill="currentColor" aria-hidden="true" />
                  </span>
                </div>
                <div className="flex w-full flex-1 flex-col gap-2 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold">
                    <span className="text-[#5B21B6]">{item.category}</span>
                    {item.publishedDateLabel && <span className="text-[#64748B]">{item.publishedDateLabel}</span>}
                  </div>
                  <h3 className="font-display text-base leading-snug font-bold tracking-tight sm:text-lg">{item.title}</h3>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-xs font-medium text-[#475569]">
                    <span>{item.durationLabel}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#5B21B6]" aria-hidden="true" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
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
