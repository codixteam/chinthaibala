import { ArrowDown, ArrowUp } from 'lucide-react'
import { useEffect, useState } from 'react'

export function FluidBackground() {
  const [atBottomHalf, setAtBottomHalf] = useState(false)

  useEffect(() => {
    const syncVisibility = () => {
      document.documentElement.classList.toggle('motion-paused', document.hidden)
    }
    const syncScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      setAtBottomHalf(scrollable > 0 ? window.scrollY > Math.min(360, scrollable * 0.4) : window.scrollY > 280)
    }
    syncVisibility()
    syncScroll()
    document.addEventListener('visibilitychange', syncVisibility)
    window.addEventListener('scroll', syncScroll, { passive: true })
    window.addEventListener('resize', syncScroll, { passive: true })
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility)
      window.removeEventListener('scroll', syncScroll)
      window.removeEventListener('resize', syncScroll)
      document.documentElement.classList.remove('motion-paused')
    }
  }, [])

  const handleScrollAction = () => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth'
    if (atBottomHalf) {
      window.scrollTo({ top: 0, behavior })
    } else {
      window.scrollBy({ top: Math.round(window.innerHeight * 0.82), behavior })
    }
  }

  return (
    <>
      <div aria-hidden="true" className="ambient-canvas aurora-running">
        <div
          className="ambient-orb orb-mint -top-32 -left-24 h-[26rem] w-[26rem] md:h-[38rem] md:w-[38rem]"
          style={{ background: 'radial-gradient(circle, rgba(22,217,160,0.52), rgba(22,217,160,0) 70%)' }}
        />
        <div
          className="ambient-orb orb-violet top-[6%] -right-28 h-[26rem] w-[26rem] md:h-[40rem] md:w-[40rem]"
          style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.44), rgba(124,58,237,0) 70%)' }}
        />
        <div
          className="ambient-orb orb-blue bottom-[-14%] left-[14%] h-[26rem] w-[26rem] md:h-[38rem] md:w-[38rem]"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.46), rgba(56,189,248,0) 70%)' }}
        />
        <div
          className="ambient-orb orb-orange bottom-[10%] right-[2%] h-[20rem] w-[20rem] md:h-[30rem] md:w-[30rem]"
          style={{ background: 'radial-gradient(circle, rgba(255,120,73,0.36), rgba(255,120,73,0) 70%)' }}
        />
      </div>

      <button
        type="button"
        onClick={handleScrollAction}
        className="glass-pill pressable fixed right-4 bottom-4 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full text-[#10121C] shadow-lg ring-1 ring-white/80 hover:bg-white sm:right-6 sm:bottom-6 sm:h-12 sm:w-12"
        aria-label={atBottomHalf ? 'Scroll to top' : 'Scroll down'}
        title={atBottomHalf ? 'Back to top' : 'Scroll down'}
      >
        {atBottomHalf ? (
          <ArrowUp className="h-4.5 w-4.5 text-[#7C3AED]" aria-hidden="true" />
        ) : (
          <ArrowDown className="h-4.5 w-4.5 text-[#057A57]" aria-hidden="true" />
        )}
      </button>
    </>
  )
}
