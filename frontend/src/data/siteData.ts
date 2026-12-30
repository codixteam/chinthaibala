import type { AudienceStats, CreatorMilestone, CreatorProfile, ReelItem } from '../types'

export const BRAND_LOGO_URL = '/images/chinthai-logo-sm.webp'
export const BRAND_LOGO_FULL_URL = '/images/chinthai-logo.webp'
export const BRAND_PORTRAIT_URL = '/images/chinthai-portrait.webp'

export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/chinthaibala/',
  instagramHandle: '@chinthaibala',
  youtubeFeatured: 'https://www.youtube.com/watch?v=UyRkDLD49ls',
  whatsapp: null as string | null,
}

export const VERIFIED_STATS: AudienceStats = {
  instagramFollowers: '21.4K',
  youtubeSubscribers: '6.42K',
  youtubeUploads: 286,
  observedLabel: '28 December 2026',
}

export function extractInstagramReelCode(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (!parsed.hostname.replace(/^www\./, '').endsWith('instagram.com')) return null
    const match = parsed.pathname.match(/\/reel\/([A-Za-z0-9_-]+)/)
    return match ? match[1] : null
  } catch {
    return null
  }
}

export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url)
    const host = parsed.hostname.replace(/^www\./, '')
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0]
      return id && id.length >= 6 ? id : null
    }
    if (host.endsWith('youtube.com')) {
      const v = parsed.searchParams.get('v')
      if (v && v.length >= 6) return v
      const parts = parsed.pathname.split('/').filter(Boolean)
      if ((parts[0] === 'shorts' || parts[0] === 'embed') && parts[1]) {
        return parts[1]
      }
    }
  } catch {
    return null
  }
  return null
}

/**
 * Verified client milestones. Unverified dates or Instagram first-reel claims
 * are explicitly flagged as pending confirmation rather than fabricated.
 */
export const OUR_JOURNEY_MILESTONES: CreatorMilestone[] = [
  {
    id: 'm-2023-begin',
    year: '2023',
    title: 'Beginning as a Nursing Student',
    summary: 'Started the journey balancing nursing studies, clinical foundations, and campus life.',
    details:
      'Building clear revision habits as a student inspired the idea of sharing approachable study notes and honest student experiences with peers.',
    accent: 'mint',
    published: true,
  },
  {
    id: 'm-2023-youtube',
    year: '2023',
    title: 'Early YouTube Journey',
    summary: 'Melliname Cover Song || Chinthai bala — shared as an early long-form YouTube upload.',
    details:
      'Stepping in front of the camera for music and creative expression laid the groundwork for regular storytelling on YouTube.',
    linkUrl: 'https://www.youtube.com/watch?v=raTVrQZpQrc',
    linkLabel: 'Watch on YouTube',
    thumbnailUrl: 'https://i.ytimg.com/vi/raTVrQZpQrc/hqdefault.jpg',
    accent: 'violet',
    published: true,
  },
  {
    id: 'm-early-short',
    year: 'Pending date',
    title: 'Early Short-Form Content',
    summary: 'YouTube Short: Started Again From a Scratch.',
    details:
      'Short-form vertical videos brought a faster, more personal format for updates and creative storytelling.',
    linkUrl: 'https://www.youtube.com/shorts/0nybzjuRxOA',
    linkLabel: 'Watch Short',
    thumbnailUrl: 'https://i.ytimg.com/vi/0nybzjuRxOA/hqdefault.jpg',
    verificationNote: 'Upload date pending client confirmation before placing chronologically.',
    accent: 'sky',
    published: true,
  },
  {
    id: 'm-instagram',
    year: 'Instagram',
    title: 'First Instagram Video & Community',
    summary: 'Launched short-form storytelling on @chinthaibala with the first Instagram reel.',
    details:
      'Instagram grew into the central touchpoint for educational reels, acting clips, lifestyle updates, and local brand collaborations.',
    linkUrl: 'https://www.instagram.com/chinthaibala/reel/DEu3um0SOey/',
    linkLabel: 'Watch First Video on Instagram',
    verificationNote: 'Exact upload date awaiting confirmation before final chronological placement.',
    accent: 'orange',
    published: true,
  },
  {
    id: 'm-2024-vlogging',
    year: '2024',
    title: 'College Life & Vlogging',
    summary: 'Goa college tour, stage performances, and college events.',
    details:
      'Capturing travel memories, stage moments, and campus energy brought friends, teamwork, and audience connection closer together.',
    linkUrl: 'https://www.youtube.com/watch?v=0b4hbCvQU44',
    linkLabel: 'Watch on YouTube',
    thumbnailUrl: 'https://i.ytimg.com/vi/0b4hbCvQU44/hqdefault.jpg',
    accent: 'mint',
    published: true,
  },
  {
    id: 'm-2025-learning',
    year: '2025',
    title: 'Educational Content & Conferences',
    summary: 'Nursing examination experiences, educational content, and student conferences.',
    details:
      'Sharing exam takeaways and conference moments shaped the Study Hub vision for fellow nursing students.',
    linkUrl: 'https://www.youtube.com/watch?v=ZeUqiaI2bEo',
    linkLabel: 'Watch on YouTube',
    thumbnailUrl: 'https://i.ytimg.com/vi/ZeUqiaI2bEo/hqdefault.jpg',
    accent: 'sky',
    published: true,
  },
  {
    id: 'm-2026-beyond',
    year: '2026',
    title: 'Acting, Promotions & Short Films',
    summary: 'Lifestyle content, local business promotions, and short-film projects.',
    details:
      'Expanding beyond campus vlogs into short-film storytelling, regional business features, and collaborative media work.',
    linkUrl: 'https://www.youtube.com/watch?v=UyRkDLD49ls',
    linkLabel: 'Watch on YouTube',
    thumbnailUrl: 'https://i.ytimg.com/vi/UyRkDLD49ls/hqdefault.jpg',
    accent: 'violet',
    published: true,
  },
  {
    id: 'm-team',
    year: 'Today',
    title: 'Growing Together as a Team',
    summary: 'Educational resources, creative productions, and business collaborations built together.',
    details:
      'Behind every reel, vlog, and study resource is a collaborative mindset focused on quality, honesty, and community growth.',
    accent: 'orange',
    published: true,
  },
]

