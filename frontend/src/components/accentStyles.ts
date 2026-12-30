import type { ResourceAccent } from '../types'

export const ACCENT_MAP: Record<
  ResourceAccent,
  {
    badge: string
    iconBg: string
    solidBg: string
    reelSurface: string
    dot: string
    ring: string
    text: string
  }
> = {
  mint: {
    badge: 'bg-[#16D9A0]/14 text-[#065F46] border-[#16D9A0]/35',
    iconBg: 'bg-[#16D9A0] text-[#052E22]',
    solidBg: 'bg-[#16D9A0]',
    reelSurface: 'from-[#063E31] via-[#0B6D54] to-[#16D9A0]',
    dot: 'bg-[#0FA97D]',
    ring: 'hover:border-[#16D9A0]/60',
    text: 'text-[#057A57]',
  },
  violet: {
    badge: 'bg-[#7C3AED]/12 text-[#5B21B6] border-[#7C3AED]/30',
    iconBg: 'bg-[#7C3AED] text-white',
    solidBg: 'bg-[#7C3AED]',
    reelSurface: 'from-[#1F1147] via-[#4C1D95] to-[#7C3AED]',
    dot: 'bg-[#7C3AED]',
    ring: 'hover:border-[#7C3AED]/55',
    text: 'text-[#6D28D9]',
  },
  orange: {
    badge: 'bg-[#FF7849]/14 text-[#9A3412] border-[#FF7849]/35',
    iconBg: 'bg-[#FF7849] text-[#2A0E03]',
    solidBg: 'bg-[#FF7849]',
    reelSurface: 'from-[#3B1408] via-[#A93B17] to-[#FF7849]',
    dot: 'bg-[#EA580C]',
    ring: 'hover:border-[#FF7849]/60',
    text: 'text-[#C2410C]',
  },
  sky: {
    badge: 'bg-[#38BDF8]/16 text-[#0C4A6E] border-[#38BDF8]/40',
    iconBg: 'bg-[#38BDF8] text-[#082F49]',
    solidBg: 'bg-[#38BDF8]',
    reelSurface: 'from-[#08243A] via-[#0369A1] to-[#38BDF8]',
    dot: 'bg-[#0284C7]',
    ring: 'hover:border-[#38BDF8]/65',
    text: 'text-[#0369A1]',
  },
}
