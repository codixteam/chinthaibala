const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://127.0.0.1:8000/api'
const TOKEN_KEY = 'cb_admin_token'
const ADMIN_TIMEOUT_MS = 8000

export class AdminApiError extends Error {
  status: number
  isNetworkError: boolean

  constructor(message: string, status = 0, isNetworkError = false) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
    this.isNetworkError = isNetworkError
  }
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface AdminUser {
  id: number
  email: string
  full_name: string
  role: string
  is_active: boolean
  last_login_at: string | null
}

export interface AdminStats {
  question_banks: number
  published_question_banks: number
  questions: number
  important_questions: number
  pdfs: number
  published_pdfs: number
  reels: number
  portfolio_items: number
  promotions: number
  announcements: number
  categories: number
  subjects: number
  enquiries_total: number
  enquiries_new: number
}

export interface CategoryRecord {
  id: number
  name: string
  slug: string
  scope: string
  description: string
  is_active: boolean
}

export interface SubjectRecord {
  id: number
  name: string
  slug: string
  code: string
  description: string
  is_active: boolean
  course_id: number | null
}

export interface QuestionBankRecord {
  id: number
  title: string
  slug: string
  exam_tag: string
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced'
  summary: string
  accent: 'mint' | 'sky' | 'violet' | 'orange'
  is_published: boolean
  subject_id: number | null
  subject_name: string | null
  question_count: number
}

export interface QuestionRecord {
  id: number
  question_bank_id: number
  prompt: string
  options_json: string[] | null
  correct_answer: string
  explanation: string
  marks: number
  order_index: number
  is_published: boolean
}

export interface ImportantQuestionRecord {
  id: number
  topic: string
  question: string
  answer_outline: string
  priority: 'High' | 'Must Revise' | 'Concept Core'
  marks_label: string
  accent: 'mint' | 'sky' | 'violet' | 'orange'
  is_published: boolean
  subject_id: number | null
  subject_name: string | null
}

export interface PdfRecord {
  id: number
  title: string
  description: string
  pages_label: string
  accent: 'mint' | 'sky' | 'violet' | 'orange'
  original_filename: string
  storage_backend: string
  file_size_bytes: number
  download_count: number
  is_published: boolean
  category_id: number | null
  category_name: string | null
  subject_id: number | null
  preview_url: string
  download_url: string
}

export interface ReelRecord {
  id: number
  title: string
  category_label: string
  duration_label: string
  caption: string
  instagram_url: string
  thumbnail_url: string | null
  accent: 'mint' | 'sky' | 'violet' | 'orange'
  is_published: boolean
  sort_order: number
}

export interface PromotionRecord {
  id: number
  brand_name: string
  category_label: string
  offer_title: string
  description: string
  cta_label: string
  external_url: string | null
  tier: 'Featured' | 'Partner' | 'Sponsored'
  accent: 'mint' | 'sky' | 'violet' | 'orange'
  is_published: boolean
}

export interface AnnouncementRecord {
  id: number
  title: string
  body: string
  badge_label: string
  link_url: string | null
  accent: 'mint' | 'sky' | 'violet' | 'orange'
  is_pinned: boolean
  is_published: boolean
}

export interface EnquiryRecord {
  id: number
  reference_id: string
  name: string
  email: string
  inquiry_type: string
  message: string
  status: 'new' | 'in_review' | 'replied' | 'archived'
  admin_notes: string
  created_at: string
}

export function getStoredToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null): void {
  if (token) sessionStorage.setItem(TOKEN_KEY, token)
  else sessionStorage.removeItem(TOKEN_KEY)
}

