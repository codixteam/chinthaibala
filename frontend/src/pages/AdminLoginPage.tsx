import { AlertCircle, ArrowLeft, Lock } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BRAND_LOGO_URL } from '../data/siteData'
import { adminApi, AdminApiError } from '../services/adminApi'

export function AdminLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      await adminApi.login(email.trim(), password)
      navigate('/admin', { replace: true })
    } catch (err) {
      if (err instanceof AdminApiError && (err.isNetworkError || err.status === 503)) {
        setError(err.message)
      } else {
        setError(err instanceof Error ? err.message : 'Unable to sign in.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="studio relative mx-auto flex min-h-[100svh] items-center justify-center px-4 py-12">
      <div className="glass-strong glass-refract w-full max-w-md overflow-hidden rounded-[2rem] shadow-2xl shadow-[#10121C]/14">
        <div className="relative overflow-hidden bg-[#0E1019] px-7 py-6 text-white sm:px-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 86% 18%, rgba(22,217,160,0.34), transparent 48%), radial-gradient(circle at 12% 96%, rgba(124,58,237,0.45), transparent 52%)',
            }}
          />
          <div className="relative flex items-center gap-3.5">
            <img
              src={BRAND_LOGO_URL}
              alt="Chinthai Bala logo"
              width={48}
              height={48}
              className="h-12 w-12 rounded-full object-cover shadow-md ring-2 ring-[#16D9A0]/60"
            />
            <div>
              <h1 className="heading-tight text-2xl font-extrabold text-white">Content Studio</h1>
              <p className="inline-flex items-center gap-1 text-xs font-medium text-[#16D9A0]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Protected Admin Access
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-7 sm:p-8">
          <div>
            <label htmlFor="admin-email" className="block text-sm font-semibold text-[#10121C]">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@yourdomain.com"
              className="field-input mt-1.5 min-h-[46px]"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-sm font-semibold text-[#10121C]">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              className="field-input mt-1.5 min-h-[46px]"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="bg-gradient-cta pressable min-h-[48px] w-full rounded-2xl px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/18 disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div className="flex items-center justify-between border-t border-[#10121C]/8 bg-[#F8FAFC]/75 px-7 py-4 text-xs sm:px-8">
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 font-semibold text-[#475569] hover:text-[#10121C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Public site
          </Link>
          <span className="font-medium text-[#5B6476]">Server-verified login</span>
        </div>
      </div>
    </section>
  )
}
