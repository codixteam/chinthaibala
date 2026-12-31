import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarClock,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flame,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ConfirmDialog, GlassModal, StatusPill } from '../components/GlassUI'
import { BRAND_LOGO_URL, OUR_JOURNEY_MILESTONES, SOCIAL_LINKS, VERIFIED_STATS } from '../data/siteData'
import {
  adminApi,
  AdminApiError,
  type AdminStats,
  type AdminUser,
  type AnnouncementRecord,
  type CategoryRecord,
  type EnquiryRecord,
  type ImportantQuestionRecord,
  type PdfRecord,
  type PromotionRecord,
  type QuestionBankRecord,
  type QuestionRecord,
  type ReelRecord,
  resolveBackendUrl,
  type SubjectRecord,
} from '../services/adminApi'
import type { CreatorMilestone, ResourceAccent, TeamMember } from '../types'

type TabKey =
  | 'overview'
  | 'pdfs'
  | 'banks'
  | 'important'
  | 'taxonomy'
  | 'reels'
  | 'milestones'
  | 'team'
  | 'promotions'
  | 'announcements'
  | 'enquiries'
  | 'settings'

interface PendingDelete {
  title: string
  description: string
  run: () => Promise<void>
}

const NAV_GROUPS: Array<{
  heading: string
  items: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }>
}> = [
  {
    heading: 'Workspace',
    items: [
      { key: 'overview', label: 'Overview', icon: LayoutDashboard },
      { key: 'enquiries', label: 'Enquiries', icon: MessageSquare },
    ],
  },
  {
    heading: 'Study Hub',
    items: [
      { key: 'pdfs', label: 'PDF Library', icon: FileText },
      { key: 'banks', label: 'Question Banks', icon: BookOpen },
      { key: 'important', label: 'Important Qs', icon: Flame },
      { key: 'taxonomy', label: 'Categories', icon: FolderKanban },
    ],
  },
  {
    heading: 'Creator & Brand',
    items: [
      { key: 'reels', label: 'Reels & Videos', icon: PlayCircle },
      { key: 'milestones', label: 'Timeline', icon: CalendarClock },
      { key: 'team', label: 'Team Members', icon: Users },
      { key: 'promotions', label: 'Collaborations', icon: Megaphone },
      { key: 'announcements', label: 'Announcements', icon: Bell },
      { key: 'settings', label: 'Profile & Stats', icon: Settings },
    ],
  },
]

function ImagePicker({ name, initial = '' }: { name: string; initial?: string }) {
  const [url, setUrl] = useState(initial)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const label = name === 'portrait_url' ? 'Portrait' : name === 'photoUrl' ? 'Team photo' : 'Thumbnail'

  const upload = async (file: File) => {
    setUploading(true)
    setError('')
    try {
      setUrl(await adminApi.uploadImage(file))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
      <input type="hidden" name={name} value={url} />
      <div className="flex flex-wrap items-center gap-4">
        {url && <img src={url} alt={label} className="h-20 w-28 rounded-xl object-cover" />}
        <div className="flex-1">
          <p className="mb-2 text-sm font-bold">{label}</p>
          <label className="inline-flex cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-bold shadow-sm ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-violet-500">
            {uploading ? 'Uploading…' : url ? 'Replace image' : 'Choose image'}
            <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" disabled={uploading}
              onChange={event => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ''
                if (file) void upload(file)
              }} />
          </label>
          {url && name !== 'portrait_url' && (
            <button type="button" disabled={uploading} className="ml-3 text-xs font-bold text-red-700" onClick={() => setUrl('')}>Remove</button>
          )}
          <p className="mt-2 text-xs text-slate-500">JPEG, PNG or WebP · Up to 8 MB</p>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {uploading && <input className="sr-only" required aria-label="Wait for the upload to finish" />}
    </div>
  )
}

const EDIT_FIELDS = {
  pdfs: 'title description pages_label category_id subject_id accent is_published',
  'question-banks': 'title exam_tag difficulty summary subject_id category_id accent is_published',
  'important-questions': 'topic question answer_outline priority marks_label subject_id accent is_published',
  questions: 'prompt correct_answer explanation marks order_index is_published',
  categories: 'name scope description is_active',
  subjects: 'name code description is_active',
  reels: 'title category_label duration_label instagram_url thumbnail_url caption accent sort_order is_published',
  promotions: 'brand_name offer_title category_label tier description cta_label external_url accent is_published',
  announcements: 'title badge_label body link_url accent is_pinned is_published',
  team: 'name role bio photoUrl socialUrl',
  milestones: 'year title summary details linkUrl linkLabel thumbnailUrl verificationNote accent published',
}

const FIELD_OPTIONS: Record<string, string[]> = {
  accent: ['mint', 'sky', 'violet', 'orange'],
  difficulty: ['Foundation', 'Intermediate', 'Advanced'],
  priority: ['High', 'Must Revise', 'Concept Core'],
  tier: ['Featured', 'Partner', 'Sponsored'],
}

type Editor = { resource: keyof typeof EDIT_FIELDS; record: Record<string, unknown> }

const ALL_TABS = NAV_GROUPS.flatMap((g) => g.items)

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const ENQUIRY_TONE: Record<EnquiryRecord['status'], 'amber' | 'sky' | 'mint' | 'neutral'> = {
  new: 'amber',
  in_review: 'sky',
  replied: 'mint',
  archived: 'neutral',
}

