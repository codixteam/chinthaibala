export type ResourceAccent = 'mint' | 'sky' | 'violet' | 'orange'

export interface CreatorMilestone {
  id: string
  year: string
  title: string
  summary: string
  details: string
  linkUrl?: string | null
  linkLabel?: string
  thumbnailUrl?: string | null
  verificationNote?: string
  accent: ResourceAccent
  published?: boolean
}

export interface TeamMember {
  id: string
  name: string
  role: string
  bio: string
  photoUrl?: string | null
  socialUrl?: string | null
}

export interface AudienceStats {
  instagramFollowers: string
  youtubeSubscribers: string
  youtubeUploads: number
  observedLabel: string
}

export interface CreatorProfile {
  name: string
  handle: string
  roles: string
  instagramUrl: string
  youtubeUrl: string
  whatsappUrl: string | null
  tagline: string
  bioSummary: string
  locationLabel: string
  portraitUrl: string | null
  focusAreas: string[]
  milestones: CreatorMilestone[]
  teamMembers: TeamMember[]
  audienceStats: AudienceStats
}

export interface CourseOption {
  id: number
  title: string
  level: string
}

export interface SubjectOption {
  id: number
  name: string
  code: string
  courseId: number | null
}

export interface CategoryOption {
  id: number
  name: string
  scope: string
}

export interface QuestionDetailItem {
  id: number
  prompt: string
  optionsJson: string[] | null
  correctAnswer: string
  explanation: string
  marks: number
}

export interface QuestionBankItem {
  id: string
  title: string
  subject: string
  subjectId: number | null
  courseId: number | null
  course: string
  categoryId: number | null
  examTag: string
  questionCount: number
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced'
  updatedLabel: string
  summary: string
  accent: ResourceAccent
}

export interface ImportantQuestionItem {
  id: string
  topic: string
  subject: string
  subjectId: number | null
  courseId: number | null
  course: string
  question: string
  answerOutline: string
  priority: 'High' | 'Must Revise' | 'Concept Core'
  marksLabel: string
  accent: ResourceAccent
}

export interface PdfResourceItem {
  id: string
  title: string
  category: string
  categoryId: number | null
  subject: string
  subjectId: number | null
  courseId: number | null
  course: string
  pagesLabel: string
  sizeLabel: string
  updatedLabel: string
  description: string
  previewUrl: string | null
  downloadUrl: string | null
  accent: ResourceAccent
}

export type MediaPlatform = 'instagram' | 'youtube'
export type MediaFormat = 'reel' | 'short' | 'vlog'

export interface ReelItem {
  id: string
  title: string
  category: string
  durationLabel: string
  caption: string
  url: string
  platform: MediaPlatform
  format: MediaFormat
  youtubeId: string | null
  thumbnailUrl: string | null
  accent: ResourceAccent
  publishedDateLabel?: string
}

export interface BusinessPromotionItem {
  id: string
  brandName: string
  category: string
  offerTitle: string
  description: string
  ctaLabel: string
  externalUrl: string | null
  tier: 'Featured' | 'Partner' | 'Sponsored'
  accent: ResourceAccent
}

export interface ContactSubmissionPayload {
  name: string
  email: string
  inquiryType: 'Student Help' | 'Business Promotion' | 'Collaboration' | 'General'
  message: string
}

export interface ContactSubmissionResponse {
  ok: boolean
  referenceId: string
  message: string
}

export interface ApiHealthStatus {
  status: string
  service: string
  environment?: string
  database?: {
    status: string
    driver: string
    detail?: string
  }
}
