import React, { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import { useAuth } from '../context/AuthContext'

function StatCard({ label, value, sub, color = 'blue' }) {
  const colors = {
    blue:   'bg-blue-50 text-blue-700',
    green:  'bg-emerald-50 text-emerald-700',
    purple: 'bg-purple-50 text-purple-700',
    orange: 'bg-orange-50 text-orange-700',
  }
  return (
    <div className="card">
      <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl mb-3 text-lg ${colors[color]}`}>
        {color === 'blue' ? '🏢' : color === 'green' ? '💰' : color === 'purple' ? '🤖' : '📈'}
      </div>
      <p className="text-2xl font-extrabold text-slate-900">{value ?? '—'}</p>
      <p className="text-sm font-medium text-slate-600 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  )
}

const QUICK_ACTIONS = [
  { to: '/submit-report', icon: '📝', label: 'Submit Report', desc: 'Share your experience' },
  { to: '/interview',     icon: '🤖', label: 'Mock Interview', desc: 'Practice with AI' },
  { to: '/prep-plan',     icon: '🗺️', label: 'Prep Plan', desc: 'Get your roadmap' },
  { to: '/companies',     icon: '🏢', label: 'Companies', desc: 'Browse intelligence' },
]

export default function DashboardPage() {
  const { request } = useApi()
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const fetched = useRef(false)

  useEffect(() => {
    if (fetched.current) return
    fetched.current = true
    setLoading(true)
    request('/api/analytics/dashboard')
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, []) // eslint-disable-line

  const firstName = user?.email?.split('@')[0] || 'there'

  if (loading) return (
    <div className="page flex items-center justify-center h-64">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-slate-400 text-sm">Loading your dashboard…</p>
      </div>
    </div>
  )

  return (
    <div className="page">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Good morning, {firstName} 👋</h1>
          <p className="text-slate-500 text-sm mt-1">Here's your placement intelligence overview.</p>
        </div>
        <Link to="/submit-report" className="btn-primary btn-sm">
          + Submit Report
        </Link>
      </div>

      {error && <div className="alert-error mb-6">{error}</div>}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Companies Visited"  value={data?.companies_visited} color="blue" sub="at your college" />
        <StatCard label="Avg Salary"         value={data?.avg_salary ? `₹${data.avg_salary}L` : null} color="green" sub="LPA average" />
        <StatCard label="Mock Interviews"    value={data?.mock_interviews ?? 0} color="purple" sub="sessions done" />
        <StatCard label="Prep Progress"      value={data?.prep_progress ? `${data.prep_progress}%` : '0%'} color="orange" sub="of current plan" />
      </div>

      {/* Lists */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="section-title">Top Companies at Your College</h2>
            <Link to="/companies" className="text-xs text-blue-600 font-medium hover:underline">See all →</Link>
          </div>
          {data?.recent_companies?.length > 0 ? (
            <ul className="space-y-1">
              {data.recent_companies.map((c, i) => (
                <li key={i} className="flex justify-between items-center py-2.5 border-b border-slate-50 last:border-0">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center text-xs font-bold text-slate-500">
                      {c.name[0]}
                    </div>
                    <span className="text-sm font-medium text-slate-700">{c.name}</span>
                  </div>
                  <span className="text-sm font-bold text-emerald-600">₹{c.salary}L</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center py-8">
              <p className="text-3xl mb-2">📊</p>
              <p className="text-sm text-slate-400">No data yet.</p>
              <Link to="/submit-report" className="text-xs text-blue-600 hover:underline mt-1 inline-block">Submit a report →</Link>
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="section-title">Top Companies by Placement Rate</h2>
          </div>
          {data?.target_companies?.length > 0 ? (
            <ul className="space-y-1">
              {data.target_companies.map((c, i) => (
                <li key={i} className="flex justify-between items-center py-2.5 border-b border-slate-50 last:border-0">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 bg-blue-50 rounded-lg flex items-center justify-center text-xs font-bold text-blue-500">{i + 1}</div>
                    <span className="text-sm font-medium text-slate-700">{c.name}</span>
                  </div>
                  <span className="badge-blue">{c.placement_rate}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center py-8">
              <p className="text-3xl mb-2">🏢</p>
              <p className="text-sm text-slate-400">No company data yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="card">
        <h2 className="section-title mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {QUICK_ACTIONS.map(({ to, icon, label, desc }) => (
            <Link key={to} to={to}
              className="flex flex-col items-center gap-2 p-4 bg-slate-50 rounded-2xl
                         hover:bg-blue-50 hover:shadow-sm transition-all duration-150 group"
            >
              <span className="text-2xl group-hover:scale-110 transition-transform duration-150">{icon}</span>
              <span className="text-sm font-semibold text-slate-700 group-hover:text-blue-700">{label}</span>
              <span className="text-xs text-slate-400">{desc}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
