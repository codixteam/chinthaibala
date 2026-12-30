import { MotionConfig } from 'motion/react'
import { Component, type ErrorInfo, lazy, type ReactNode, Suspense } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AboutPage } from './pages/AboutPage'
import { AdminLoginPage } from './pages/AdminLoginPage'
import { ContactPage } from './pages/ContactPage'
import { HomePage } from './pages/HomePage'
import { ImportantQuestionsPage } from './pages/ImportantQuestionsPage'
import { PdfLibraryPage } from './pages/PdfLibraryPage'
import { PromotionsPage } from './pages/PromotionsPage'
import { QuestionBanksPage } from './pages/QuestionBanksPage'
import { ReelsPage } from './pages/ReelsPage'

const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((module) => ({ default: module.AdminDashboardPage })),
)

class RouteErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled cleanly in fallback UI without exposing internal stack traces.
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="mx-auto flex min-h-[100svh] max-w-lg items-center px-4 py-16">
          <div className="glass-strong w-full rounded-3xl p-7 text-center">
            <h1 className="heading-tight text-2xl font-extrabold text-[#10121C]">
              Content Studio couldn’t load
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              Please refresh the page or return to the public website.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="pressable min-h-[44px] rounded-full bg-[#10121C] px-5 py-2.5 text-xs font-bold text-white"
              >
                Reload
              </button>
              <Link
                to="/"
                className="glass-pill pressable inline-flex min-h-[44px] items-center rounded-full px-5 py-2.5 text-xs font-bold text-[#10121C]"
              >
                Back to site
              </Link>
            </div>
          </div>
        </section>
      )
    }
    return this.props.children
  }
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/question-banks" element={<QuestionBanksPage />} />
            <Route path="/important-questions" element={<ImportantQuestionsPage />} />
            <Route path="/pdf-library" element={<PdfLibraryPage />} />
            <Route path="/reels" element={<ReelsPage />} />
            <Route path="/promotions" element={<PromotionsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin"
              element={
                <RouteErrorBoundary>
                  <Suspense
                    fallback={
                      <section className="mx-auto flex min-h-[100svh] max-w-md items-center justify-center px-4">
                        <div className="glass-strong w-full rounded-3xl p-8 text-center">
                          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#7C3AED] border-t-transparent" />
                          <p role="status" className="mt-4 text-sm font-semibold text-[#10121C]">
                            Opening Content Studio…
                          </p>
                        </div>
                      </section>
                    }
                  >
                    <AdminDashboardPage />
                  </Suspense>
                </RouteErrorBoundary>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </MotionConfig>
  )
}

export default App