export function AdminDashboardPage() {
  const navigate = useNavigate()
  const [user, setUser] = useState<AdminUser | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [authServiceError, setAuthServiceError] = useState('')
  const [tab, setTab] = useState<TabKey>('overview')
  const [editor, setEditor] = useState<Editor | null>(null)
  const [imageVersion, setImageVersion] = useState(0)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [visibility, setVisibility] = useState('all')
  const savedProfile = useRef<Record<string, unknown> | null>(null)
  const noticeTimer = useRef<number>(0)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [uploadPct, setUploadPct] = useState<number | null>(null)
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)

  const [stats, setStats] = useState<AdminStats | null>(null)
  const [categories, setCategories] = useState<CategoryRecord[]>([])
  const [subjects, setSubjects] = useState<SubjectRecord[]>([])
  const [banks, setBanks] = useState<QuestionBankRecord[]>([])
  const [importantQs, setImportantQs] = useState<ImportantQuestionRecord[]>([])
  const [pdfs, setPdfs] = useState<PdfRecord[]>([])
  const [reels, setReels] = useState<ReelRecord[]>([])
  const [promotions, setPromotions] = useState<PromotionRecord[]>([])
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([])
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([])

  const [activeBank, setActiveBank] = useState<QuestionBankRecord | null>(null)
  const [bankQuestions, setBankQuestions] = useState<QuestionRecord[]>([])
  const [newQPrompt, setNewQPrompt] = useState('')
  const [newQAnswer, setNewQAnswer] = useState('')
  const [newQMarks, setNewQMarks] = useState(2)

  const [profileForm, setProfileForm] = useState({
    name: 'Chinthai Bala',
    handle: SOCIAL_LINKS.instagramHandle,
    roles: 'Student Nurse • Actor • Content Creator',
    instagram_url: SOCIAL_LINKS.instagram,
    youtube_url: SOCIAL_LINKS.youtubeFeatured,
    whatsapp_url: '',
    portrait_url: '/images/chinthai-portrait.webp',
    tagline: 'One Identity. Many Talents. One Team.',
    bio_summary: '',
    email: '',
    location_label: '',
    instagram_followers: VERIFIED_STATS.instagramFollowers,
    youtube_subscribers: VERIFIED_STATS.youtubeSubscribers,
    youtube_uploads: String(VERIFIED_STATS.youtubeUploads),
    stats_observed_label: VERIFIED_STATS.observedLabel,
  })
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [milestones, setMilestones] = useState<CreatorMilestone[]>(OUR_JOURNEY_MILESTONES)

  useEffect(() => {
    setSearch('')
    setVisibility('all')
  }, [tab])

  const filterRecords = <T extends object,>(records: T[]) => records.filter((record) => {
    const values = record as Record<string, unknown>
    const published = values.is_published ?? values.published ?? true
    return (visibility === 'all' || published === (visibility === 'published')) &&
      Object.values(record).some(value => typeof value === 'string' && value.toLowerCase().includes(search.trim().toLowerCase()))
  })

  const flash = useCallback((msg: string) => {
    setError('')
    setNotice(msg)
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(''), 3200)
  }, [])

  const showError = useCallback((err: unknown) => {
    setNotice('')
    setError(err instanceof Error ? err.message : 'Action failed.')
  }, [])

  const refreshAll = useCallback(async (initial = false) => {
    try {
      const [s, cats, subs, qbs, iqs, pdfRes, rls, pros, anns, enqs, setRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.listCategories(),
        adminApi.listSubjects(),
        adminApi.listQuestionBanks(),
        adminApi.listImportantQuestions(),
        adminApi.listPdfs(),
        adminApi.listReels(),
        adminApi.listPromotions(),
        adminApi.listAnnouncements(),
        adminApi.listEnquiries(),
        initial ? adminApi.getSettings() : null,
      ])
      setStats(s)
      setCategories(cats)
      setSubjects(subs)
      setBanks(qbs.items)
      setImportantQs(iqs.items)
      setPdfs(pdfRes.items)
      setReels(rls.items)
      setPromotions(pros.items)
      setAnnouncements(anns)
      setEnquiries(enqs.items)
      if (!setRes) return
      const p = setRes.settings.profile
      savedProfile.current = p ?? {}
      if (p) {
        setProfileForm((prev) => ({
          ...prev,
          name: String(p.name ?? prev.name),
          handle: String(p.handle ?? prev.handle),
          roles: String(p.roles ?? prev.roles),
          instagram_url: String(p.instagram_url ?? prev.instagram_url),
          youtube_url: String(p.youtube_url ?? prev.youtube_url),
          whatsapp_url: String(p.whatsapp_url ?? ''),
          portrait_url: String(p.portrait_url ?? prev.portrait_url),
          tagline: String(p.tagline ?? prev.tagline),
          bio_summary: String(p.bio_summary ?? ''),
          email: String(p.email ?? ''),
          location_label: String(p.location_label ?? ''),
          instagram_followers: String(p.instagram_followers ?? prev.instagram_followers),
          youtube_subscribers: String(p.youtube_subscribers ?? prev.youtube_subscribers),
          youtube_uploads: String(p.youtube_uploads ?? prev.youtube_uploads),
          stats_observed_label: String(p.stats_observed_label ?? prev.stats_observed_label),
        }))
        if (Array.isArray(p.team_members)) setTeamMembers(p.team_members as TeamMember[])
        if (Array.isArray(p.milestones)) {
          setMilestones(p.milestones as CreatorMilestone[])
        }
      }
    } catch (err) {
      showError(err)
    }
  }, [showError])

  const verifySession = useCallback(() => {
    setCheckingAuth(true)
    setAuthServiceError('')
    adminApi
      .me()
      .then((me) => {
        setUser(me)
        setCheckingAuth(false)
        void refreshAll(true)
      })
      .catch((err) => {
        setCheckingAuth(false)
        if (err instanceof AdminApiError && err.status === 401) {
          navigate('/admin/login', { replace: true })
          return
        }
        setAuthServiceError(
          err instanceof Error
            ? err.message
            : 'Unable to reach Content Studio backend or database.',
        )
      })
  }, [navigate, refreshAll])

  useEffect(() => {
    verifySession()
  }, [verifySession])

  const persistProfileSettings = async (
    nextTeam = teamMembers,
    nextMilestones = milestones,
    label = 'Settings saved.',
    saveProfile = false,
    portrait = profileForm.portrait_url,
  ) => {
    if (!savedProfile.current) throw new Error('Profile unavailable. Reload Studio before saving.')
    const profile = {
        ...savedProfile.current,
        ...(saveProfile ? { ...profileForm, portrait_url: portrait, youtube_uploads: String(Number(profileForm.youtube_uploads) || 0) } : {}),
        team_members: nextTeam,
        milestones: nextMilestones,
    }
    await adminApi.saveSettings({ profile })
    if (saveProfile) setProfileForm(prev => ({ ...prev, portrait_url: portrait }))
    savedProfile.current = profile
    flash(label)
  }

  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editor || saving) return
    const { resource, record } = editor
    const data = new FormData(event.currentTarget)
    const changes: Record<string, unknown> = {}
    for (const key of EDIT_FIELDS[resource].split(' ')) {
      const value = String(data.get(key) ?? '').trim()
      if (key.startsWith('is_') || key === 'published') changes[key] = data.has(key)
      else if (key.endsWith('_id') || ['marks', 'order_index', 'sort_order'].includes(key)) {
        changes[key] = value ? Number(value) : null
      } else if (/url$/i.test(key)) changes[key] = value || null
      else changes[key] = value
    }
    setSaving(true)
    setError('')
    try {
      if (resource === 'team') {
        const next = teamMembers.map(member => member.id === record.id ? { ...member, ...changes } : member)
        await persistProfileSettings(next)
        setTeamMembers(next)
      } else if (resource === 'milestones') {
        const next = milestones.map(item => item.id === record.id ? { ...item, ...changes } : item)
        await persistProfileSettings(teamMembers, next)
        setMilestones(next)
      } else {
        await adminApi.updateContent(resource, Number(record.id), { ...record, ...changes })
        if (resource === 'questions') {
          setBankQuestions(items => items.map(q => q.id === record.id ? { ...q, ...changes } : q))
        } else {
          await refreshAll()
        }
      }
      setEditor(null)
      flash('Changes saved.')
    } catch (err) {
      showError(err)
    } finally {
      setSaving(false)
    }
  }

  const moveMilestone = async (item: CreatorMilestone, step: number) => {
    const index = milestones.indexOf(item)
    const next = [...milestones]
    next.splice(index, 1)
    next.splice(index + step, 0, item)
    setSaving(true)
    try {
      await persistProfileSettings(teamMembers, next, 'Timeline order saved.')
      setMilestones(next)
    } catch (err) {
      showError(err)
    } finally {
      setSaving(false)
    }
  }

  const openBankQuestions = async (bank: QuestionBankRecord) => {
    setBankQuestions([])
    setActiveBank(bank)
    try {
      setBankQuestions(await adminApi.listQuestions(bank.id))
    } catch (err) {
      showError(err)
    }
  }

  const handleLogout = async () => {
    await adminApi.logout()
    navigate('/admin/login', { replace: true })
  }

  const requestDelete = (title: string, description: string, run: () => Promise<void>) => {
    setPendingDelete({ title, description, run })
  }

  const executeDelete = async () => {
    if (!pendingDelete) return
    const action = pendingDelete
    setPendingDelete(null)
    try {
      await action.run()
      flash(`${action.title} completed.`)
      await refreshAll()
    } catch (err) {
      showError(err)
    }
  }

  // --- CRUD Handlers ---
  const handlePdfUpload = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    setUploadPct(0)
    try {
      await adminApi.uploadPdfWithProgress(fd, setUploadPct)
      form.reset()
      flash('PDF uploaded successfully.')
      await refreshAll()
    } catch (err) {
      showError(err)
    } finally {
      window.setTimeout(() => setUploadPct(null), 500)
    }
  }

  const handleCreateCategory = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    try {
      await adminApi.createCategory({ name: String(fd.get('name') ?? ''), scope: 'general', description: '', is_active: true })
      form.reset()
      flash('Category added.')
      await refreshAll()
    } catch (err) {
      showError(err)
    }
  }

  const handleCreateSubject = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    try {
      await adminApi.createSubject({ name: String(fd.get('name') ?? ''), code: '', description: '', is_active: true, course_id: null })
      form.reset()
      flash('Subject added.')
      await refreshAll()
    } catch (err) {
      showError(err)
    }
  }

  const handleCreateBank = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    try {
      await adminApi.createQuestionBank({
        title: String(fd.get('title') ?? ''),
        exam_tag: String(fd.get('exam_tag') ?? 'General'),
        difficulty: String(fd.get('difficulty') ?? 'Foundation'),
        summary: String(fd.get('summary') ?? ''),
        subject_id: fd.get('subject_id') ? Number(fd.get('subject_id')) : null,
        is_published: fd.get('is_published') === 'on',
      })
      form.reset()
      flash('Question bank created.')
      await refreshAll()
    } catch (err) {
      showError(err)
    }
  }

  const handleAddQuestion = async (e: FormEvent) => {
    e.preventDefault()
    if (!activeBank) return
    try {
      await adminApi.createQuestion({
        question_bank_id: activeBank.id,
        prompt: newQPrompt.trim(),
        correct_answer: newQAnswer.trim(),
        marks: newQMarks,
      })
      setNewQPrompt('')
      setNewQAnswer('')
      setNewQMarks(2)
      setBankQuestions(await adminApi.listQuestions(activeBank.id))
      await refreshAll()
      flash('Question added.')
    } catch (err) {
      showError(err)
    }
  }

  const handleCreateImportant = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    try {
      await adminApi.createImportantQuestion({
        topic: String(fd.get('topic') ?? ''),
        question: String(fd.get('question') ?? ''),
        answer_outline: String(fd.get('answer_outline') ?? ''),
        priority: String(fd.get('priority') ?? 'High'),
        marks_label: String(fd.get('marks_label') ?? 'Revision'),
        is_published: fd.get('is_published') === 'on',
      })
      form.reset()
      flash('Important question saved.')
      await refreshAll()
    } catch (err) {
      showError(err)
    }
  }

  const handleCreateReel = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    try {
      await adminApi.createReel({
        title: String(fd.get('title') ?? ''),
        category_label: String(fd.get('category_label') ?? 'Lifestyle'),
        duration_label: String(fd.get('duration_label') ?? 'Reel'),
        instagram_url: String(fd.get('instagram_url') ?? ''),
        thumbnail_url: String(fd.get('thumbnail_url') ?? '').trim() || null,
        caption: String(fd.get('caption') ?? ''),
        is_published: fd.get('is_published') === 'on',
      })
      form.reset()
      setImageVersion(v => v + 1)
      flash('Reel or video saved.')
      await refreshAll()
    } catch (err) {
      showError(err)
    }
  }

  const handleCreatePromo = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    try {
      await adminApi.createPromotion({
        brand_name: String(fd.get('brand_name') ?? ''),
        offer_title: String(fd.get('offer_title') ?? ''),
        tier: String(fd.get('tier') ?? 'Partner'),
        description: String(fd.get('description') ?? ''),
        external_url: String(fd.get('external_url') ?? '').trim() || null,
        is_published: fd.get('is_published') === 'on',
      })
      form.reset()
      flash('Collaboration saved.')
      await refreshAll()
    } catch (err) {
      showError(err)
    }
  }

  const handleCreateAnnouncement = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    try {
      await adminApi.createAnnouncement({
        title: String(fd.get('title') ?? ''),
        badge_label: String(fd.get('badge_label') ?? 'Update'),
        body: String(fd.get('body') ?? ''),
        is_pinned: fd.get('is_pinned') === 'on',
        is_published: fd.get('is_published') === 'on',
      })
      form.reset()
      flash('Announcement posted.')
      await refreshAll()
    } catch (err) {
      showError(err)
    }
  }

  const handleAddTeamMember = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    const member: TeamMember = {
      id: `tm-${Date.now()}`,
      name: String(fd.get('name') ?? '').trim(),
      role: String(fd.get('role') ?? '').trim(),
      bio: String(fd.get('bio') ?? '').trim(),
      photoUrl: String(fd.get('photoUrl') ?? '').trim() || null,
      socialUrl: String(fd.get('socialUrl') ?? '').trim() || null,
    }
    const next = [...teamMembers, member]
    try {
      await persistProfileSettings(next, milestones, 'Team member saved.')
      setTeamMembers(next)
      setImageVersion(v => v + 1)
      form.reset()
    } catch (err) {
      showError(err)
    }
  }

  const handleAddMilestone = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    const milestone: CreatorMilestone = {
      id: `ms-${Date.now()}`,
      year: String(fd.get('year') ?? '').trim(),
      title: String(fd.get('title') ?? '').trim(),
      summary: String(fd.get('summary') ?? '').trim(),
      details: String(fd.get('details') ?? '').trim(),
      linkUrl: String(fd.get('linkUrl') ?? '').trim() || null,
      linkLabel: String(fd.get('linkLabel') ?? '').trim() || undefined,
      thumbnailUrl: String(fd.get('thumbnailUrl') ?? '').trim() || null,
      verificationNote: String(fd.get('verificationNote') ?? '').trim() || undefined,
      accent: (String(fd.get('accent') ?? 'mint') as ResourceAccent),
      published: fd.get('published') === 'on',
    }
    const next = [...milestones, milestone]
    try {
      await persistProfileSettings(teamMembers, next, 'Timeline milestone saved.')
      setMilestones(next)
      setImageVersion(v => v + 1)
      form.reset()
    } catch (err) {
      showError(err)
    }
  }

  const handleSaveSettings = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    try {
      await persistProfileSettings(teamMembers, milestones, 'Profile & social statistics saved.', true, String(new FormData(e.currentTarget).get('portrait_url')))
    } catch (err) {
      showError(err)
    }
  }

  if (checkingAuth) {
    return (
      <section className="mx-auto flex min-h-[100svh] max-w-md items-center justify-center px-4">
        <div className="glass-strong w-full rounded-3xl p-8 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#7C3AED] border-t-transparent" />
          <p role="status" className="mt-4 text-sm font-semibold text-[#10121C]">
            Verifying admin session…
          </p>
        </div>
      </section>
    )
  }

  if (authServiceError) {
    return (
      <section className="mx-auto flex min-h-[100svh] max-w-lg items-center px-4 py-12">
        <div className="glass-strong w-full rounded-3xl p-7 text-center sm:p-9">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="heading-tight mt-4 text-2xl font-extrabold text-[#10121C]">
            Content Studio unavailable
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">{authServiceError}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={verifySession}
              className="bg-gradient-cta pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry Connection
            </button>
            <Link
              to="/admin/login"
              className="glass-pill pressable inline-flex min-h-[44px] items-center rounded-full px-5 py-2.5 text-xs font-bold text-[#10121C]"
            >
              Admin Login
            </Link>
            <Link
              to="/"
              className="glass-pill pressable inline-flex min-h-[44px] items-center rounded-full px-5 py-2.5 text-xs font-bold text-[#10121C]"
            >
              Public Site
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <div className="studio min-h-[100dvh] lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      {/* Desktop Midnight Studio Sidebar */}
      <aside className="studio-sidebar hidden h-[100dvh] flex-col justify-between p-5 text-white lg:sticky lg:top-0 lg:flex">
        <div className="scroll-x-clean overflow-y-auto pr-1">
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 mb-6">
            <img
              src={BRAND_LOGO_URL}
              alt="Chinthai Bala logo"
              width={40}
              height={40}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-[#16D9A0]/50"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-tight">Content Studio</p>
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#16D9A0]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16D9A0]" aria-hidden="true" />
                Chinthai Bala
              </p>
            </div>
          </div>

          <nav aria-label="Admin sections" className="space-y-6">
            {NAV_GROUPS.map((group) => (
              <div key={group.heading}>
                <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.14em] text-slate-500 uppercase">
                  {group.heading}
                </p>
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const active = tab === item.key
                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          onClick={() => setTab(item.key)}
                          className={`pressable flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] font-semibold ${
                            active
                              ? 'bg-gradient-to-r from-[#7C3AED] to-[#5B21B6] text-white shadow-lg shadow-[#7C3AED]/25 ring-1 ring-white/15'
                              : 'text-slate-300 hover:bg-white/7 hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className={`h-4 w-4 ${active ? 'text-[#16D9A0]' : 'text-slate-400'}`} aria-hidden="true" />
                            {item.label}
                          </span>
                          {item.key === 'enquiries' && stats && stats.enquiries_new > 0 && (
                            <span className="rounded-full bg-[#FF7849] px-2 py-0.5 text-[10px] font-bold text-[#2A0E03]">
                              {stats.enquiries_new}
                            </span>
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="space-y-2 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#16D9A0] to-[#38BDF8] text-xs font-extrabold text-[#052E22]">
              {(user?.email?.[0] ?? 'A').toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">{user?.full_name || 'Administrator'}</p>
              <p className="truncate text-[10px] text-slate-400">{user?.email}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Link
              to="/"
              className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 hover:text-white"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              Live Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="pressable flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-red-400/20 bg-red-500/10 px-2.5 text-[11px] font-semibold text-red-200 hover:bg-red-500/20"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Panel */}
      <div className="safe-top safe-bottom min-w-0 w-full max-w-[1440px] mx-auto px-4 py-5 sm:px-8 lg:py-7">
        <header className="studio-header flex flex-col gap-3 rounded-3xl px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-[10px] font-bold tracking-[0.14em] text-[#5B21B6] uppercase">
              {NAV_GROUPS.find((g) => g.items.some((i) => i.key === tab))?.heading ?? 'Workspace'}
            </p>
            <h1 className="font-display mt-0.5 text-2xl font-extrabold tracking-tight text-[#10121C] sm:text-[1.75rem]">
              {ALL_TABS.find((t) => t.key === tab)?.label}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/"
              className="glass-pill pressable hidden min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-[#10121C] hover:bg-white lg:inline-flex"
            >
              <span>View Site</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
            </Link>
            <Link to="/" className="glass-pill pressable inline-flex min-h-[40px] items-center rounded-full px-4 py-2 text-xs font-bold text-[#10121C] lg:hidden">
              Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#10121C] px-4 py-2 text-xs font-bold text-white lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </header>

        <div className="scroll-x-clean mt-4 flex items-center gap-1.5 pb-1 lg:hidden">
          {ALL_TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`pressable inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold ${
                  active ? 'bg-[#10121C] text-white shadow-sm' : 'glass-subtle text-[#334155]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            )
          })}
        </div>

        {notice && (
          <div role="status" className="sticky top-3 z-20 mt-4 rounded-2xl border border-[#16D9A0]/45 bg-emerald-50/95 px-4 py-3 text-sm font-semibold text-[#065F46] shadow-lg backdrop-blur-md">
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="sticky top-3 z-20 mt-4 rounded-2xl border border-red-300 bg-red-50/95 px-4 py-3 text-sm font-semibold text-red-800 shadow-lg backdrop-blur-md">
            {error}
          </div>
        )}

        <div className="mt-6">
          {tab !== 'overview' && tab !== 'settings' && (
            <div className="glass mb-5 flex flex-wrap items-center gap-3 rounded-2xl p-3">
              <div className="relative min-w-[12rem] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5B6476]" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search records"
                  placeholder="Search this section…"
                  className="field-input pl-10"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              {!['team', 'taxonomy', 'enquiries'].includes(tab) && (
                <select aria-label="Visibility" className="field-input sm:max-w-48" value={visibility} onChange={e => setVisibility(e.target.value)}>
                  <option value="all">All visibility</option>
                  <option value="published">Published</option>
                  <option value="hidden">Unpublished</option>
                </select>
              )}
            </div>
          )}

          {tab === 'overview' && !stats && (
            <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
              <div className="h-36 animate-pulse rounded-3xl bg-[#0E1019]/10" />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="glass h-32 animate-pulse rounded-3xl" />
                ))}
              </div>
            </div>
          )}

          {tab === 'overview' && stats && (
            <div className="space-y-6">
              {/* Executive Welcome Banner */}
              <div className="relative overflow-hidden rounded-3xl bg-[#0E1019] p-6 text-white shadow-xl sm:p-7">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 86% 18%, rgba(22,217,160,0.34), transparent 44%), radial-gradient(circle at 22% 96%, rgba(124,58,237,0.44), transparent 48%), radial-gradient(circle at 60% 10%, rgba(56,189,248,0.2), transparent 40%)',
                  }}
                />
                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[#16D9A0] uppercase">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Live Content Studio
                    </p>
                    <h2 className="font-display mt-2 text-2xl font-extrabold sm:text-3xl">
                      Welcome back, {user?.full_name?.split(' ')[0] || 'Admin'}.
                    </h2>
                    <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                      Manage study PDFs, question banks, reels, team profiles, timeline chapters, and incoming collaboration enquiries in one place.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('pdfs')}
                    className="pressable inline-flex min-h-[46px] shrink-0 items-center gap-2 rounded-full bg-[#16D9A0] px-5 py-2.5 text-xs font-extrabold text-[#052E22] hover:bg-[#3CE6B5] sm:text-sm"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>Upload PDF</span>
                  </button>
                </div>
              </div>

              {/* 4 Glass KPI Cards with Publish Progress */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    tabKey: 'pdfs' as TabKey,
                    label: 'PDF Library',
                    value: stats.pdfs,
                    sub: `${stats.published_pdfs} published`,
                    pct: stats.pdfs > 0 ? Math.round((stats.published_pdfs / stats.pdfs) * 100) : 0,
                    bar: 'bg-[#16D9A0]',
                    iconBg: 'bg-[#16D9A0] text-[#052E22]',
                    icon: FileText,
                  },
                  {
                    tabKey: 'banks' as TabKey,
                    label: 'Question Banks',
                    value: stats.question_banks,
                    sub: `${stats.questions} total questions`,
                    pct: stats.question_banks > 0 ? Math.round((stats.published_question_banks / stats.question_banks) * 100) : 0,
                    bar: 'bg-[#38BDF8]',
                    iconBg: 'bg-[#38BDF8] text-[#082F49]',
                    icon: BookOpen,
                  },
                  {
                    tabKey: 'enquiries' as TabKey,
                    label: 'Enquiries',
                    value: stats.enquiries_total,
                    sub: `${stats.enquiries_new} awaiting reply`,
                    pct: stats.enquiries_total > 0 ? Math.round(((stats.enquiries_total - stats.enquiries_new) / stats.enquiries_total) * 100) : 0,
                    bar: 'bg-[#FF7849]',
                    iconBg: 'bg-[#FF7849] text-[#2A0E03]',
                    icon: MessageSquare,
                  },
                  {
                    tabKey: 'reels' as TabKey,
                    label: 'Media & Collabs',
                    value: stats.reels + stats.promotions,
                    sub: `${stats.reels} reels · ${stats.promotions} collabs`,
                    pct: stats.reels + stats.promotions > 0 ? 100 : 0,
                    bar: 'bg-[#7C3AED]',
                    iconBg: 'bg-[#7C3AED] text-white',
                    icon: PlayCircle,
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon
                  return (
                    <button
                      key={kpi.label}
                      type="button"
                      onClick={() => setTab(kpi.tabKey)}
                      className="glass studio-kpi pressable flex flex-col justify-between rounded-3xl p-5 text-left"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold tracking-wider text-[#5B6476] uppercase">{kpi.label}</p>
                          <p className="font-display mt-1.5 text-3xl font-extrabold text-[#10121C] tabular-nums">{kpi.value}</p>
                        </div>
                        <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ${kpi.iconBg}`}>
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                      </div>
                      <div className="mt-4">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                          <div className={`h-full rounded-full ${kpi.bar}`} style={{ width: `${kpi.pct}%` }} />
                        </div>
                        <p className="mt-2 flex items-center justify-between text-xs font-medium text-[#475569]">
                          <span>{kpi.sub}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#5B6476]" aria-hidden="true" />
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Quick Actions & Recent Enquiries */}
              <div className="grid gap-6 xl:grid-cols-12">
                <div className="glass rounded-3xl p-6 xl:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-[#10121C]">Quick actions</h2>
                    <span className="text-xs font-medium text-[#5B6476]">Jump to editor</span>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {[
                      { key: 'pdfs' as TabKey, title: 'Upload PDF', desc: 'Add study notes & booklets', icon: FileText, tint: 'bg-[#16D9A0]/15 text-[#065F46]' },
                      { key: 'banks' as TabKey, title: 'New Question Bank', desc: 'Organize practice drills', icon: BookOpen, tint: 'bg-[#38BDF8]/18 text-[#0C4A6E]' },
                      { key: 'reels' as TabKey, title: 'Add Reel / Video', desc: 'Instagram & YouTube media', icon: PlayCircle, tint: 'bg-[#7C3AED]/14 text-[#5B21B6]' },
                      { key: 'milestones' as TabKey, title: 'Edit Timeline', desc: 'Update Our Journey chapters', icon: CalendarClock, tint: 'bg-[#FF7849]/16 text-[#9A3412]' },
                      { key: 'team' as TabKey, title: 'Manage Team', desc: 'Confirmed team profiles', icon: Users, tint: 'bg-slate-900/8 text-[#10121C]' },
                      { key: 'settings' as TabKey, title: 'Profile & Stats', desc: 'Social links & counters', icon: Settings, tint: 'bg-[#7C3AED]/14 text-[#5B21B6]' },
                    ].map((action) => {
                      const Icon = action.icon
                      return (
                        <button
                          key={action.title}
                          type="button"
                          onClick={() => setTab(action.key)}
                          className="pressable group flex items-center gap-3.5 rounded-2xl border border-[#10121C]/7 bg-white/80 p-3.5 text-left transition-colors hover:border-[#7C3AED]/30 hover:bg-white"
                        >
                          <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${action.tint}`}>
                            <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-[#10121C]">{action.title}</p>
                            <p className="truncate text-xs text-[#5B6476]">{action.desc}</p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#7C3AED]" aria-hidden="true" />
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="glass flex flex-col justify-between rounded-3xl p-6 xl:col-span-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-extrabold text-[#10121C]">Recent enquiries</h2>
                      <button
                        type="button"
                        onClick={() => setTab('enquiries')}
                        className="text-xs font-bold text-[#7C3AED] hover:underline"
                      >
                        View all
                      </button>
                    </div>
                    {enquiries.length === 0 ? (
                      <div className="mt-6 rounded-2xl border border-dashed border-[#10121C]/12 bg-white/55 px-4 py-8 text-center">
                        <MessageSquare className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
                        <p className="mt-2 text-sm font-bold text-[#10121C]">Inbox is quiet</p>
                        <p className="mt-1 text-xs text-[#5B6476]">
                          Contact and collaboration submissions appear here automatically.
                        </p>
                      </div>
                    ) : (
                      <ul className="mt-4 divide-y divide-[#10121C]/8">
                        {enquiries.slice(0, 4).map((enq) => (
                          <li key={enq.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[#10121C]">{enq.name}</p>
                              <p className="truncate text-xs text-[#5B6476]">{enq.inquiry_type} · {enq.reference_id}</p>
                            </div>
                            <StatusPill label={enq.status.replace('_', ' ')} tone={ENQUIRY_TONE[enq.status]} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#10121C]/8 pt-3 text-xs text-[#5B6476]">
                    <span>{stats.categories} categories · {stats.subjects} subjects</span>
                    <button type="button" onClick={() => setTab('taxonomy')} className="font-bold text-[#10121C] hover:text-[#7C3AED]">
                      Manage
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'pdfs' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={handlePdfUpload} className="glass space-y-3.5 rounded-3xl p-5 xl:col-span-4">
                <h2 className="text-base font-extrabold text-[#10121C]">Upload PDF</h2>
                <input name="title" required minLength={2} placeholder="Document title" className="field-input" />
                <textarea name="description" rows={2} placeholder="Brief summary" className="field-input" />
                <input name="pages_label" placeholder="Pages (e.g., 16 pages)" className="field-input" />
                <select name="category_id" className="field-input" defaultValue="">
                  <option value="">Category (optional)</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select name="subject_id" className="field-input" defaultValue="">
                  <option value="">Subject (optional)</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <div className="rounded-2xl border border-dashed border-[#7C3AED]/35 bg-white/60 p-3.5">
                  <input name="file" type="file" accept="application/pdf,.pdf" required className="w-full text-xs" />
                  <p className="mt-1.5 text-[11px] text-[#5B6476]">PDF only, validated by file signature &amp; size.</p>
                </div>
                {uploadPct !== null && (
                  <div className="space-y-1">
                    <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full origin-left bg-[#16D9A0] motion-safe:transition-transform duration-150" style={{ transform: `scaleX(${uploadPct / 100})` }} />
                    </div>
                    <p className="text-right text-[11px] font-bold text-[#065F46]">{uploadPct}%</p>
                  </div>
                )}
                <label className="flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#334155]">
                  <input type="checkbox" name="is_published" className="h-4 w-4 accent-[#10121C]" />
                  Publish immediately
                </label>
                <button type="submit" disabled={uploadPct !== null} className="bg-gradient-cta pressable inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white disabled:opacity-60">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {uploadPct !== null ? 'Uploading…' : 'Upload PDF'}
                </button>
              </form>

              <div className="glass overflow-hidden rounded-3xl xl:col-span-8">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[34rem] text-left text-sm">
                    <thead className="border-b border-[#10121C]/8 bg-white/60 text-[11px] font-bold tracking-wider text-[#5B6476] uppercase">
                      <tr>
                        <th className="px-5 py-3">Document</th>
                        <th className="px-4 py-3">Size</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#10121C]/8">
                      {filterRecords(pdfs).length === 0 ? (
                        <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-[#5B6476]">No PDFs uploaded yet.</td></tr>
                      ) : (
                        filterRecords(pdfs).map((pdf) => (
                          <tr key={pdf.id} className="hover:bg-white/50">
                            <td className="px-5 py-3.5">
                              <p className="font-bold text-[#10121C]">{pdf.title}</p>
                              <p className="text-xs text-[#5B6476]">{pdf.original_filename} · {pdf.download_count} downloads</p>
                            </td>
                            <td className="px-4 py-3.5 text-xs font-medium text-[#475569] tabular-nums">{formatBytes(pdf.file_size_bytes)}</td>
                            <td className="px-4 py-3.5">
                              <StatusPill label={pdf.is_published ? 'Published' : 'Draft'} tone={pdf.is_published ? 'mint' : 'amber'} />
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex justify-end gap-1.5">
                                <a href={resolveBackendUrl(pdf.preview_url)} target="_blank" rel="noreferrer" className="pressable inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#10121C]" aria-label={`Preview ${pdf.title}`}>
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                                <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "pdfs", record: { ...pdf } })}>Edit</button>
<button type="button" onClick={() => adminApi.togglePdfPublish(pdf.id, !pdf.is_published).then(() => { flash('Visibility updated.'); void refreshAll() }).catch(showError)} className="pressable inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#10121C] text-white" aria-label={pdf.is_published ? `Unpublish ${pdf.title}` : `Publish ${pdf.title}`}>
                                  {pdf.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                                <button type="button" onClick={() => requestDelete('Delete PDF', `Permanently delete "${pdf.title}" and remove its stored file?`, () => adminApi.deletePdf(pdf.id))} className="pressable inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700" aria-label={`Delete ${pdf.title}`}>
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'banks' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={handleCreateBank} className="glass self-start space-y-3 rounded-3xl p-5 xl:col-span-4">
                <h2 className="text-base font-extrabold text-[#10121C]">New Question Bank</h2>
                <input name="title" required placeholder="Bank title" className="field-input" />
                <input name="exam_tag" placeholder="Academic year / Exam tag" className="field-input" />
                <select name="difficulty" className="field-input" defaultValue="Foundation">
                  <option value="Foundation">Foundation</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
                <select name="subject_id" className="field-input" defaultValue="">
                  <option value="">Subject (optional)</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <textarea name="summary" rows={2} placeholder="Summary" className="field-input" />
                <label className="flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#334155]">
                  <input type="checkbox" name="is_published" className="h-4 w-4 accent-[#10121C]" /> Publish
                </label>
                <button type="submit" className="bg-gradient-cta pressable inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white">
                  <Plus className="h-4 w-4" aria-hidden="true" /> Create Bank
                </button>
              </form>
              <div className="glass overflow-hidden rounded-3xl xl:col-span-8">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#10121C]/8 bg-white/60 text-[11px] font-bold tracking-wider text-[#5B6476] uppercase">
                    <tr>
                      <th className="px-5 py-3">Question Bank</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#10121C]/8">
                    {filterRecords(banks).length === 0 ? (
                      <tr><td colSpan={3} className="px-5 py-10 text-center text-sm text-[#5B6476]">No question banks yet.</td></tr>
                    ) : (
                      filterRecords(banks).map((b) => (
                        <tr key={b.id} className="hover:bg-white/50">
                          <td className="px-5 py-3.5">
                            <p className="font-bold text-[#10121C]">{b.title}</p>
                            <p className="text-xs text-[#5B6476]">{b.exam_tag} · {b.difficulty} · {b.question_count} questions</p>
                          </td>
                          <td className="px-4 py-3.5"><StatusPill label={b.is_published ? 'Published' : 'Draft'} tone={b.is_published ? 'mint' : 'amber'} /></td>
                          <td className="px-5 py-3.5">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "question-banks", record: { ...b } })}>Edit</button>
<button type="button" onClick={() => void openBankQuestions(b)} className="pressable min-h-[40px] rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#10121C]">Questions</button>
                              <button type="button" onClick={() => adminApi.toggleQuestionBankPublish(b.id, !b.is_published).then(() => { flash('Updated.'); void refreshAll() }).catch(showError)} className="pressable min-h-[40px] rounded-full bg-[#10121C] px-3.5 py-1.5 text-xs font-bold text-white">{b.is_published ? 'Unpublish' : 'Publish'}</button>
                              <button type="button" aria-label={`Delete ${b.title}`} onClick={() => requestDelete('Delete Question Bank', `Delete "${b.title}" and all its questions?`, () => adminApi.deleteQuestionBank(b.id))} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700"><Trash2 className="h-4 w-4" /></button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'important' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={handleCreateImportant} className="glass self-start space-y-3 rounded-3xl p-5 xl:col-span-4">
                <h2 className="text-base font-extrabold text-[#10121C]">Add Important Question</h2>
                <input name="topic" required placeholder="Unit / Topic" className="field-input" />
                <textarea name="question" required rows={2} placeholder="Question prompt" className="field-input" />
                <textarea name="answer_outline" rows={2} placeholder="Answer outline" className="field-input" />
                <select name="priority" className="field-input" defaultValue="High">
                  <option value="Must Revise">Must Revise</option>
                  <option value="High">High</option>
                  <option value="Concept Core">Concept Core</option>
                </select>
                <input name="marks_label" placeholder="Marks label" className="field-input" />
                <label className="flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#334155]">
                  <input type="checkbox" name="is_published" className="h-4 w-4 accent-[#10121C]" /> Publish
                </label>
                <button type="submit" className="bg-gradient-cta pressable min-h-[48px] w-full rounded-2xl px-4 py-3 text-sm font-bold text-white">Save Prompt</button>
              </form>
              <div className="space-y-3 xl:col-span-8">
                {filterRecords(importantQs).length === 0 ? (
                  <div className="glass rounded-3xl p-10 text-center text-sm text-[#5B6476]">No important questions saved yet.</div>
                ) : (
                  filterRecords(importantQs).map((iq) => (
                    <div key={iq.id} className="glass flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-bold text-[#10121C]">{iq.question}</p>
                        <p className="text-xs text-[#5B6476]">{iq.topic} · {iq.priority}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "important-questions", record: { ...iq } })}>Edit</button>
<button type="button" onClick={() => adminApi.toggleImportantPublish(iq.id, !iq.is_published).then(() => { flash('Updated.'); void refreshAll() }).catch(showError)} className="pressable min-h-[40px] rounded-full bg-[#10121C] px-3.5 py-1.5 text-xs font-bold text-white">{iq.is_published ? 'Unpublish' : 'Publish'}</button>
                        <button type="button" aria-label={`Delete ${iq.topic}`} onClick={() => requestDelete('Delete Question', `Delete "${iq.topic}"?`, () => adminApi.deleteImportantQuestion(iq.id))} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'taxonomy' && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="glass rounded-3xl p-5">
                <h2 className="text-base font-extrabold text-[#10121C]">Categories</h2>
                <form onSubmit={handleCreateCategory} className="mt-3 flex gap-2">
                  <input name="name" required placeholder="Category name" className="field-input" />
                  <button type="submit" className="pressable min-h-[44px] shrink-0 rounded-2xl bg-[#10121C] px-4 py-2 text-xs font-bold text-white">Add</button>
                </form>
                <ul className="mt-4 space-y-2">
                  {filterRecords(categories).map((c) => (
                    <li key={c.id} className="flex items-center justify-between rounded-xl bg-white/75 px-3.5 py-2.5 text-sm">
                      <span className="font-semibold text-[#10121C]">{c.name}</span>
                      <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "categories", record: { ...c } })}>Edit</button>
<button type="button" aria-label={`Delete ${c.name}`} onClick={() => requestDelete('Delete Category', `Remove category "${c.name}"?`, () => adminApi.deleteCategory(c.id))} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="glass rounded-3xl p-5">
                <h2 className="text-base font-extrabold text-[#10121C]">Subjects</h2>
                <form onSubmit={handleCreateSubject} className="mt-3 flex gap-2">
                  <input name="name" required placeholder="Subject name" className="field-input" />
                  <button type="submit" className="pressable min-h-[44px] shrink-0 rounded-2xl bg-[#10121C] px-4 py-2 text-xs font-bold text-white">Add</button>
                </form>
                <ul className="mt-4 space-y-2">
                  {filterRecords(subjects).map((s) => (
                    <li key={s.id} className="flex items-center justify-between rounded-xl bg-white/75 px-3.5 py-2.5 text-sm">
                      <span className="font-semibold text-[#10121C]">{s.name}</span>
                      <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "subjects", record: { ...s } })}>Edit</button>
<button type="button" aria-label={`Delete ${s.name}`} onClick={() => requestDelete('Delete Subject', `Remove subject "${s.name}"?`, () => adminApi.deleteSubject(s.id))} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === 'reels' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={handleCreateReel} className="glass self-start space-y-3 rounded-3xl p-5 xl:col-span-4">
                <h2 className="text-base font-extrabold text-[#10121C]">Add Reel or YouTube Video</h2>
                <input name="title" required placeholder="Title" className="field-input" />
                <input name="instagram_url" required placeholder="Instagram Reel or YouTube URL" className="field-input" />
                <ImagePicker key={imageVersion} name="thumbnail_url" />
                <select name="category_label" className="field-input" defaultValue="Lifestyle">
                  <option value="Lifestyle">Lifestyle</option>
                  <option value="Local Business">Local Business</option>
                  <option value="Food">Food</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Education">Education</option>
                </select>
                <input name="duration_label" defaultValue="Instagram Reel" placeholder="Platform label / duration" className="field-input" />
                <textarea name="caption" rows={2} placeholder="Caption" className="field-input" />
                <label className="flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#334155]">
                  <input type="checkbox" name="is_published" className="h-4 w-4 accent-[#10121C]" /> Publish
                </label>
                <button type="submit" className="bg-gradient-cta pressable min-h-[48px] w-full rounded-2xl px-4 py-3 text-sm font-bold text-white">Save Media</button>
              </form>
              <div className="space-y-3 xl:col-span-8">
                {filterRecords(reels).length === 0 ? (
                  <div className="glass rounded-3xl p-10 text-center text-sm text-[#5B6476]">No custom reels or videos added yet.</div>
                ) : (
                  filterRecords(reels).map((r) => (
                    <div key={r.id} className="glass flex items-center justify-between gap-3 rounded-3xl p-4">
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#10121C]">{r.title}</p>
                        <p className="text-xs text-[#5B6476]">{r.category_label} · {r.duration_label}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "reels", record: { ...r } })}>Edit</button>
<button type="button" onClick={() => adminApi.toggleReelPublish(r.id, !r.is_published).then(() => { flash('Updated.'); void refreshAll() }).catch(showError)} className="pressable min-h-[40px] rounded-full bg-[#10121C] px-3.5 py-1.5 text-xs font-bold text-white">{r.is_published ? 'Unpublish' : 'Publish'}</button>
                        <button type="button" aria-label={`Delete ${r.title}`} onClick={() => requestDelete('Delete Reel', `Remove "${r.title}"?`, () => adminApi.deleteReel(r.id))} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'milestones' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={handleAddMilestone} className="glass self-start space-y-3 rounded-3xl p-5 xl:col-span-4">
                <h2 className="text-base font-extrabold text-[#10121C]">Add Timeline Milestone</h2>
                <input name="year" required placeholder="Year or label (e.g. 2026)" className="field-input" />
                <input name="title" required placeholder="Milestone title" className="field-input" />
                <input name="summary" required placeholder="Short summary" className="field-input" />
                <textarea name="details" rows={2} required placeholder="Expanded description" className="field-input" />
                <input name="linkUrl" placeholder="YouTube or Instagram URL (optional)" className="field-input" />
                <input name="linkLabel" placeholder="Link label (optional)" className="field-input" />
                <ImagePicker key={imageVersion} name="thumbnailUrl" />
                <input name="verificationNote" placeholder="Pending note if date unverified" className="field-input" />
                <select name="accent" className="field-input" defaultValue="mint">
                  <option value="mint">Mint</option>
                  <option value="sky">Sky Blue</option>
                  <option value="violet">Violet</option>
                  <option value="orange">Coral Orange</option>
                </select>
                <label className="flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#334155]">
                  <input type="checkbox" name="published" defaultChecked className="h-4 w-4 accent-[#10121C]" /> Publish on About page
                </label>
                <button type="submit" className="bg-gradient-cta pressable min-h-[48px] w-full rounded-2xl px-4 py-3 text-sm font-bold text-white">Add Milestone</button>
              </form>
              <div className="space-y-3 xl:col-span-8">
                {filterRecords(milestones).map((m) => (
                  <div key={m.id} className="glass flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill label={m.year} tone={m.accent} />
                        {m.published === false && <StatusPill label="Unpublished" tone="amber" />}
                      </div>
                      <p className="mt-1 font-bold text-[#10121C]">{m.title}</p>
                      <p className="text-xs text-[#5B6476]">{m.summary}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "milestones", record: { ...m } })}>Edit</button>
                      <button type="button" disabled={saving || milestones[0] === m} aria-label="Move earlier" className="p-2 disabled:opacity-30" onClick={() => moveMilestone(m, -1)}>?</button>
                      <button type="button" disabled={saving || milestones.at(-1) === m} aria-label="Move later" className="p-2 disabled:opacity-30" onClick={() => moveMilestone(m, 1)}>?</button>
<button
                        type="button"
                        onClick={() => {
                          const next = milestones.map((item) =>
                            item.id === m.id ? { ...item, published: item.published === false } : item,
                          )
                          void persistProfileSettings(teamMembers, next, 'Milestone visibility updated.')
                            .then(() => setMilestones(next))
                            .catch(showError)
                        }}
                        className="pressable min-h-[40px] rounded-full bg-[#10121C] px-3.5 py-1.5 text-xs font-bold text-white"
                      >
                        {m.published === false ? 'Publish' : 'Hide'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${m.title}`}
                        onClick={() =>
                          requestDelete('Remove Milestone', `Remove "${m.title}" from timeline?`, async () => {
                            const next = milestones.filter((item) => item.id !== m.id)
                            await persistProfileSettings(teamMembers, next, 'Milestone removed.')
                            setMilestones(next)
                          })
                        }
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'team' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={handleAddTeamMember} className="glass self-start space-y-3 rounded-3xl p-5 xl:col-span-4">
                <h2 className="text-base font-extrabold text-[#10121C]">Add Confirmed Team Member</h2>
                <input name="name" required placeholder="Full name" className="field-input" />
                <input name="role" required placeholder="Confirmed role" className="field-input" />
                <textarea name="bio" required rows={2} placeholder="Short description" className="field-input" />
                <ImagePicker key={imageVersion} name="photoUrl" />
                <input name="socialUrl" placeholder="Social profile URL (optional)" className="field-input" />
                <button type="submit" className="bg-gradient-cta pressable min-h-[48px] w-full rounded-2xl px-4 py-3 text-sm font-bold text-white">Add Team Member</button>
              </form>
              <div className="space-y-3 xl:col-span-8">
                {filterRecords(teamMembers).length === 0 ? (
                  <div className="glass rounded-3xl p-10 text-center text-sm text-[#5B6476]">
                    No confirmed team members added yet. Do not add fictional profiles.
                  </div>
                ) : (
                  filterRecords(teamMembers).map((member) => (
                    <div key={member.id} className="glass flex items-center justify-between gap-3 rounded-3xl p-4">
                      <div>
                        <p className="font-bold text-[#10121C]">{member.name}</p>
                        <p className="text-xs font-semibold text-[#057A57]">{member.role}</p>
                        <p className="mt-1 text-xs text-[#5B6476]">{member.bio}</p>
                      </div>
                      <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "team", record: { ...member } })}>Edit</button>
<button
                        type="button"
                        aria-label={`Remove ${member.name}`}
                        onClick={() =>
                          requestDelete('Remove Team Member', `Remove "${member.name}" from About page?`, async () => {
                            const next = teamMembers.filter((m) => m.id !== member.id)
                            await persistProfileSettings(next, milestones, 'Team member removed.')
                            setTeamMembers(next)
                          })
                        }
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'promotions' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={handleCreatePromo} className="glass self-start space-y-3 rounded-3xl p-5 xl:col-span-4">
                <h2 className="text-base font-extrabold text-[#10121C]">Add Confirmed Collaboration</h2>
                <input name="brand_name" required placeholder="Brand name" className="field-input" />
                <input name="offer_title" required placeholder="Campaign title" className="field-input" />
                <select name="tier" className="field-input" defaultValue="Partner">
                  <option value="Featured">Featured</option>
                  <option value="Partner">Partner</option>
                  <option value="Sponsored">Sponsored</option>
                </select>
                <input name="external_url" placeholder="Campaign link (optional)" className="field-input" />
                <textarea name="description" rows={2} placeholder="Approved description" className="field-input" />
                <label className="flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#334155]">
                  <input type="checkbox" name="is_published" className="h-4 w-4 accent-[#10121C]" /> Publish
                </label>
                <button type="submit" className="bg-gradient-cta pressable min-h-[48px] w-full rounded-2xl px-4 py-3 text-sm font-bold text-white">Save Collaboration</button>
              </form>
              <div className="space-y-3 xl:col-span-8">
                {filterRecords(promotions).length === 0 ? (
                  <div className="glass rounded-3xl p-10 text-center text-sm text-[#5B6476]">No confirmed collaborations added yet.</div>
                ) : (
                  filterRecords(promotions).map((p) => (
                    <div key={p.id} className="glass flex items-center justify-between gap-3 rounded-3xl p-4">
                      <div>
                        <p className="font-bold text-[#10121C]">{p.offer_title}</p>
                        <p className="text-xs text-[#5B6476]">{p.brand_name} · {p.tier}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "promotions", record: { ...p } })}>Edit</button>
<button type="button" onClick={() => adminApi.togglePromotionPublish(p.id, !p.is_published).then(() => { flash('Updated.'); void refreshAll() }).catch(showError)} className="pressable min-h-[40px] rounded-full bg-[#10121C] px-3.5 py-1.5 text-xs font-bold text-white">{p.is_published ? 'Unpublish' : 'Publish'}</button>
                        <button type="button" aria-label={`Delete ${p.offer_title}`} onClick={() => requestDelete('Delete Collaboration', `Remove "${p.offer_title}"?`, () => adminApi.deletePromotion(p.id))} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'announcements' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={handleCreateAnnouncement} className="glass self-start space-y-3 rounded-3xl p-5 xl:col-span-4">
                <h2 className="text-base font-extrabold text-[#10121C]">Post Announcement</h2>
                <input name="title" required placeholder="Headline" className="field-input" />
                <input name="badge_label" defaultValue="Update" placeholder="Badge label" className="field-input" />
                <textarea name="body" rows={2} placeholder="Message" className="field-input" />
                <div className="flex gap-4">
                  <label className="flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#334155]"><input type="checkbox" name="is_pinned" className="h-4 w-4 accent-[#10121C]" /> Pin</label>
                  <label className="flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#334155]"><input type="checkbox" name="is_published" className="h-4 w-4 accent-[#10121C]" /> Publish</label>
                </div>
                <button type="submit" className="bg-gradient-cta pressable min-h-[48px] w-full rounded-2xl px-4 py-3 text-sm font-bold text-white">Post Notice</button>
              </form>
              <div className="space-y-3 xl:col-span-8">
                {filterRecords(announcements).length === 0 ? (
                  <div className="glass rounded-3xl p-10 text-center text-sm text-[#5B6476]">No announcements posted yet.</div>
                ) : (
                  filterRecords(announcements).map((a) => (
                    <div key={a.id} className="glass flex items-center justify-between gap-3 rounded-3xl p-4">
                      <div>
                        <p className="font-bold text-[#10121C]">{a.title}</p>
                        <p className="text-xs text-[#5B6476]">{a.badge_label} {a.is_pinned ? '· Pinned' : ''}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "announcements", record: { ...a } })}>Edit</button>
<button type="button" onClick={() => adminApi.toggleAnnouncementPublish(a.id, !a.is_published).then(() => { flash('Updated.'); void refreshAll() }).catch(showError)} className="pressable min-h-[40px] rounded-full bg-[#10121C] px-3.5 py-1.5 text-xs font-bold text-white">{a.is_published ? 'Unpublish' : 'Publish'}</button>
                        <button type="button" aria-label={`Delete ${a.title}`} onClick={() => requestDelete('Delete Announcement', `Remove "${a.title}"?`, () => adminApi.deleteAnnouncement(a.id))} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'enquiries' && (
            <div className="space-y-3">
              {filterRecords(enquiries).length === 0 ? (
                <div className="glass rounded-3xl p-10 text-center text-sm text-[#5B6476]">No enquiries received yet.</div>
              ) : (
                filterRecords(enquiries).map((enq) => (
                  <div key={enq.id} className="glass rounded-3xl p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-[#10121C]">{enq.name}</p>
                          <StatusPill label={enq.status.replace('_', ' ')} tone={ENQUIRY_TONE[enq.status]} />
                        </div>
                        <p className="text-xs text-[#5B6476]">{enq.email} · {enq.reference_id} · {enq.inquiry_type}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Status for ${enq.name}`}
                          value={enq.status}
                          onChange={(e) =>
                            adminApi.updateEnquiry(enq.id, { status: e.target.value }).then(() => { flash('Status updated.'); void refreshAll() }).catch(showError)
                          }
                          className="min-h-[40px] rounded-full border border-[#10121C]/12 bg-white px-3.5 py-1.5 text-xs font-bold text-[#10121C]"
                        >
                          <option value="new">New</option>
                          <option value="in_review">In Review</option>
                          <option value="replied">Replied</option>
                          <option value="archived">Archived</option>
                        </select>
                        <button type="button" aria-label={`Delete enquiry ${enq.reference_id}`} onClick={() => requestDelete('Delete Enquiry', `Delete enquiry ${enq.reference_id} from ${enq.name}?`, () => adminApi.deleteEnquiry(enq.id))} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-sm text-[#334155]">{enq.message}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="glass max-w-2xl space-y-4 rounded-3xl p-6">
              <h2 className="text-lg font-extrabold text-[#10121C]">Profile, Social Links &amp; Statistics</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} placeholder="Display Name" className="field-input" />
                <input value={profileForm.handle} onChange={(e) => setProfileForm({ ...profileForm, handle: e.target.value })} placeholder="@handle" className="field-input" />
                <input value={profileForm.roles} onChange={(e) => setProfileForm({ ...profileForm, roles: e.target.value })} placeholder="Roles" className="field-input sm:col-span-2" />
                <input value={profileForm.instagram_url} onChange={(e) => setProfileForm({ ...profileForm, instagram_url: e.target.value })} placeholder="Instagram URL" className="field-input" />
                <input value={profileForm.youtube_url} onChange={(e) => setProfileForm({ ...profileForm, youtube_url: e.target.value })} placeholder="YouTube URL" className="field-input" />
                <input value={profileForm.whatsapp_url} onChange={(e) => setProfileForm({ ...profileForm, whatsapp_url: e.target.value })} placeholder="Official WhatsApp URL (leave empty to hide)" className="field-input sm:col-span-2" />
                <div className="sm:col-span-2"><ImagePicker key={profileForm.portrait_url} name="portrait_url" initial={profileForm.portrait_url} /></div>
                <input value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} placeholder="Business email" className="field-input" />
                <input value={profileForm.location_label} onChange={(e) => setProfileForm({ ...profileForm, location_label: e.target.value })} placeholder="Location" className="field-input" />
              </div>
              <input value={profileForm.tagline} onChange={(e) => setProfileForm({ ...profileForm, tagline: e.target.value })} placeholder="Tagline" className="field-input" />
              <textarea rows={3} value={profileForm.bio_summary} onChange={(e) => setProfileForm({ ...profileForm, bio_summary: e.target.value })} placeholder="Hero bio summary" className="field-input" />
              <div className="border-t border-[#10121C]/10 pt-4">
                <p className="mb-3 text-xs font-bold tracking-wider text-[#5B21B6] uppercase">Verified Social Statistics</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input value={profileForm.instagram_followers} onChange={(e) => setProfileForm({ ...profileForm, instagram_followers: e.target.value })} placeholder="Instagram followers" className="field-input" />
                  <input value={profileForm.youtube_subscribers} onChange={(e) => setProfileForm({ ...profileForm, youtube_subscribers: e.target.value })} placeholder="YouTube subscribers" className="field-input" />
                  <input type="number" min={0} value={profileForm.youtube_uploads} onChange={(e) => setProfileForm({ ...profileForm, youtube_uploads: e.target.value })} placeholder="YouTube uploads" className="field-input" />
                  <input value={profileForm.stats_observed_label} onChange={(e) => setProfileForm({ ...profileForm, stats_observed_label: e.target.value })} placeholder="Observation date" className="field-input" />
                </div>
              </div>
              <button type="submit" className="bg-gradient-cta pressable min-h-[48px] rounded-2xl px-6 py-3 text-sm font-bold text-white">Save Profile &amp; Statistics</button>
            </form>
          )}
        </div>
      </div>

      <GlassModal open={Boolean(activeBank)} title={activeBank ? `Questions — ${activeBank.title}` : 'Questions'} onClose={() => setActiveBank(null)}>
        <form onSubmit={handleAddQuestion} className="space-y-3 border-b border-[#10121C]/10 pb-4">
          <textarea required rows={2} value={newQPrompt} onChange={(e) => setNewQPrompt(e.target.value)} placeholder="Question prompt" className="field-input" />
          <div className="flex gap-2">
            <input value={newQAnswer} onChange={(e) => setNewQAnswer(e.target.value)} placeholder="Answer / key" className="field-input" />
            <input type="number" min={1} max={100} value={newQMarks} onChange={(e) => setNewQMarks(Number(e.target.value) || 1)} className="field-input w-24" />
          </div>
          <button type="submit" className="bg-gradient-cta pressable min-h-[44px] rounded-xl px-4 py-2 text-xs font-bold text-white">Add Question</button>
        </form>
        <div className="mt-4 space-y-2.5">
          {bankQuestions.length === 0 ? (
            <p className="text-xs text-[#5B6476]">No questions in this bank yet.</p>
          ) : (
            bankQuestions.map((q) => (
              <div key={q.id} className="flex items-start justify-between gap-3 rounded-2xl border border-[#10121C]/8 bg-white/80 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#10121C]">{q.prompt}</p>
                  <p className="mt-1 text-xs text-[#5B6476]">Answer: {q.correct_answer || '—'} · {q.marks} marks</p>
                </div>
                <button type="button" className="glass-pill min-h-10 rounded-full px-3 text-xs font-bold" onClick={() => setEditor({ resource: "questions", record: { ...q } })}>Edit</button>
<button
                  type="button"
                  aria-label={`Delete question ${q.id}`}
                  onClick={() =>
                    requestDelete('Delete Question', 'Remove this question from the bank?', async () => {
                      await adminApi.deleteQuestion(q.id)
                      if (activeBank) setBankQuestions(await adminApi.listQuestions(activeBank.id))
                    })
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </GlassModal>

      <GlassModal open={Boolean(editor)} title="Edit record" onClose={() => { if (!saving) setEditor(null) }}>
        {editor && (
          <form onSubmit={saveEdit} className="space-y-4">
            <fieldset disabled={saving} className="space-y-3">
              {EDIT_FIELDS[editor.resource].split(' ').map(key => {
                const value = String(editor.record[key] ?? '')
                const label = key.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2')
                if (['thumbnail_url', 'thumbnailUrl', 'photoUrl'].includes(key)) {
                  return <ImagePicker key={key} name={key} initial={value} />
                }
                const options = FIELD_OPTIONS[key]
                const choices = key === 'category_id' ? categories : subjects
                return (
                  <label key={key} className="block text-sm font-semibold capitalize">
                    {label}
                    {key.startsWith('is_') || key === 'published' ? (
                      <input className="ml-3 h-4 w-4" type="checkbox" name={key} defaultChecked={editor.record[key] !== false} />
                    ) : key.endsWith('_id') ? (
                      <select name={key} defaultValue={value} className="field-input">
                        <option value="">None</option>
                        {choices.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
                      </select>
                    ) : options ? (
                      <select name={key} defaultValue={value} className="field-input">
                        {options.map(option => <option key={option}>{option}</option>)}
                      </select>
                    ) : ['description', 'body', 'caption', 'details', 'bio', 'question', 'prompt', 'answer_outline', 'explanation', 'summary'].includes(key) ? (
                      <textarea name={key} rows={3} defaultValue={value} className="field-input" required={['question', 'prompt', 'bio', 'details'].includes(key)} />
                    ) : (
                      <input name={key} defaultValue={value} className="field-input"
                        type={/url$/i.test(key) ? 'url' : ['marks', 'order_index', 'sort_order'].includes(key) ? 'number' : 'text'}
                        required={['title', 'name', 'year', 'role', 'topic', 'brand_name', 'offer_title', 'instagram_url', 'marks'].includes(key)}
                        min={key === 'marks' ? 1 : key === 'order_index' ? 0 : undefined} max={key === 'marks' ? 100 : undefined} />
                    )}
                  </label>
                )
              })}
            </fieldset>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button disabled={saving} className="bg-gradient-cta w-full rounded-xl p-3 font-bold text-white">{saving ? 'Saving?' : 'Save changes'}</button>
          </form>
        )}
      </GlassModal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.title ?? 'Confirm delete'}
        description={pendingDelete?.description ?? ''}
        onConfirm={() => void executeDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
