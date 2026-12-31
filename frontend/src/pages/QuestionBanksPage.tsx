import { BookOpen, FileText, LayoutGrid, List, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ACCENT_MAP } from '../components/accentStyles'
import { GlassCard, GlassModal, PageHero, StatusPill } from '../components/GlassUI'
import { StudyHubNav } from '../components/StudyHubNav'
import { apiService, PublicApiError, type StudyTaxonomy } from '../services/api'
import type { QuestionBankItem, QuestionDetailItem } from '../types'

const DIFFICULTIES = ['All', 'Foundation', 'Intermediate', 'Advanced'] as const

export function QuestionBanksPage() {
  const [items, setItems] = useState<QuestionBankItem[]>([])
  const [taxonomy, setTaxonomy] = useState<StudyTaxonomy>({ courses: [], subjects: [], categories: [] })
  const [query, setQuery] = useState('')
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]>('All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [yearFilter, setYearFilter] = useState('All')
  const [subjectFilter, setSubjectFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [selected, setSelected] = useState<QuestionBankItem | null>(null)
  const [bankQuestions, setBankQuestions] = useState<QuestionDetailItem[]>([])
  const [questionsLoading, setQuestionsLoading] = useState(false)
  const [questionsError, setQuestionsError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    apiService
      .getQuestionBanks()
      .then((res) => {
        setItems(res.items)
        setTaxonomy(res.taxonomy)
        setLoading(false)
      })
      .catch((err) => {
        setError(
          err instanceof PublicApiError
            ? err.message
            : 'Question banks service is currently unavailable. Please try again later.',
        )
        setLoading(false)
      })
  }

  useEffect(() => {
    load()
  }, [])

  const openDetail = (bank: QuestionBankItem) => {
    setSelected(bank)
    setBankQuestions([])
    setQuestionsError('')
    setQuestionsLoading(true)
    apiService
      .getBankQuestions(bank.id)
      .then((list) => {
        setBankQuestions(list)
        setQuestionsLoading(false)
      })
      .catch(() => {
        setQuestionsError('Unable to load the question list right now.')
        setQuestionsLoading(false)
      })
  }

  const courses = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.course).filter((c) => c && c !== 'All Courses')))],
    [items],
  )
  const years = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.examTag).filter(Boolean)))],
    [items],
  )
  const subjects = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.subject).filter(Boolean)))],
    [items],
  )
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(taxonomy.categories.map((c) => c.name)))],
    [taxonomy.categories],
  )
  const categoryNameById = useMemo(
    () => new Map(taxonomy.categories.map((c) => [c.id, c.name])),
    [taxonomy.categories],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      const catName = item.categoryId ? categoryNameById.get(item.categoryId) ?? '' : ''
      return (
        (difficulty === 'All' || item.difficulty === difficulty) &&
        (courseFilter === 'All' || item.course === courseFilter) &&
        (yearFilter === 'All' || item.examTag === yearFilter) &&
        (subjectFilter === 'All' || item.subject === subjectFilter) &&
        (categoryFilter === 'All' || catName === categoryFilter) &&
        (!q ||
          item.title.toLowerCase().includes(q) ||
          item.subject.toLowerCase().includes(q) ||
          item.examTag.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q))
      )
    })
  }, [items, query, difficulty, courseFilter, yearFilter, subjectFilter, categoryFilter, categoryNameById])

  const hasActiveFilters =
    query.trim() !== '' ||
    difficulty !== 'All' ||
    courseFilter !== 'All' ||
    yearFilter !== 'All' ||
    subjectFilter !== 'All' ||
    categoryFilter !== 'All'

  const clearFilters = () => {
    setQuery('')
    setDifficulty('All')
    setCourseFilter('All')
    setYearFilter('All')
    setSubjectFilter('All')
    setCategoryFilter('All')
  }

  return (
    <div>
      <PageHero
        compact
        eyebrow="Study Hub · Question Banks"
        title="Practice question banks"
        subtitle="Browse published question banks by course, academic year, subject, category, and difficulty."
      />

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <StudyHubNav />

        {/* Shared Filter Bar */}
        <div className="glass mb-6 space-y-3 rounded-3xl p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative sm:col-span-2 lg:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5B6476]" aria-hidden="true" />
              <label htmlFor="qb-search" className="visually-hidden">Search question banks</label>
              <input
                id="qb-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, subject, or tag…"
                className="field-input min-h-[44px] py-2 pl-10"
              />
            </div>

            {courses.length > 1 && (
              <div>
                <label htmlFor="qb-course" className="visually-hidden">Course</label>
                <select id="qb-course" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} className="field-input min-h-[44px] py-2">
                  {courses.map((c) => <option key={c} value={c}>{c === 'All' ? 'All courses' : c}</option>)}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="qb-year" className="visually-hidden">Academic year or exam tag</label>
              <select id="qb-year" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className="field-input min-h-[44px] py-2">
                {years.map((y) => <option key={y} value={y}>{y === 'All' ? 'All years / tags' : y}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="qb-subject" className="visually-hidden">Subject</label>
              <select id="qb-subject" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="field-input min-h-[44px] py-2">
                {subjects.map((s) => <option key={s} value={s}>{s === 'All' ? 'All subjects' : s}</option>)}
              </select>
            </div>

            {categories.length > 1 && (
              <div>
                <label htmlFor="qb-category" className="visually-hidden">Category</label>
                <select id="qb-category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="field-input min-h-[44px] py-2">
                  {categories.map((cat) => <option key={cat} value={cat}>{cat === 'All' ? 'All categories' : cat}</option>)}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="scroll-x-clean flex items-center gap-1.5">
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setDifficulty(level)}
                  className={`chip pressable inline-flex min-h-[40px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    difficulty === level
                      ? 'bg-[#10121C] text-white'
                      : 'border border-[#10121C]/10 bg-white/80 text-[#334155]'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#5B6476] tabular-nums">
                {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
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
                  onClick={() => setView('grid')}
                  aria-pressed={view === 'grid'}
                  aria-label="Grid view"
                  className={`pressable inline-flex h-10 w-10 items-center justify-center rounded-full ${
                    view === 'grid' ? 'bg-[#10121C] text-white' : 'text-[#475569]'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                </button>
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
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass h-48 animate-pulse rounded-3xl p-6" />
            ))}
          </div>
        ) : error ? (
          <GlassCard className="py-12 text-center">
            <p className="text-base font-bold text-[#10121C]">Service temporarily unavailable</p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">{error}</p>
            <button
              type="button"
              onClick={load}
              className="pressable mt-5 min-h-[44px] rounded-full bg-[#10121C] px-6 py-2.5 text-xs font-bold text-white"
            >
              Retry
            </button>
          </GlassCard>
        ) : items.length === 0 ? (
          <GlassCard className="py-14 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-[#7C3AED]/70" aria-hidden="true" />
            <p className="mt-3 text-base font-extrabold text-[#10121C]">No published question banks yet</p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">
              Verified question banks appear here automatically as soon as they are published from Content Studio.
            </p>
            <Link
              to="/pdf-library"
              className="pressable mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#10121C] px-5 py-2.5 text-xs font-bold text-white"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Check PDF Library
            </Link>
          </GlassCard>
        ) : filtered.length === 0 ? (
          <GlassCard className="py-12 text-center">
            <p className="text-base font-bold text-[#10121C]">No matching question banks</p>
            <p className="mt-1 text-sm text-[#475569]">Adjust your search or clear active filters.</p>
            <button
              type="button"
              onClick={clearFilters}
              className="pressable mt-4 min-h-[44px] rounded-full bg-[#10121C] px-5 py-2 text-xs font-bold text-white"
            >
              Clear filters
            </button>
          </GlassCard>
        ) : view === 'list' ? (
          <div className="result-list glass divide-y divide-[#10121C]/8 overflow-hidden rounded-3xl">
            {filtered.map((item) => {
              const style = ACCENT_MAP[item.accent]
              return (
                <div key={item.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill label={item.difficulty} tone={item.accent} />
                      <span className="text-xs font-semibold text-[#5B6476]">{item.subject}</span>
                      <span className="text-xs text-[#5B6476]">• {item.examTag}</span>
                      <span className="text-xs text-[#5B6476]">• {item.updatedLabel}</span>
                    </div>
                    <h2 className="mt-1.5 text-base font-bold text-[#10121C]">{item.title}</h2>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-xs font-semibold text-[#5B6476] tabular-nums">
                      {item.questionCount} Qs
                    </span>
                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className={`pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold ${style.iconBg}`}
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Open
                    </button>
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
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusPill label={item.difficulty} tone={item.accent} />
                      <span className="text-xs font-semibold text-[#5B6476] tabular-nums">
                        {item.questionCount} Qs
                      </span>
                    </div>
                    <h2 className="heading-tight mt-4 text-lg font-extrabold text-[#10121C]">
                      {item.title}
                    </h2>
                    {item.summary && (
                      <p className="mt-2 text-sm leading-relaxed text-[#475569]">{item.summary}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[#10121C]/8 pt-4">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#10121C]">{item.subject}</p>
                      <p className="text-[11px] text-[#5B6476]">{item.examTag} · {item.updatedLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className="pressable inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-[#10121C] px-4 py-2 text-xs font-bold text-white"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Open
                    </button>
                  </div>
                </GlassCard>
              )
            })}
          </div>
        )}
      </section>

      {/* Question Bank Detail Modal with Actual Question List */}
      <GlassModal
        open={Boolean(selected)}
        title={selected?.title ?? 'Question Bank'}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill label={selected.difficulty} tone={selected.accent} />
              <StatusPill label={selected.subject} tone="neutral" />
              <StatusPill label={selected.examTag} tone="sky" />
              <StatusPill label={selected.updatedLabel} tone="mint" />
            </div>
            {selected.summary && (
              <p className="text-sm leading-relaxed text-[#475569]">{selected.summary}</p>
            )}

            <div className="border-t border-[#10121C]/10 pt-4">
              <h3 className="text-xs font-bold tracking-wider text-[#5B21B6] uppercase">
                Questions ({selected.questionCount})
              </h3>

              {questionsLoading ? (
                <div className="mt-3 space-y-2">
                  {[1, 2].map((n) => <div key={n} className="h-16 animate-pulse rounded-2xl bg-slate-100" />)}
                </div>
              ) : questionsError ? (
                <p className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
                  {questionsError}
                </p>
              ) : bankQuestions.length === 0 ? (
                <p className="mt-3 text-sm text-[#5B6476]">
                  No individual questions have been published in this bank yet.
                </p>
              ) : (
                <ol className="mt-3 space-y-3">
                  {bankQuestions.map((q, idx) => (
                    <li key={q.id} className="rounded-2xl border border-[#10121C]/8 bg-white/85 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-[#10121C]">
                          {idx + 1}. {q.prompt}
                        </p>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                          {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
                        </span>
                      </div>
                      {q.optionsJson && q.optionsJson.length > 0 && (
                        <ul className="mt-2 space-y-1 pl-4 text-xs text-[#334155]">
                          {q.optionsJson.map((opt, i) => (
                            <li key={i}>• {opt}</li>
                          ))}
                        </ul>
                      )}
                      {q.correctAnswer && (
                        <details className="mt-2.5 text-xs">
                          <summary className="cursor-pointer font-bold text-[#5B21B6]">
                            Show answer
                          </summary>
                          <p className="mt-1 font-medium text-[#065F46]">{q.correctAnswer}</p>
                          {q.explanation && <p className="mt-1 text-[#475569]">{q.explanation}</p>}
                        </details>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="pt-2">
              <Link
                to="/pdf-library"
                className="glass-pill pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-[#10121C]"
              >
                <FileText className="h-4 w-4 text-[#057A57]" aria-hidden="true" />
                Browse Related PDFs
              </Link>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  )
}
