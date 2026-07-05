import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'

import HomePage        from './pages/HomePage'
import LoginPage       from './pages/LoginPage'
import RegisterPage    from './pages/RegisterPage'
import DashboardPage   from './pages/DashboardPage'
import CompaniesPage   from './pages/CompaniesPage'
import InterviewPage   from './pages/InterviewPage'
import ProfilePage     from './pages/ProfilePage'
import PrepPlanPage    from './pages/PrepPlanPage'
import SubmitReportPage from './pages/SubmitReportPage'
import Navbar          from './components/Navbar'

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return null
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return null
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children
}

export default function App() {
  const { loading } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400 text-sm font-medium tracking-wide">Loading PlaceIQ…</p>
        </div>
      </div>
    )
  }

  return (
    <Router>
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <Routes>
          <Route path="/"              element={<HomePage />} />
          <Route path="/login"         element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
          <Route path="/register"      element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
          <Route path="/dashboard"     element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/companies"     element={<ProtectedRoute><CompaniesPage /></ProtectedRoute>} />
          <Route path="/interview"     element={<ProtectedRoute><InterviewPage /></ProtectedRoute>} />
          <Route path="/profile"       element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/prep-plan"     element={<ProtectedRoute><PrepPlanPage /></ProtectedRoute>} />
          <Route path="/submit-report" element={<ProtectedRoute><SubmitReportPage /></ProtectedRoute>} />
          <Route path="*"              element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  )
}