/**
 * Verified YouTube uploads supplied by the client.
 * Displayed alongside any live published reels/vlogs managed in Content Studio.
 */
export const VERIFIED_MEDIA_ITEMS: ReelItem[] = [
  {
    id: 'yt-UyRkDLD49ls',
    title: 'Lifestyle, Promotions & Short-Film Projects',
    category: 'Lifestyle',
    durationLabel: 'YouTube Vlog',
    caption: 'A look at lifestyle content, local business promotions, and short-film storytelling.',
    url: 'https://www.youtube.com/watch?v=UyRkDLD49ls',
    platform: 'youtube',
    format: 'vlog',
    youtubeId: 'UyRkDLD49ls',
    thumbnailUrl: 'https://i.ytimg.com/vi/UyRkDLD49ls/hqdefault.jpg',
    accent: 'violet',
    publishedDateLabel: '2026',
  },
  {
    id: 'ig-DWmZxSIktcq',
    title: 'Education Reel',
    category: 'Education',
    durationLabel: 'Instagram Reel',
    caption: 'Client-shared educational reel on @chinthaibala.',
    url: 'https://www.instagram.com/chinthaibala/reel/DWmZxSIktcq/',
    platform: 'instagram',
    format: 'reel',
    youtubeId: null,
    thumbnailUrl: null,
    accent: 'mint',
  },
  {
    id: 'ig-DEu3um0SOey',
    title: 'First Instagram Video',
    category: 'Lifestyle',
    durationLabel: 'Instagram Reel',
    caption: 'The first Instagram video shared on @chinthaibala.',
    url: 'https://www.instagram.com/chinthaibala/reel/DEu3um0SOey/',
    platform: 'instagram',
    format: 'reel',
    youtubeId: null,
    thumbnailUrl: null,
    accent: 'orange',
  },
  {
    id: 'yt-ZeUqiaI2bEo',
    title: 'Nursing Exam Experiences & Student Conferences',
    category: 'Education',
    durationLabel: 'YouTube Vlog',
    caption: 'Practical reflections on nursing examinations, study experiences, and student conferences.',
    url: 'https://www.youtube.com/watch?v=ZeUqiaI2bEo',
    platform: 'youtube',
    format: 'vlog',
    youtubeId: 'ZeUqiaI2bEo',
    thumbnailUrl: 'https://i.ytimg.com/vi/ZeUqiaI2bEo/hqdefault.jpg',
    accent: 'mint',
    publishedDateLabel: '2025',
  },
  {
    id: 'yt-0b4hbCvQU44',
    title: 'Goa College Tour, Stage & Events',
    category: 'Entertainment',
    durationLabel: 'YouTube Vlog',
    caption: 'Campus tour memories, stage performances, and college event highlights.',
    url: 'https://www.youtube.com/watch?v=0b4hbCvQU44',
    platform: 'youtube',
    format: 'vlog',
    youtubeId: '0b4hbCvQU44',
    thumbnailUrl: 'https://i.ytimg.com/vi/0b4hbCvQU44/hqdefault.jpg',
    accent: 'sky',
    publishedDateLabel: '2024',
  },
  {
    id: 'yt-0nybzjuRxOA',
    title: 'Started Again From a Scratch',
    category: 'Lifestyle',
    durationLabel: 'YouTube Short',
    caption: 'Vertical short-form upload shared on the official YouTube channel.',
    url: 'https://www.youtube.com/shorts/0nybzjuRxOA',
    platform: 'youtube',
    format: 'short',
    youtubeId: '0nybzjuRxOA',
    thumbnailUrl: 'https://i.ytimg.com/vi/0nybzjuRxOA/hqdefault.jpg',
    accent: 'orange',
  },
  {
    id: 'yt-raTVrQZpQrc',
    title: 'Melliname Cover Song || Chinthai bala',
    category: 'Entertainment',
    durationLabel: 'YouTube Video',
    caption: 'Long-form music cover performance shared on YouTube.',
    url: 'https://www.youtube.com/watch?v=raTVrQZpQrc',
    platform: 'youtube',
    format: 'vlog',
    youtubeId: 'raTVrQZpQrc',
    thumbnailUrl: 'https://i.ytimg.com/vi/raTVrQZpQrc/hqdefault.jpg',
    accent: 'violet',
    publishedDateLabel: '2023',
  },
]

