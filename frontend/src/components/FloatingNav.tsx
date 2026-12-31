import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  FileText,
  Flame,
  Instagram,
  Menu,
  X,
  Youtube,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { BRAND_LOGO_URL, CREATOR_PROFILE, SOCIAL_LINKS } from '../data/siteData'

const STUDY_LINKS = [
  {
    to: '/question-banks',
    label: 'Question Banks',
    desc: 'Structured practice sets',
    icon: BookOpen,
  },
  {
    to: '/important-questions',
    label: 'Important Questions',
    desc: 'High-priority revision prompts',
    icon: Flame,
  },
  {
    to: '/pdf-library',
    label: 'PDF Library',
    desc: 'Notes, guides & booklets',
    icon: FileText,
  },
]

const STUDY_PATHS = new Set(STUDY_LINKS.map((l) => l.to))

const DIRECT_BEFORE = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
]

const DIRECT_AFTER = [
  { to: '/reels', label: 'Reels & Vlogs' },
  { to: '/promotions', label: 'Collaborations' },
  { to: '/contact', label: 'Contact' },
]

export function FloatingNav() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [studyOpen, setStudyOpen] = useState(false)
  const [mobileStudyOpen, setMobileStudyOpen] = useState(true)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const reduceMotion = useReducedMotion()
  const studyContainerRef = useRef<HTMLDivElement>(null)
  const drawerRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const hoverTimerRef = useRef<number | null>(null)
  const studyOpenRef = useRef(false)
  const studyPinnedRef = useRef(false)
  const isStudyActive = STUDY_PATHS.has(location.pathname)

  const setStudy = (next: boolean, pinned = studyPinnedRef.current) => {
    studyOpenRef.current = next
    studyPinnedRef.current = next ? pinned : false
    setStudyOpen(next)
  }

  useEffect(() => {
    setMenuOpen(false)
    setStudy(false, false)
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!studyOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStudy(false, false)
    }
    const onPointerDown = (e: PointerEvent) => {
      if (!studyContainerRef.current?.contains(e.target as Node)) {
        setStudy(false, false)
      }
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [studyOpen])

  useEffect(() => {
    if (!menuOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    drawerRef.current?.querySelector<HTMLButtonElement>('button')?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        return
      }
      if (e.key !== 'Tab') return
      const controls = drawerRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
      if (!controls?.length) return
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    const onResize = () => {
      if (window.innerWidth >= 1024) setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
      toggleRef.current?.focus()
    }
  }, [menuOpen])

  const openHoverPreview = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current)
    if (!studyOpenRef.current) setStudy(true, false)
  }

  const closeHoverPreview = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (studyPinnedRef.current) return
    hoverTimerRef.current = window.setTimeout(() => {
      if (!studyPinnedRef.current) setStudy(false, false)
    }, 150)
  }

  const handleStudyClick = () => {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current)
    if (studyOpenRef.current && !studyPinnedRef.current) {
      setStudy(true, true)
      return
    }
    const next = !studyOpenRef.current
    setStudy(next, next)
  }

  return (
    <>
      <header className="site-header safe-top fixed inset-x-0 top-0 z-40 px-3 sm:px-6">
        <div
          className={`mx-auto flex max-w-6xl items-center justify-between gap-2.5 rounded-full px-2.5 py-1.5 transition-[background-color,box-shadow,border-color] duration-250 sm:gap-3 sm:px-3.5 sm:py-2 ${
            scrolled ? 'nav-glass-scrolled' : 'nav-glass-idle'
          }`}
        >
          {/* Official brand logo */}
          <Link
            to="/"
            className="pressable inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-full py-0.5 pr-2 pl-0.5"
          >
            <img
              src={BRAND_LOGO_URL}
              alt="Chinthai Bala logo"
              width={36}
              height={36}
              className="h-9 w-9 rounded-full object-cover shadow-sm ring-2 ring-white/95"
            />
            <span className="leading-tight">
              <span className="block text-[13px] font-bold tracking-tight text-[#10121C] sm:text-sm">
                {CREATOR_PROFILE.name}
              </span>
              <span className="block text-[10px] font-medium text-[#5B6476] sm:text-[11px]">
                {CREATOR_PROFILE.handle}
              </span>
            </span>
          </Link>

          {/* Desktop floating nav */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 lg:flex">
            {DIRECT_BEFORE.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative rounded-full px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                    isActive ? 'text-[#10121C]' : 'text-[#475569] hover:text-[#10121C]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: 'spring', bounce: 0.12, duration: 0.3 }}
                        className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm ring-1 ring-[#10121C]/8"
                      />
                    )}
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}

            <div
              ref={studyContainerRef}
              className="relative"
              onPointerEnter={openHoverPreview}
              onPointerLeave={closeHoverPreview}
              onBlur={(e) => {
                if (!studyContainerRef.current?.contains(e.relatedTarget as Node | null)) {
                  setStudy(false, false)
                }
              }}
            >
              <button
                type="button"
                aria-expanded={studyOpen}
                aria-controls="study-hub-menu"
                onClick={handleStudyClick}
                className={`relative inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  isStudyActive ? 'text-[#10121C]' : 'text-[#475569] hover:text-[#10121C]'
                }`}
              >
                {isStudyActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', bounce: 0.12, duration: 0.3 }}
                    className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm ring-1 ring-[#10121C]/8"
                  />
                )}
                <span>Study Hub</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${studyOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {studyOpen && (
                <div
                  id="study-hub-menu"
                  data-open="true"
                  className="nav-popover absolute top-full left-1/2 z-50 w-72 -translate-x-1/2 pt-2.5"
                >
                  <ul className="glass-strong rounded-3xl p-2 shadow-xl">
                    {STUDY_LINKS.map((sub) => {
                      const Icon = sub.icon
                      return (
                        <li key={sub.to}>
                          <NavLink
                            to={sub.to}
                            onClick={() => setStudy(false, false)}
                            className={({ isActive }) =>
                              `pressable flex min-h-[48px] items-center gap-3 rounded-2xl px-3.5 py-2.5 transition-colors ${
                                isActive
                                  ? 'bg-[#10121C] text-white'
                                  : 'text-[#10121C] hover:bg-slate-900/5'
                              }`
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                    isActive ? 'bg-[#16D9A0] text-[#052E22]' : 'bg-[#7C3AED]/10 text-[#6D28D9]'
                                  }`}
                                >
                                  <Icon className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <span className="min-w-0">
                                  <span className="block text-[13px] font-bold">{sub.label}</span>
                                  <span
                                    className={`block text-[11px] ${
                                      isActive ? 'text-slate-300' : 'text-[#5B6476]'
                                    }`}
                                  >
                                    {sub.desc}
                                  </span>
                                </span>
                              </>
                            )}
                          </NavLink>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </div>

            {DIRECT_AFTER.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative rounded-full px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                    isActive ? 'text-[#10121C]' : 'text-[#475569] hover:text-[#10121C]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: 'spring', bounce: 0.12, duration: 0.3 }}
                        className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm ring-1 ring-[#10121C]/8"
                      />
                    )}
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Social links & mobile toggle */}
          <div className="flex items-center gap-1.5">
            <a
              href={SOCIAL_LINKS.youtubeFeatured}
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube channel video"
              className="pressable hidden h-10 w-10 items-center justify-center rounded-full border border-[#10121C]/10 bg-white/80 text-[#10121C] hover:bg-white sm:inline-flex"
            >
              <Youtube className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
            </a>
            <a
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noreferrer"
              className="pressable hidden min-h-[40px] items-center gap-1.5 rounded-full bg-[#10121C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#231942] sm:inline-flex"
            >
              <Instagram className="h-3.5 w-3.5 text-[#16D9A0]" aria-hidden="true" />
              <span>Follow</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
            </a>

            <button
              ref={toggleRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="pressable inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#10121C]/10 bg-white/85 text-[#10121C] lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile full-height glass sheet drawer */}
      <AnimatePresence>
        {menuOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed inset-0 z-50 lg:hidden"
            id="mobile-nav-drawer"
          >
            <motion.button
              type="button"
              aria-label="Close navigation menu backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMenuOpen(false)}
              className="absolute inset-0 bg-[#10121C]/35 backdrop-blur-xs"
            />

            <motion.nav
              ref={drawerRef}
              aria-label="Mobile navigation links"
              initial={{ transform: reduceMotion ? 'none' : 'translateX(100%)', opacity: reduceMotion ? 0 : 1 }}
              animate={{ transform: 'translateX(0)', opacity: 1 }}
              exit={{ transform: reduceMotion ? 'none' : 'translateX(100%)', opacity: reduceMotion ? 0 : 1 }}
              transition={{ duration: 0.26, ease: [0.32, 0.72, 0, 1] }}
              className="glass-strong safe-top safe-bottom absolute inset-y-0 right-0 flex h-[100dvh] w-[min(90vw,23rem)] flex-col justify-between overflow-y-auto overscroll-contain p-5"
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-900/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={BRAND_LOGO_URL}
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 rounded-full object-cover shadow-sm ring-2 ring-white/95"
                    />
                    <div>
                      <p className="text-sm font-bold text-[#10121C]">{CREATOR_PROFILE.name}</p>
                      <p className="text-xs text-[#5B6476]">{CREATOR_PROFILE.handle}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="pressable inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-900/10 bg-white text-[#10121C]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <ul className="mt-4 space-y-1">
                  {DIRECT_BEFORE.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        onClick={() => setMenuOpen(false)}
                        className={({ isActive }) =>
                          `pressable flex min-h-[48px] items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-semibold ${
                            isActive ? 'bg-[#10121C] text-white' : 'text-[#10121C] hover:bg-white/75'
                          }`
                        }
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="h-4 w-4 opacity-50" aria-hidden="true" />
                      </NavLink>
                    </li>
                  ))}

                  <li>
                    <button
                      type="button"
                      aria-expanded={mobileStudyOpen}
                      aria-controls="mobile-study-list"
                      onClick={() => setMobileStudyOpen((prev) => !prev)}
                      className={`pressable flex min-h-[48px] w-full items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-semibold ${
                        isStudyActive ? 'bg-[#7C3AED]/10 text-[#5B21B6]' : 'text-[#10121C] hover:bg-white/75'
                      }`}
                    >
                      <span>Study Hub</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${mobileStudyOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {mobileStudyOpen && (
                        <motion.ul id="mobile-study-list" className="space-y-1 overflow-hidden pl-3"
                          initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}>
                          {STUDY_LINKS.map((sub) => {
                            const Icon = sub.icon
                            return (
                              <li key={sub.to}>
                                <NavLink
                                  to={sub.to}
                                  onClick={() => setMenuOpen(false)}
                                  className={({ isActive }) =>
                                    `pressable flex min-h-[46px] items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold ${
                                      isActive ? 'bg-[#10121C] text-white' : 'text-[#334155] hover:bg-white/70'
                                    }`
                                  }
                                >
                                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                  <span>{sub.label}</span>
                                </NavLink>
                              </li>
                            )
                          })}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </li>

                  {DIRECT_AFTER.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        onClick={() => setMenuOpen(false)}
                        className={({ isActive }) =>
                          `pressable flex min-h-[48px] items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-semibold ${
                            isActive ? 'bg-[#10121C] text-white' : 'text-[#10121C] hover:bg-white/75'
                          }`
                        }
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="h-4 w-4 opacity-50" aria-hidden="true" />
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 space-y-2 border-t border-slate-900/10 pt-4">
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={SOCIAL_LINKS.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="pressable flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl bg-[#10121C] px-3 py-2.5 text-xs font-semibold text-white"
                  >
                    <Instagram className="h-4 w-4 text-[#16D9A0]" aria-hidden="true" />
                    <span>Instagram</span>
                  </a>
                  <a
                    href={SOCIAL_LINKS.youtubeFeatured}
                    target="_blank"
                    rel="noreferrer"
                    className="pressable flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-[#10121C]/12 bg-white px-3 py-2.5 text-xs font-semibold text-[#10121C]"
                  >
                    <Youtube className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                    <span>YouTube</span>
                  </a>
                </div>
                <p className="text-center text-[11px] font-medium text-[#5B6476]">
                  {CREATOR_PROFILE.roles}
                </p>
              </div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