export function resolveBackendUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  const origin = API_BASE_URL.replace(/\/api\/?$/, '')
  return `${origin}${path}`
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken()
  const headers = new Headers(init?.headers)
  if (!(init?.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), ADMIN_TIMEOUT_MS)

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      credentials: 'include',
      signal: controller.signal,
    })

    if (res.status === 204) return undefined as T

    const text = await res.text()
    let data: Record<string, unknown> = {}
    if (text) {
      try {
        data = JSON.parse(text) as Record<string, unknown>
      } catch {
        data = {}
      }
    }
    if (!res.ok) {
      const errObj = data.error as { message?: string } | undefined
      const detail = data.detail as string | undefined
      throw new AdminApiError(
        errObj?.message || detail || `Request failed (${res.status})`,
        res.status,
        res.status >= 500,
      )
    }
    return data as T
  } catch (err) {
    if (err instanceof AdminApiError) throw err
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AdminApiError(
        'Content Studio request timed out. Verify the FastAPI server and PostgreSQL database are running.',
        0,
        true,
      )
    }
    throw new AdminApiError(
      'Unable to reach the Content Studio API. Check that the backend server is running.',
      0,
      true,
    )
  } finally {
    window.clearTimeout(timer)
  }
}

export const adminApi = {
  login: async (email: string, password: string) => {
    const data = await request<{ access_token: string; user: AdminUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setStoredToken(data.access_token)
    return data
  },
  logout: async () => {
    try {
      await request('/auth/logout', { method: 'POST' })
    } finally {
      setStoredToken(null)
    }
  },
  me: () => request<AdminUser>('/auth/me'),
  async uploadImage(file: File) {
    const body = new FormData()
    body.append('file', file)
    const { path } = await request<{ path: string }>('/admin/images', { method: 'POST', body })
    return new URL(API_BASE_URL + path, window.location.origin).href
  },
  getStats: () => request<AdminStats>('/admin/stats'),

  // Categories & Subjects
  listCategories: () => request<CategoryRecord[]>('/admin/categories'),
  createCategory: (payload: Omit<CategoryRecord, 'id' | 'slug'>) =>
    request<CategoryRecord>('/admin/categories', { method: 'POST', body: JSON.stringify(payload) }),
  deleteCategory: (id: number) => request<void>(`/admin/categories/${id}`, { method: 'DELETE' }),

  listSubjects: () => request<SubjectRecord[]>('/admin/subjects'),
  createSubject: (payload: Omit<SubjectRecord, 'id' | 'slug'>) =>
    request<SubjectRecord>('/admin/subjects', { method: 'POST', body: JSON.stringify(payload) }),
  deleteSubject: (id: number) => request<void>(`/admin/subjects/${id}`, { method: 'DELETE' }),

  // Question Banks & Questions
  listQuestionBanks: (search = '') =>
    request<Paginated<QuestionBankRecord>>(
      `/admin/question-banks?page_size=50${search ? `&search=${encodeURIComponent(search)}` : ''}`,
    ),
  createQuestionBank: (payload: Record<string, unknown>) =>
    request<QuestionBankRecord>('/admin/question-banks', { method: 'POST', body: JSON.stringify(payload) }),
  toggleQuestionBankPublish: (id: number, is_published: boolean) =>
    request<QuestionBankRecord>(`/admin/question-banks/${id}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published }),
    }),
  deleteQuestionBank: (id: number) => request<void>(`/admin/question-banks/${id}`, { method: 'DELETE' }),

  updateContent: (resource: string, id: number, payload: Record<string, unknown>) =>
    request<void>(`/admin/${resource}/${id}`, {
      method: ['questions', 'pdfs'].includes(resource) ? 'PATCH' : 'PUT',
      body: JSON.stringify(payload),
    }),

  listQuestions: (bankId: number) => request<QuestionRecord[]>(`/admin/question-banks/${bankId}/questions`),
  createQuestion: (payload: Record<string, unknown>) =>
    request<QuestionRecord>('/admin/questions', { method: 'POST', body: JSON.stringify(payload) }),
  deleteQuestion: (id: number) => request<void>(`/admin/questions/${id}`, { method: 'DELETE' }),

  // Important Questions
  listImportantQuestions: () =>
    request<Paginated<ImportantQuestionRecord>>('/admin/important-questions?page_size=50'),
  createImportantQuestion: (payload: Record<string, unknown>) =>
    request<ImportantQuestionRecord>('/admin/important-questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  toggleImportantPublish: (id: number, is_published: boolean) =>
    request<ImportantQuestionRecord>(`/admin/important-questions/${id}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published }),
    }),
  deleteImportantQuestion: (id: number) =>
    request<void>(`/admin/important-questions/${id}`, { method: 'DELETE' }),

  // PDFs
  listPdfs: (search = '') =>
    request<Paginated<PdfRecord>>(
      `/admin/pdfs?page_size=50${search ? `&search=${encodeURIComponent(search)}` : ''}`,
    ),
  uploadPdfWithProgress: (formData: FormData, onProgress: (pct: number) => void): Promise<PdfRecord> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', `${API_BASE_URL}/admin/pdfs`)
      xhr.withCredentials = true
      xhr.timeout = 45000
      const token = getStoredToken()
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
      }
      xhr.onload = () => {
        try {
          const parsed = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : {}
          if (xhr.status >= 200 && xhr.status < 300) {
            onProgress(100)
            resolve(parsed as unknown as PdfRecord)
          } else {
            const errObj = parsed.error as { message?: string } | undefined
            reject(new AdminApiError(errObj?.message || `Upload failed (${xhr.status})`, xhr.status, xhr.status >= 500))
          }
        } catch {
          reject(new AdminApiError(`Upload failed (${xhr.status})`, xhr.status, xhr.status >= 500))
        }
      }
      xhr.ontimeout = () => reject(new AdminApiError('Upload timed out. Check file size and server status.', 0, true))
      xhr.onerror = () => reject(new AdminApiError('Network error during file upload.', 0, true))
      xhr.send(formData)
    }),
  togglePdfPublish: (id: number, is_published: boolean) =>
    request<PdfRecord>(`/admin/pdfs/${id}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published }),
    }),
  deletePdf: (id: number) => request<void>(`/admin/pdfs/${id}`, { method: 'DELETE' }),

  // Reels & Videos
  listReels: () => request<Paginated<ReelRecord>>('/admin/reels?page_size=50'),
  createReel: (payload: Record<string, unknown>) =>
    request<ReelRecord>('/admin/reels', { method: 'POST', body: JSON.stringify(payload) }),
  toggleReelPublish: (id: number, is_published: boolean) =>
    request<ReelRecord>(`/admin/reels/${id}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published }),
    }),
  deleteReel: (id: number) => request<void>(`/admin/reels/${id}`, { method: 'DELETE' }),

  // Promotions
  listPromotions: () => request<Paginated<PromotionRecord>>('/admin/promotions?page_size=50'),
  createPromotion: (payload: Record<string, unknown>) =>
    request<PromotionRecord>('/admin/promotions', { method: 'POST', body: JSON.stringify(payload) }),
  togglePromotionPublish: (id: number, is_published: boolean) =>
    request<PromotionRecord>(`/admin/promotions/${id}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published }),
    }),
  deletePromotion: (id: number) => request<void>(`/admin/promotions/${id}`, { method: 'DELETE' }),

  // Announcements
  listAnnouncements: () => request<AnnouncementRecord[]>('/admin/announcements'),
  createAnnouncement: (payload: Record<string, unknown>) =>
    request<AnnouncementRecord>('/admin/announcements', { method: 'POST', body: JSON.stringify(payload) }),
  toggleAnnouncementPublish: (id: number, is_published: boolean) =>
    request<AnnouncementRecord>(`/admin/announcements/${id}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published }),
    }),
  deleteAnnouncement: (id: number) => request<void>(`/admin/announcements/${id}`, { method: 'DELETE' }),

  // Enquiries
  listEnquiries: () => request<Paginated<EnquiryRecord>>('/admin/enquiries?page_size=50'),
  updateEnquiry: (id: number, payload: { status?: string; admin_notes?: string }) =>
    request<EnquiryRecord>(`/admin/enquiries/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteEnquiry: (id: number) => request<void>(`/admin/enquiries/${id}`, { method: 'DELETE' }),

  // Settings
  getSettings: () => request<{ settings: Record<string, Record<string, unknown>> }>('/admin/settings'),
  saveSettings: (settings: Record<string, Record<string, unknown>>) =>
    request<{ settings: Record<string, Record<string, unknown>> }>('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ settings }),
    }),
}
