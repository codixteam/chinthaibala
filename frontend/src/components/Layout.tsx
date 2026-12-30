import { motion, useReducedMotion } from 'motion/react'
import { type ReactNode, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { FloatingNav } from './FloatingNav'
import { FluidBackground } from './FluidBackground'
import { Footer } from './Footer'

const PAGE_META: Record<string, { title: string; description: string; noIndex?: boolean }> = {
  '/': {
    title: 'Chinthai Bala — Student Nurse, Actor & Content Creator',
    description:
      'One Identity. Many Talents. One Team. Official personal hub of Chinthai Bala featuring Study Hub resources, reels, vlogs, and business collaborations.',
  },
  '/about': {
    title: 'Our Journey — Chinthai Bala',
    description:
      'Explore the timeline, creative journey, verified community milestones, and the team behind Chinthai Bala.',
  },
  '/question-banks': {
    title: 'Question Banks — Chinthai Bala Study Hub',
    description:
      'Browse published nursing and exam practice question banks organized by course, subject, and difficulty.',
  },
  '/important-questions': {
    title: 'Important Questions — Chinthai Bala Study Hub',
    description:
      'High-priority exam revision prompts with expandable answer outlines organized by subject and priority.',
  },
  '/pdf-library': {
    title: 'PDF Library — Chinthai Bala Study Hub',
    description:
      'Preview and download published study notes, revision guides, and printable PDF booklets from Chinthai Bala.',
  },
  '/reels': {
    title: 'Reels & Vlogs — Chinthai Bala',
    description:
      'Watch verified YouTube vlogs, YouTube Shorts, and Instagram reels featuring lifestyle, education, acting, and local spotlights.',
  },
  '/promotions': {
    title: 'Collaborations & Promotions — Chinthai Bala',
    description:
      'Partner with Chinthai Bala for promotional reels, local business features, brand collaborations, product showcases, and media projects.',
  },
  '/contact': {
    title: 'Contact — Chinthai Bala',
    description:
      'Connect with Chinthai Bala and team for student help, business promotions, collaborations, and general enquiries.',
  },
  '/admin/login': {
    title: 'Admin Sign In — Chinthai Bala',
    description: 'Protected Content Studio sign-in for authorized administrators.',
    noIndex: true,
  },
  '/admin': {
    title: 'Content Studio — Chinthai Bala',
    description: 'Protected Content Studio dashboard.',
    noIndex: true,
  },
}

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let tag = document.querySelector<HTMLMetaElement>(selector)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const reduceMotion = useReducedMotion()
  const isAdmin = pathname.startsWith('/admin')

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    const meta = PAGE_META[pathname] ?? PAGE_META['/']
    document.title = meta.title
    setMeta('meta[name="description"]', 'name', 'description', meta.description)
    setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title)
    setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description)
    setMeta('meta[name="robots"]', 'name', 'robots', meta.noIndex ? 'noindex, nofollow' : 'index, follow')
  }, [pathname])

  return (
    <div className="relative flex min-h-[100svh] flex-col">
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-full bg-[#10121C] px-4 py-2 text-sm font-semibold text-white"
      >
        Skip to content
      </a>

      <FluidBackground />
      {!isAdmin && <FloatingNav />}

      <main id="main-content" className="flex-1">
        <motion.div
          className={isAdmin ? undefined : 'public-page'}
          data-route={isAdmin ? undefined : pathname}
          key={pathname}
          initial={reduceMotion ? false : { opacity: 0.94, transform: 'translateY(8px)' }}
          animate={{ opacity: 1, transform: 'translateY(0)' }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        >
          {children}
        </motion.div>
      </main>

      {!isAdmin && <Footer />}
    </div>
  )
}
