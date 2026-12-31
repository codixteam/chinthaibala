import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronDown, Flame, Search, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { GlassCard, PageHero, StatusPill } from '../components/GlassUI'
import { StudyHubNav } from '../components/StudyHubNav'
import { apiService, PublicApiError } from '../services/api'
import type { ImportantQuestionItem } from '../types'

const PRIORITIES = ['All', 'Must Revise', 'High', 'Concept Core'] as const

export function ImportantQuestionsPage() {
  const reduceMotion = useReducedMotion()
  const [items, setItems] = useState<ImportantQuestionItem[]>([])
  const [priority, setPriority] = useState<(typeof PRIORITIES)[number]>('All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [subjectFilter, setSubjectFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    apiService
      .getImportantQuestions()
      .then((res) => {
        setItems(res.items)
        setLoading(false)
      })
      .catch((err) => {
        setError(
          err instanceof PublicApiError
            ? err.message
            : 'Important questions service is currently unavailable.',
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      return (
        (priority === 'All' || item.priority === priority) &&
        (courseFilter === 'All' || item.course === courseFilter) &&
        (subjectFilter === 'All' || item.subject === subjectFilter) &&
        (!q ||
          item.question.toLowerCase().includes(q) ||
          item.topic.toLowerCase().includes(q) ||
          item.subject.toLowerCase().includes(q))
      )
    })
  }, [items, priority, courseFilter, subjectFilter, query])

  const hasActiveFilters =
    priority !== 'All' || courseFilter !== 'All' || subjectFilter !== 'All' || query.trim() !== ''

  const clearFilters = () => {
    setPriority('All')
    setCourseFilter('All')
    setSubjectFilter('All')
    setQuery('')
  }

  return (
    <div>
      <PageHero
        compact
        eyebrow="Study Hub · Important Questions"
        title="Important questions"
        subtitle="High-priority prompts kept collapsed by default for active recall. Tap any question to reveal its answer outline."
      />

      <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <StudyHubNav />

        <div className="glass mb-6 space-y-3 rounded-3xl p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="relative sm:col-span-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5B6476]" aria-hidden="true" />
              <label htmlFor="iq-search" className="visually-hidden">Search important questions</label>
              <input
                id="iq-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search unit, topic, or question…"
                className="field-input min-h-[44px] py-2 pl-10"
              />
            </div>

            {courses.length > 1 && (
              <div>
                <label htmlFor="iq-course" className="visually-hidden">Course</label>
                <select id="iq-course" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} className="field-input min-h-[44px] py-2">
                  {courses.map((c) => <option key={c} value={c}>{c === 'All' ? 'All courses' : c}</option>)}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="iq-subject" className="visually-hidden">Subject</label>
              <select id="iq-subject" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="field-input min-h-[44px] py-2">
                {subjects.map((s) => <option key={s} value={s}>{s === 'All' ? 'All subjects' : s}</option>)}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="scroll-x-clean flex items-center gap-1.5">
              {PRIORITIES.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setPriority(label)}
                  className={`chip pressable inline-flex min-h-[40px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    priority === label ? 'bg-[#10121C] text-white' : 'border border-[#10121C]/10 bg-white/80 text-[#334155]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2.5">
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
            </div>
          </div>
        </div>

        {loading ? (
          <div className="result-list space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass h-24 animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : error ? (
          <GlassCard className="py-12 text-center">
            <p className="text-base font-bold text-[#10121C]">Service temporarily unavailable</p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">{error}</p>
            <button type="button" onClick={load} className="pressable mt-5 min-h-[44px] rounded-full bg-[#10121C] px-6 py-2.5 text-xs font-bold text-white">
              Retry
            </button>
          </GlassCard>
        ) : items.length === 0 ? (
          <GlassCard className="py-14 text-center">
            <Flame className="mx-auto h-10 w-10 text-[#FF7849]/75" aria-hidden="true" />
            <p className="mt-3 text-base font-extrabold text-[#10121C]">No published important questions yet</p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">
              Verified revision prompts and answer outlines appear here once published from Content Studio.
            </p>
          </GlassCard>
        ) : filtered.length === 0 ? (
          <GlassCard className="py-12 text-center">
            <p className="font-bold text-[#10121C]">No matching questions</p>
            <p className="mt-1 text-sm text-[#475569]">Try clearing your search or filters.</p>
            <button type="button" onClick={clearFilters} className="pressable mt-4 min-h-[44px] rounded-full bg-[#10121C] px-5 py-2 text-xs font-bold text-white">
              Clear filters
            </button>
          </GlassCard>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => {
              const isOpen = openId === item.id
              return (
                <GlassCard key={item.id} className="overflow-hidden p-0 sm:p-0">
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="pressable flex min-h-[60px] w-full items-start justify-between gap-4 p-5 text-left"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill label={item.priority} tone={item.accent} />
                        <span className="text-xs font-semibold text-[#5B6476]">{item.subject}</span>
                        {item.marksLabel && <span className="text-xs text-[#5B6476]">• {item.marksLabel}</span>}
                      </div>
                      <h2 className="heading-tight mt-2.5 text-base font-bold text-[#10121C] sm:text-lg">
                        {item.question}
                      </h2>
                      <p className="mt-1 text-xs font-medium text-[#5B6476]">Unit / Topic: {item.topic}</p>
                    </div>
                    <span
                      className={`mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#10121C]/10 bg-white text-[#10121C] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    >
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={reduceMotion ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-[#10121C]/8 bg-[#F8FAFC]/80 px-5 py-4 sm:px-6">
                          <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#5B21B6] uppercase">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            Answer Outline
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                            {item.answerOutline || 'No outline provided yet.'}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </GlassCard>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
