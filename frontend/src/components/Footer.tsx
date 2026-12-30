import { ArrowUpRight, Instagram, Shield, Youtube } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BRAND_LOGO_URL, CREATOR_PROFILE, SOCIAL_LINKS } from '../data/siteData'

const FOOTER_GROUPS = [
  {
    title: 'Study Hub',
    links: [
      { to: '/question-banks', label: 'Question Banks' },
      { to: '/important-questions', label: 'Important Questions' },
      { to: '/pdf-library', label: 'PDF Library' },
    ],
  },
  {
    title: 'Creator',
    links: [
      { to: '/about', label: 'About' },
      { to: '/reels', label: 'Reels & Vlogs' },
      { to: '/promotions', label: 'Collaborations' },
    ],
  },
  {
    title: 'Connect',
    links: [
      { to: '/contact', label: 'Contact' },
      { to: '/admin/login', label: 'Admin' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="site-footer safe-bottom border-t border-[#10121C]/8 bg-white/55 pb-14 backdrop-blur-md sm:pb-6">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-9 md:flex-row md:items-start md:justify-between md:gap-10">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <img
                src={BRAND_LOGO_URL}
                alt="Chinthai Bala logo"
                width={40}
                height={40}
                loading="lazy"
                className="h-10 w-10 rounded-full object-cover shadow-sm ring-2 ring-white"
              />
              <div>
                <p className="text-sm font-extrabold tracking-tight text-[#10121C] sm:text-base">
                  {CREATOR_PROFILE.name}
                </p>
                <p className="text-[11px] font-medium text-[#5B6476] sm:text-xs">{CREATOR_PROFILE.roles}</p>
              </div>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-[#475569] sm:mt-4 sm:text-sm">
              Official personal hub for nursing study materials, reels, vlogs, and business collaborations.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-5">
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noreferrer"
                className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#10121C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#231942]"
              >
                <Instagram className="h-3.5 w-3.5 text-[#16D9A0]" aria-hidden="true" />
                <span>{SOCIAL_LINKS.instagramHandle}</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
              </a>
              <a
                href={SOCIAL_LINKS.youtubeFeatured}
                target="_blank"
                rel="noreferrer"
                className="glass-pill pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#10121C]"
              >
                <Youtube className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                <span>YouTube</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 sm:gap-8">
            {FOOTER_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="text-[10px] font-bold tracking-[0.1em] text-[#5B6476] uppercase sm:text-[11px]">
                  {group.title}
                </p>
                <ul className="mt-2.5 space-y-1 text-[13px] sm:mt-3 sm:space-y-1.5 sm:text-sm">
                  {group.links.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 transition-colors hover:text-[#10121C] ${
                          link.to === '/admin/login'
                            ? 'text-xs font-medium text-[#64748B]'
                            : 'font-medium text-[#334155]'
                        }`}
                      >
                        {link.to === '/admin/login' && (
                          <Shield className="h-3 w-3 text-[#7C3AED]/80" aria-hidden="true" />
                        )}
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-1.5 border-t border-[#10121C]/8 pt-5 text-[11px] text-[#5B6476] sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:pt-6 sm:text-xs">
          <p>© {new Date().getFullYear()} Chinthai Bala. All rights reserved.</p>
          <p className="font-medium">
            Designed &amp; Developed by <span className="font-bold text-[#10121C]">Team Codix</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
