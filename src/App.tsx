import { Component, type ReactNode } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { useAuth } from './contexts/AuthContext'
import { AppLayout } from './components/layout/AppLayout'
import LandingPage from './pages/LandingPage'
import AuthPage from './pages/AuthPage'
import LogoutPage from './pages/LogoutPage'
import OverviewDashboard from './pages/OverviewDashboard'
import VillageDevelopment from './pages/VillageDevelopment'
import VillageComparison from './pages/VillageComparison'
import CitizenReporting from './pages/CitizenReporting'
import IssueManagement from './pages/IssueManagement'
import CommunityMap from './pages/CommunityMap'
import InterventionLab from './pages/InterventionLab'
import FAQPage from './pages/FAQPage'
import ReportsInsights from './pages/ReportsInsights'
import DataManagement from './pages/DataManagement'
import SettingsPage from './pages/SettingsPage'
import SurveyEntry from './pages/SurveyEntry'

// Guard: redirect to login if not authenticated
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen bg-ivory-cream flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-forest-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-500">Loading VillagePulse…</p>
      </div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

class GlobalErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false, message: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-ivory-cream flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-card max-w-md w-full p-6 text-center space-y-3">
            <h2 className="font-manrope font-bold text-xl text-forest-900">Something went wrong</h2>
            <p className="text-xs text-gray-500">{this.state.message || 'An unexpected rendering error occurred.'}</p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-primary text-xs px-4 py-2"
              >
                Reload Page
              </button>
              <a href="/dashboard" className="btn-secondary text-xs px-4 py-2">
                Back to Dashboard
              </a>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  return (
    <GlobalErrorBoundary>
    <MotionConfig reducedMotion="user">
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/logout" element={<LogoutPage />} />
      <Route path="/report" element={<CitizenReporting />} />

      {/* Protected — admin shell */}
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<OverviewDashboard />} />
        <Route path="/development" element={<VillageDevelopment />} />
        <Route path="/comparison" element={<VillageComparison />} />
        <Route path="/issues" element={<IssueManagement />} />
        <Route path="/map" element={<CommunityMap />} />
        <Route path="/intervention" element={<InterventionLab />} />
        <Route path="/faq" element={<FAQPage />} />
        <Route path="/reports" element={<ReportsInsights />} />
        <Route path="/data" element={<DataManagement />} />
        <Route path="/surveys/new" element={<SurveyEntry />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </MotionConfig>
    </GlobalErrorBoundary>
  )
}
