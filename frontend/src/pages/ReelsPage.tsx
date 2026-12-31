import { ArrowUpRight, Instagram, Search, Youtube } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MediaGallery } from '../components/MediaGallery'
import { SOCIAL_LINKS, VERIFIED_MEDIA_ITEMS } from '../data/siteData'
import { apiService } from '../services/api'

const formats = ['All videos', 'Reels & Shorts', 'Vlogs & Videos'] as const

export function ReelsPage() {
  const [items, setItems] = useState(VERIFIED_MEDIA_ITEMS)
  const [category, setCategory] = useState('')
  const [format, setFormat] = useState<(typeof formats)[number]>('All videos')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true
    apiService.getReels().then(data => {
      if (active) setItems(data)
    }).catch(() => {
      // Keep the local collection available offline.
    })
    return () => { active = false }
  }, [])

  const categories = Array.from(new Set(items.map(item => item.category)))
  const query = search.trim().toLowerCase()
  const results = items.filter(item =>
    (!category || item.category === category) &&
    (format === 'All videos' || (format === 'Reels & Shorts' ? item.format !== 'vlog' : item.format === 'vlog')) &&
    [item.title, item.caption, item.category].some(value => value.toLowerCase().includes(query)),
  )

  return (
    <div>
      <section className="bg-[#10121c] text-white">
        <div className="max-w-6xl pb-10 sm:pb-14">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Reels & Videos</h1>
            <div className="flex gap-2">
              {[
                { name: 'Instagram', url: SOCIAL_LINKS.instagram, Icon: Instagram },
                { name: 'YouTube', url: SOCIAL_LINKS.youtubeFeatured, Icon: Youtube },
              ].map(({ name, url, Icon }) => (
                <a key={name} href={url} target="_blank" rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-xs font-semibold hover:bg-white/10">
                  <Icon className="size-4" aria-hidden /> {name} <ArrowUpRight className="size-3.5" aria-hidden />
                </a>
              ))}
            </div>
          </div>
          <MediaGallery items={items} />
        </div>
      </section>

      <section className="max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#10121c]">
            Browse videos <span aria-live="polite" className="ml-1 text-lg font-medium text-slate-500">{results.length}</span>
          </h2>
          <label className="flex min-h-12 w-full items-center gap-2 rounded-full bg-white px-4 ring-1 ring-black/10 focus-within:ring-violet-500 sm:w-72">
            <Search className="size-4 text-slate-500" aria-hidden />
            <input type="search" value={search} onChange={event => setSearch(event.target.value)}
              aria-label="Search videos" placeholder="Search videos" className="min-w-0 flex-1 text-sm outline-none" />
          </label>
        </div>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Video format" className="flex flex-wrap gap-2">
            {formats.map(value => (
              <button key={value} type="button" aria-pressed={format === value} onClick={() => setFormat(value)}
                className="pressable min-h-11 rounded-full bg-white px-4 text-sm font-semibold text-slate-700 ring-1 ring-black/5 hover:bg-slate-100 aria-pressed:bg-[#10121c] aria-pressed:text-white">
                {value}
              </button>
            ))}
          </div>
          <select value={category} onChange={event => setCategory(event.target.value)}
            aria-label="Category" className="min-h-11 max-w-full rounded-full bg-white px-4 text-sm font-semibold text-slate-700 ring-1 ring-black/10">
            <option value="">All categories</option>
            {categories.map(value => <option key={value}>{value}</option>)}
          </select>
        </div>
        {results.length > 0 ? <MediaGallery items={results} library /> : (
          <div className="glass rounded-3xl p-10 text-center">
            <p className="font-semibold">No matching videos</p>
            <button type="button" className="mt-3 min-h-11 font-bold text-violet-700"
              onClick={() => { setSearch(''); setFormat('All videos'); setCategory('') }}>
              Clear filters
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
