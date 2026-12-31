import { Download, ExternalLink, Eye, FileText, LayoutGrid, List, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ACCENT_MAP } from '../components/accentStyles'
import { GlassCard, GlassModal, PageHero, StatusPill } from '../components/GlassUI'
import { StudyHubNav } from '../components/StudyHubNav'
import { apiService, PublicApiError } from '../services/api'
import type { PdfResourceItem } from '../types'

export function PdfLibraryPage() {
  const [items, setItems] = useState<PdfResourceItem[]>([])
  const [query, setQuery] = useState('')
  const [courseFilter, setCourseFilter] = useState('All')
  const [subjectFilter, setSubjectFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [previewItem, setPreviewItem] = useState<PdfResourceItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    apiService
      .getPdfLibrary()
      .then((res) => {
        setItems(res.items)
        setLoading(false)
      })
      .catch((err) => {
        setError(
          err instanceof PublicApiError
            ? err.message
            : 'PDF library service is currently unavailable. Please try again later.',
        )
        setLoading(false)
      })
  }

  useEffect(() => {
    load()
  }, [])

  const courses = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.course).filter((c) => c && c !== 'All Courses')))],
    [items],
  )
  const subjects = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.subject).filter(Boolean)))],
    [items],
  )
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(items.map((item) => item.category)))],
    [items],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      return (
        (courseFilter === 'All' || item.course === courseFilter) &&
        (subjectFilter === 'All' || item.subject === subjectFilter) &&
        (categoryFilter === 'All' || item.category === categoryFilter) &&
        (!q ||
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.subject.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q))
      )
    })
  }, [items, query, courseFilter, subjectFilter, categoryFilter])

  const hasActiveFilters =
    query.trim() !== '' || courseFilter !== 'All' || subjectFilter !== 'All' || categoryFilter !== 'All'

  const clearFilters = () => {
    setQuery('')
    setCourseFilter('All')
    setSubjectFilter('All')
    setCategoryFilter('All')
  }

  return (
    <div>
      <PageHero
        compact
        eyebrow="Study Hub · PDF Library"
        title="PDF study library"
        subtitle="Preview notes, guides, and printable booklets inline or download directly to your device."
      />

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <StudyHubNav />

        <div className="glass mb-6 space-y-3 rounded-3xl p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5B6476]" aria-hidden="true" />
              <label htmlFor="pdf-search" className="visually-hidden">Search PDF library</label>
              <input
                id="pdf-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, subject, or category…"
                className="field-input min-h-[44px] py-2 pl-10"
              />
            </div>

            {courses.length > 1 && (
              <div>
                <label htmlFor="pdf-course" className="visually-hidden">Course</label>
                <select id="pdf-course" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} className="field-input min-h-[44px] py-2">
                  {courses.map((c) => <option key={c} value={c}>{c === 'All' ? 'All courses' : c}</option>)}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="pdf-subject" className="visually-hidden">Subject</label>
              <select id="pdf-subject" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="field-input min-h-[44px] py-2">
                {subjects.map((s) => <option key={s} value={s}>{s === 'All' ? 'All subjects' : s}</option>)}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="scroll-x-clean flex items-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`chip pressable inline-flex min-h-[40px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    categoryFilter === cat ? 'bg-[#10121C] text-white' : 'border border-[#10121C]/10 bg-white/80 text-[#334155]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#5B6476] tabular-nums">
                {filtered.length} {filtered.length === 1 ? 'document' : 'documents'}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="pressable inline-flex min-h-[40px] items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#7C3AED] ring-1 ring-[#7C3AED]/20"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear
                </button>
              )}
              <div className="inline-flex rounded-full border border-[#10121C]/10 bg-white/75 p-0.5" role="group" aria-label="View layout">
                <button
                  type="button"
                  onClick={() => setView('list')}
                  aria-pressed={view === 'list'}
                  aria-label="List view"
                  className={`pressable inline-flex h-10 w-10 items-center justify-center rounded-full ${
                    view === 'list' ? 'bg-[#10121C] text-white' : 'text-[#475569]'
                  }`}
                >
                  <List className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  aria-pressed={view === 'grid'}
                  aria-label="Grid view"
                  className={`pressable inline-flex h-10 w-10 items-center justify-center rounded-full ${
                    view === 'grid' ? 'bg-[#10121C] text-white' : 'text-[#475569]'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass h-24 animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : error ? (
          <GlassCard className="py-12 text-center">
            <p className="text-base font-bold text-[#10121C]">PDF service temporarily unavailable</p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">{error}</p>
            <button type="button" onClick={load} className="pressable mt-5 min-h-[44px] rounded-full bg-[#10121C] px-6 py-2.5 text-xs font-bold text-white">
              Retry
            </button>
          </GlassCard>
        ) : items.length === 0 ? (
          <GlassCard className="py-14 text-center">
            <FileText className="mx-auto h-10 w-10 text-[#057A57]/75" aria-hidden="true" />
            <p className="mt-3 text-base font-extrabold text-[#10121C]">No published PDFs yet</p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">
              Once verified PDF notes and study booklets are uploaded and published in Content Studio, inline preview and downloads appear here automatically.
            </p>
          </GlassCard>
        ) : filtered.length === 0 ? (
          <GlassCard className="py-12 text-center">
            <p className="text-base font-bold text-[#10121C]">No matching PDFs</p>
            <p className="mt-1 text-sm text-[#475569]">Try clearing your search or selecting another category.</p>
            <button type="button" onClick={clearFilters} className="pressable mt-4 min-h-[44px] rounded-full bg-[#10121C] px-5 py-2 text-xs font-bold text-white">
              Clear filters
            </button>
          </GlassCard>
        ) : view === 'list' ? (
          <div className="result-list glass divide-y divide-[#10121C]/8 overflow-hidden rounded-3xl">
            {filtered.map((item) => {
              const style = ACCENT_MAP[item.accent]
              return (
                <div key={item.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex min-w-0 items-center gap-4">
                    <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${style.iconBg}`}>
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold tracking-wider text-[#5B6476] uppercase">
                          {item.subject}
                        </span>
                        <span className="text-[11px] text-[#5B6476]">• {item.category}</span>
                      </div>
                      <h2 className="truncate text-base font-bold text-[#10121C]">{item.title}</h2>
                      <p className="text-xs text-[#5B6476]">
                        {item.sizeLabel} • {item.pagesLabel} • Uploaded {item.updatedLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {item.previewUrl ? (
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="glass-pill pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-[#10121C]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Preview
                      </button>
                    ) : null}
                    {item.downloadUrl ? (
                      <a
                        href={item.downloadUrl}
                        className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#10121C] px-4 py-2 text-xs font-bold text-white"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Download
                      </a>
                    ) : (
                      <StatusPill label="File unavailable" tone="amber" />
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="result-list grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              const style = ACCENT_MAP[item.accent]
              return (
                <GlassCard key={item.id} interactive className={`flex h-full flex-col justify-between gap-5 ${style.ring}`}>
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${style.iconBg}`}>
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <StatusPill label={item.sizeLabel} tone={item.accent} />
                    </div>
                    <p className="mt-4 text-[11px] font-bold tracking-wider text-[#5B6476] uppercase">
                      {item.subject} · {item.category}
                    </p>
                    <h2 className="heading-tight mt-1 text-lg font-extrabold text-[#10121C]">
                      {item.title}
                    </h2>
                    {item.description && (
                      <p className="mt-2 text-sm leading-relaxed text-[#475569]">{item.description}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#10121C]/8 pt-4">
                    <p className="text-xs font-semibold text-[#5B6476]">
                      {item.updatedLabel}
                    </p>
                    <div className="flex items-center gap-2">
                      {item.previewUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="glass-pill pressable inline-flex min-h-[44px] items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold text-[#10121C]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Preview
                        </button>
                      )}
                      {item.downloadUrl && (
                        <a
                          href={item.downloadUrl}
                          className="pressable inline-flex min-h-[44px] items-center gap-1 rounded-full bg-[#10121C] px-3.5 py-2 text-xs font-bold text-white"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          PDF
                        </a>
                      )}
                    </div>
                  </div>
                </GlassCard>
              )
            })}
          </div>
        )}
      </section>

      {/* Responsive PDF Inline Preview Modal with Browser Fallback */}
      <GlassModal
        open={Boolean(previewItem)}
        title={previewItem?.title ?? 'PDF Preview'}
        onClose={() => setPreviewItem(null)}
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill label={previewItem.subject} tone="neutral" />
              <StatusPill label={previewItem.sizeLabel} tone={previewItem.accent} />
              <StatusPill label={`Uploaded ${previewItem.updatedLabel}`} tone="mint" />
            </div>

            {previewItem.previewUrl ? (
              <div className="h-[58dvh] w-full overflow-hidden rounded-2xl border border-[#10121C]/10 bg-white">
                <iframe
                  title={previewItem.title}
                  src={previewItem.previewUrl}
                  className="h-full w-full border-0"
                />
              </div>
            ) : (
              <p className="rounded-2xl border border-amber-500/30 bg-amber-50/80 p-4 text-xs text-amber-950">
                Preview file is missing or unavailable.
              </p>
            )}

            <div className="flex flex-wrap gap-2.5">
              {previewItem.previewUrl && (
                <a
                  href={previewItem.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="glass-pill pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-[#10121C]"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Open in Browser
                </a>
              )}
              {previewItem.downloadUrl && (
                <a
                  href={previewItem.downloadUrl}
                  className="bg-gradient-cta pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download PDF
                </a>
              )}
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  )
}
