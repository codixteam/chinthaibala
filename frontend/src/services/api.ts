import {
  CREATOR_PROFILE,
  extractYouTubeId,
  VERIFIED_MEDIA_ITEMS,
} from '../data/siteData'
import type {
  ApiHealthStatus,
  BusinessPromotionItem,
  CategoryOption,
  ContactSubmissionPayload,
  ContactSubmissionResponse,
  CourseOption,
  CreatorProfile,
  ImportantQuestionItem,
  PdfResourceItem,
  QuestionBankItem,
  QuestionDetailItem,
  ReelItem,
  SubjectOption,
} from '../types'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://127.0.0.1:8000/api'
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '')
const REQUEST_TIMEOUT_MS = 6500

const ACCENTS = new Set(['mint', 'sky', 'violet', 'orange'])
const safeAccent = (v?: string): 'mint' | 'sky' | 'violet' | 'orange' =>
  v && ACCENTS.has(v) ? (v as 'mint' | 'sky' | 'violet' | 'orange') : 'sky'

export class PublicApiError extends Error {
  status: number
  isUnavailable: boolean

  constructor(message: string, status = 0, isUnavailable = false) {
    super(message)
    this.name = 'PublicApiError'
    this.status = status
    this.isUnavailable = isUnavailable
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      signal: controller.signal,
      ...init,
    })
    if (!response.ok) {
      let detail = `Service responded with status ${response.status}.`
      try {
        const parsed = (await response.json()) as { error?: { message?: string }; detail?: string }
        detail = parsed.error?.message || parsed.detail || detail
      } catch {
        // Keep status message
      }
      throw new PublicApiError(detail, response.status, response.status >= 500)
    }
    return (await response.json()) as T
  } catch (err) {
    if (err instanceof PublicApiError) throw err
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new PublicApiError('The server took too long to respond. Please try again.', 0, true)
    }
    throw new PublicApiError('The content service is temporarily unavailable.', 0, true)
  } finally {
    window.clearTimeout(timeout)
  }
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return 'PDF'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatDateLabel(raw?: unknown): string {
  if (!raw || typeof raw !== 'string') return 'Published'
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return 'Published'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export interface StudyTaxonomy {
  courses: CourseOption[]
  subjects: SubjectOption[]
  categories: CategoryOption[]
}

export const apiService = {
  baseUrl: API_BASE_URL,

  async getHealth(): Promise<ApiHealthStatus> {
    return requestJson<ApiHealthStatus>('/health')
  },

  async getProfile(): Promise<CreatorProfile> {
    try {
      const live = await requestJson<Record<string, unknown>>('/public/profile')
      const rawStats = (live.audience_stats ?? {}) as Record<string, unknown>
      const rawTeam = Array.isArray(live.team_members) ? live.team_members : []
      const rawMilestones = Array.isArray(live.milestones)
        ? (live.milestones as CreatorProfile['milestones']).filter((m) => m.published !== false)
        : []
      return {
        ...CREATOR_PROFILE,
        name: String(live.name || CREATOR_PROFILE.name),
        handle: String(live.handle || CREATOR_PROFILE.handle),
        roles: String(live.roles || CREATOR_PROFILE.roles),
        instagramUrl: String(live.instagram_url || CREATOR_PROFILE.instagramUrl),
        youtubeUrl: String(live.youtube_url || CREATOR_PROFILE.youtubeUrl),
        whatsappUrl: live.whatsapp_url ? String(live.whatsapp_url).trim() || null : null,
        tagline: String(live.tagline || CREATOR_PROFILE.tagline),
        bioSummary: String(live.bio_summary || CREATOR_PROFILE.bioSummary),
        locationLabel: String(live.location_label || ''),
        portraitUrl: live.portrait_url ? String(live.portrait_url) : CREATOR_PROFILE.portraitUrl,
        milestones: Array.isArray(live.milestones) ? rawMilestones : CREATOR_PROFILE.milestones,
        teamMembers: rawTeam as CreatorProfile['teamMembers'],
        audienceStats: {
          instagramFollowers: String(
            rawStats.instagram_followers ?? live.instagram_followers ?? CREATOR_PROFILE.audienceStats.instagramFollowers,
          ),
          youtubeSubscribers: String(
            rawStats.youtube_subscribers ?? live.youtube_subscribers ?? CREATOR_PROFILE.audienceStats.youtubeSubscribers,
          ),
          youtubeUploads: Number(
            rawStats.youtube_uploads ?? live.youtube_uploads ?? CREATOR_PROFILE.audienceStats.youtubeUploads,
          ),
          observedLabel: String(
            rawStats.observed_label ?? live.stats_observed_label ?? CREATOR_PROFILE.audienceStats.observedLabel,
          ),
        },
      }
    } catch {
      // Verified static creator identity & stats remain available if API is offline.
      return CREATOR_PROFILE
    }
  },

  async getStudyTaxonomy(): Promise<StudyTaxonomy> {
    const [courses, subjects, categories] = await Promise.all([
      requestJson<Array<Record<string, unknown>>>('/public/courses'),
      requestJson<Array<Record<string, unknown>>>('/public/subjects'),
      requestJson<Array<Record<string, unknown>>>('/public/categories'),
    ])
    return {
      courses: courses.map((c) => ({
        id: Number(c.id),
        title: String(c.title),
        level: String(c.level ?? ''),
      })),
      subjects: subjects.map((s) => ({
        id: Number(s.id),
        name: String(s.name),
        code: String(s.code ?? ''),
        courseId: s.course_id ? Number(s.course_id) : null,
      })),
      categories: categories.map((cat) => ({
        id: Number(cat.id),
        name: String(cat.name),
        scope: String(cat.scope ?? 'general'),
      })),
    }
  },

  async getQuestionBanks(): Promise<{ items: QuestionBankItem[]; taxonomy: StudyTaxonomy }> {
    const [data, taxonomy] = await Promise.all([
      requestJson<{ items: Array<Record<string, unknown>> }>('/public/question-banks?page_size=100'),
      this.getStudyTaxonomy().catch(() => ({ courses: [], subjects: [], categories: [] })),
    ])
    const subjectMap = new Map(taxonomy.subjects.map((s) => [s.id, s]))
    const courseMap = new Map(taxonomy.courses.map((c) => [c.id, c.title]))
    return {
      taxonomy,
      items: data.items.map((item) => {
        const subjectId = item.subject_id ? Number(item.subject_id) : null
        const subjectObj = subjectId ? subjectMap.get(subjectId) : undefined
        const courseId = subjectObj?.courseId ?? null
        return {
          id: String(item.id),
          title: String(item.title),
          subject: String(item.subject_name ?? subjectObj?.name ?? 'General'),
          subjectId,
          courseId,
          course: courseId ? (courseMap.get(courseId) ?? 'General') : 'All Courses',
          categoryId: item.category_id ? Number(item.category_id) : null,
          examTag: String(item.exam_tag ?? 'General'),
          questionCount: Number(item.question_count ?? 0),
          difficulty: (item.difficulty as QuestionBankItem['difficulty']) ?? 'Foundation',
          updatedLabel: formatDateLabel(item.updated_at ?? item.created_at),
          summary: String(item.summary ?? ''),
          accent: safeAccent(String(item.accent)),
        }
      }),
    }
  },

  async getBankQuestions(bankId: string): Promise<QuestionDetailItem[]> {
    const list = await requestJson<Array<Record<string, unknown>>>(`/public/question-banks/${bankId}/questions`)
    return list.map((q) => ({
      id: Number(q.id),
      prompt: String(q.prompt),
      optionsJson: Array.isArray(q.options_json) ? q.options_json.map(String) : null,
      correctAnswer: String(q.correct_answer ?? ''),
      explanation: String(q.explanation ?? ''),
      marks: Number(q.marks ?? 1),
    }))
  },

  async getImportantQuestions(): Promise<{ items: ImportantQuestionItem[]; taxonomy: StudyTaxonomy }> {
    const [data, taxonomy] = await Promise.all([
      requestJson<{ items: Array<Record<string, unknown>> }>('/public/important-questions?page_size=100'),
      this.getStudyTaxonomy().catch(() => ({ courses: [], subjects: [], categories: [] })),
    ])
    const subjectMap = new Map(taxonomy.subjects.map((s) => [s.id, s]))
    const courseMap = new Map(taxonomy.courses.map((c) => [c.id, c.title]))
    return {
      taxonomy,
      items: data.items.map((item) => {
        const subjectId = item.subject_id ? Number(item.subject_id) : null
        const subjectObj = subjectId ? subjectMap.get(subjectId) : undefined
        const courseId = subjectObj?.courseId ?? null
        return {
          id: String(item.id),
          topic: String(item.topic),
          subject: String(item.subject_name ?? subjectObj?.name ?? 'General'),
          subjectId,
          courseId,
          course: courseId ? (courseMap.get(courseId) ?? 'General') : 'All Courses',
          question: String(item.question),
          answerOutline: String(item.answer_outline ?? ''),
          priority: (item.priority as ImportantQuestionItem['priority']) ?? 'High',
          marksLabel: String(item.marks_label ?? ''),
          accent: safeAccent(String(item.accent)),
        }
      }),
    }
  },

  async getPdfLibrary(): Promise<{ items: PdfResourceItem[]; taxonomy: StudyTaxonomy }> {
    const [data, taxonomy] = await Promise.all([
      requestJson<{ items: Array<Record<string, unknown>> }>('/public/pdfs?page_size=100'),
      this.getStudyTaxonomy().catch(() => ({ courses: [], subjects: [], categories: [] })),
    ])
    const subjectMap = new Map(taxonomy.subjects.map((s) => [s.id, s]))
    const courseMap = new Map(taxonomy.courses.map((c) => [c.id, c.title]))
    return {
      taxonomy,
      items: data.items.map((item) => {
        const subjectId = item.subject_id ? Number(item.subject_id) : null
        const subjectObj = subjectId ? subjectMap.get(subjectId) : undefined
        const courseId = subjectObj?.courseId ?? null
        const dlPath = item.download_url ? `${API_ORIGIN}${String(item.download_url)}` : null
        const prevPath = item.preview_url
          ? `${API_ORIGIN}${String(item.preview_url)}`
          : dlPath
            ? dlPath.replace('/download', '/preview')
            : null
        return {
          id: String(item.id),
          title: String(item.title),
          category: String(item.category_name ?? 'Study Notes'),
          categoryId: item.category_id ? Number(item.category_id) : null,
          subject: String(subjectObj?.name ?? 'General'),
          subjectId,
          courseId,
          course: courseId ? (courseMap.get(courseId) ?? 'General') : 'All Courses',
          pagesLabel: String(item.pages_label || 'PDF'),
          sizeLabel: formatFileSize(Number(item.file_size_bytes ?? 0)),
          updatedLabel: formatDateLabel(item.updated_at ?? item.created_at),
          description: String(item.description ?? ''),
          previewUrl: prevPath,
          downloadUrl: dlPath,
          accent: safeAccent(String(item.accent)),
        }
      }),
    }
  },

  async getReels(): Promise<ReelItem[]> {
    let liveItems: ReelItem[] = []
    try {
      const data = await requestJson<{ items: Array<Record<string, unknown>> }>('/public/reels?page_size=100')
      liveItems = data.items.map((item) => {
        const rawUrl = String(item.instagram_url)
        const ytId = extractYouTubeId(rawUrl)
        const isShort = rawUrl.includes('/shorts/')
        const platform = ytId ? 'youtube' : 'instagram'
        const format = ytId ? (isShort ? 'short' : 'vlog') : 'reel'
        const thumb = item.thumbnail_url
          ? String(item.thumbnail_url)
          : ytId
            ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
            : null
        return {
          id: `live-${String(item.id)}`,
          title: String(item.title),
          category: String(item.category_label ?? 'Lifestyle'),
          durationLabel: String(item.duration_label ?? (ytId ? (isShort ? 'YouTube Short' : 'YouTube Vlog') : 'Instagram Reel')),
          caption: String(item.caption ?? ''),
          url: rawUrl,
          platform,
          format,
          youtubeId: ytId,
          thumbnailUrl: thumb,
          accent: safeAccent(String(item.accent)),
          publishedDateLabel: formatDateLabel(item.created_at),
        }
      })
    } catch {
      // Fall through cleanly to verified YouTube uploads supplied by the client.
    }

    // Deduplicate against verified client YouTube uploads so nothing appears twice.
    const existingUrls = new Set(liveItems.map((i) => i.url.trim()))
    const merged = [
      ...liveItems,
      ...VERIFIED_MEDIA_ITEMS.filter((v) => !existingUrls.has(v.url.trim())),
    ]
    return merged
  },

  async getPromotions(): Promise<BusinessPromotionItem[]> {
    const data = await requestJson<{ items: Array<Record<string, unknown>> }>('/public/promotions?page_size=50')
    return data.items.map((item) => ({
      id: String(item.id),
      brandName: String(item.brand_name),
      category: String(item.category_label ?? 'Partner'),
      offerTitle: String(item.offer_title),
      description: String(item.description ?? ''),
      ctaLabel: String(item.cta_label ?? 'View Details'),
      externalUrl: item.external_url ? String(item.external_url) : null,
      tier: (item.tier as BusinessPromotionItem['tier']) ?? 'Partner',
      accent: safeAccent(String(item.accent)),
    }))
  },

  async submitContact(payload: ContactSubmissionPayload): Promise<ContactSubmissionResponse> {
    const res = await requestJson<{ ok: boolean; reference_id: string; message: string }>('/public/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        inquiry_type: payload.inquiryType,
        message: payload.message,
      }),
    })
    if (!res.ok) {
      throw new PublicApiError(res.message || 'Unable to confirm submission.', 500, true)
    }
    return {
      ok: true,
      referenceId: res.reference_id,
      message: res.message,
    }
  },
}
