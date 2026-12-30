import { BookOpen, FileText, Flame } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const TABS = [
  { to: '/question-banks', label: 'Question Banks', icon: BookOpen },
  { to: '/important-questions', label: 'Important Questions', icon: Flame },
  { to: '/pdf-library', label: 'PDF Library', icon: FileText },
]

export function StudyHubNav() {
  return (
    <nav aria-label="Study Hub sections" className="scroll-x-clean mb-6 flex items-center gap-2 pb-1">
      {TABS.map((tab) => {
        const Icon = tab.icon
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `pressable inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-[11.5px] font-bold transition-colors sm:gap-2 sm:px-5 sm:text-[13px] ${
                isActive
                  ? 'bg-[#10121C] text-white shadow-sm'
                  : 'glass-subtle text-[#334155] hover:bg-white hover:text-[#10121C]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{tab.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
