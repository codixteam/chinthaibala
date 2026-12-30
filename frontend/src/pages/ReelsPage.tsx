import { ArrowUpRight, Instagram, Youtube } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { MediaGallery } from '../components/MediaGallery'
import { PageHero } from '../components/GlassUI'
import { SOCIAL_LINKS, VERIFIED_MEDIA_ITEMS } from '../data/siteData'
import { apiService } from '../services/api'
import type { ReelItem } from '../types'

const FORMAT_FILTERS = ['All', 'Reels & Shorts', 'YouTube Vlogs'] as const

export function ReelsPage() {
  const [items, setItems] = useState<ReelItem[]>(VERIFIED_MEDIA_ITEMS)
  const [category, setCategory] = useState('All')
  const [formatFilter, setFormatFilter] = useState<(typeof FORMAT_FILTERS)[number]>('All')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    apiService
      .getReels()
      .then((data) => {
        if (active) {
          setItems(data)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(items.map((r) => r.category)))],
    [items],
  )

  const filtered = useMemo(
    () =>
      items.filter((r) => {
        const matchCat = category === 'All' || r.category === category
        const matchFmt =
          formatFilter === 'All' ||
          (formatFilter === 'Reels & Shorts' && (r.format === 'reel' || r.format === 'short')) ||
          (formatFilter === 'YouTube Vlogs' && r.format === 'vlog')
        return matchCat && matchFmt
      }),
    [items, category, formatFilter],
  )

  return (
    <div>
      <PageHero
        compact
        eyebrow="Reels & Vlogs"
        title="Creator portfolio"
        subtitle="Verified YouTube vlogs, YouTube Shorts, and Instagram reels. Embeds load only after you click play — zero autoplaying audio."
      >
        <a
          href={SOCIAL_LINKS.instagram}
          target="_blank"
          rel="noreferrer"
          className="bg-gradient-cta pressable inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white sm:text-sm"
        >
          <Instagram className="h-4 w-4 text-[#16D9A0]" aria-hidden="true" />
          <span>Instagram</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
        <a
          href={SOCIAL_LINKS.youtubeFeatured}
          target="_blank"
          rel="noreferrer"
          className="glass-pill pressable btn-glass-hover inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-[#10121C] sm:text-sm"
        >
          <Youtube className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
          <span>YouTube</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </PageHero>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="glass mb-8 flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="scroll-x-clean flex items-center gap-1.5">
            {FORMAT_FILTERS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`chip pressable inline-flex min-h-[40px] shrink-0 items-center rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  formatFilter === fmt ? 'bg-[#10121C] text-white' : 'border border-[#10121C]/10 bg-white/80 text-[#334155]'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <div className="scroll-x-clean flex items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`chip pressable inline-flex min-h-[40px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  category === cat ? 'bg-[#7C3AED] text-white' : 'glass-subtle text-[#334155]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading && items.length === 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {[1, 2].map((n) => <div key={n} className="glass h-32 animate-pulse rounded-3xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass rounded-3xl p-10 text-center">
            <p className="font-bold text-[#10121C]">No published videos match these filters</p>
            <button
              type="button"
              onClick={() => {
                setCategory('All')
                setFormatFilter('All')
              }}
              className="pressable mt-4 min-h-[44px] rounded-full bg-[#10121C] px-5 py-2 text-xs font-bold text-white"
            >
              Show all
            </button>
          </div>
        ) : (
          <MediaGallery items={filtered} />
        )}
      </section>
    </div>
  )
}