export const CREATOR_PROFILE: CreatorProfile = {
  name: 'Chinthai Bala',
  handle: SOCIAL_LINKS.instagramHandle,
  roles: 'Student Nurse • Actor • Content Creator',
  instagramUrl: SOCIAL_LINKS.instagram,
  youtubeUrl: SOCIAL_LINKS.youtubeFeatured,
  whatsappUrl: SOCIAL_LINKS.whatsapp,
  tagline: 'One Identity. Many Talents. One Team.',
  bioSummary:
    'From nursing education to creative storytelling, we bring learning, entertainment and meaningful collaborations together.',
  locationLabel: '',
  portraitUrl: BRAND_PORTRAIT_URL,
  focusAreas: [
    'Nursing & Study Resources',
    'Acting & Storytelling',
    'Reels & Vlogs',
    'Local Business Promotions',
    'Brand Collaborations',
  ],
  milestones: OUR_JOURNEY_MILESTONES,
  teamMembers: [],
  audienceStats: VERIFIED_STATS,
}

export const COLLAB_SERVICES = [
  {
    id: 'promotional-reels',
    title: 'Promotional Reels',
    desc: 'High-retention vertical videos crafted for Instagram Reels and YouTube Shorts with authentic on-camera delivery.',
    span: 'lg:col-span-7',
    accent: 'violet' as const,
  },
  {
    id: 'local-business',
    title: 'Local Business Promotions',
    desc: 'Spotlights for shops, cafes, clinics, and regional services built to reach real local audiences.',
    span: 'lg:col-span-5',
    accent: 'mint' as const,
  },
  {
    id: 'brand-collabs',
    title: 'Brand Collaborations',
    desc: 'Clear, transparent creator partnerships aligning product storytelling with audience trust.',
    span: 'lg:col-span-4',
    accent: 'sky' as const,
  },
  {
    id: 'product-showcases',
    title: 'Product Showcases',
    desc: 'Clean visual walkthroughs, launches, and feature highlights designed for mobile viewing.',
    span: 'lg:col-span-4',
    accent: 'orange' as const,
  },
  {
    id: 'acting-media',
    title: 'Acting and Media Projects',
    desc: 'Short-film appearances, narrative campaigns, event coverage, and collaborative creative shoots.',
    span: 'lg:col-span-4',
    accent: 'violet' as const,
  },
]

export const COLLAB_WORKFLOW = [
  { step: 'Enquiry', detail: 'Share your brand, campaign goal, and preferred timeline.' },
  { step: 'Discussion', detail: 'Align on concept, deliverables, filming schedule, and approval.' },
  { step: 'Content Creation', detail: 'Filming, editing, and collaborative review with our team.' },
  { step: 'Publication', detail: 'Live release on agreed channels with direct links shared.' },
]
