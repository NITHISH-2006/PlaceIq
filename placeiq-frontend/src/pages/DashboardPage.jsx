import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import { useAuth } from '../hooks/useAuth'

function StatCard({ label, value, sub }) {
  return (
    <div className="card">
      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-3xl font-extrabold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

export default function DashboardPage() {
  const { request, loading } = useApi()
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [fetchError, setFetchError] = useState('')

  useEffect(() => {
    request('/api/analytics/dashboard')
      .then(setData)
      .catch((err) => setFetchError(err.message))
  }, [])

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Welcome banner */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back{user?.email ? `, ${user.email.split('@')[0]}` : ''}! 👋
        </h1>
        <p className="text-gray-500 mt-1">Here's what's happening with placements at your college.</p>
      </div>

      {fetchError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
          {fetchError}
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Companies Visited" value={data?.companies_visited ?? '—'} />
        <StatCard label="Avg Salary" value={data?.avg_salary ? `₹${data.avg_salary}L` : '—'} sub="LPA at your college" />
        <StatCard label="Mock Interviews" value={data?.mock_interviews ?? 0} sub="sessions completed" />
        <StatCard label="Prep Progress" value={data?.prep_progress ? `${data.prep_progress}%` : '—'} sub="of current plan" />
      </div>

      {/* Two-column section */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Recent companies */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-gray-900">Top Companies at Your College</h2>
            <Link to="/companies" className="text-sm text-blue-600 hover:underline">View all →</Link>
          </div>
          {data?.recent_companies?.length > 0 ? (
            <ul className="divide-y divide-gray-50">
              {data.recent_companies.map((c, i) => (
                <li key={i} className="py-2.5 flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-800">{c.name}</span>
                  <span className="text-sm text-green-600 font-semibold">₹{c.salary}L</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">No data yet — submit a placement report!</p>
          )}
        </div>

        {/* Target companies */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-gray-900">Top Companies by Placement Rate</h2>
          </div>
          {data?.target_companies?.length > 0 ? (
            <ul className="divide-y divide-gray-50">
              {data.target_companies.map((c, i) => (
                <li key={i} className="py-2.5 flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-800">{c.name}</span>
                  <span className="text-sm text-blue-600 font-semibold">{c.placement_rate}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">No company data available yet.</p>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/submit-report', icon: '📝', label: 'Submit Report' },
            { to: '/interview',     icon: '🤖', label: 'Mock Interview' },
            { to: '/prep-plan',     icon: '🗺️', label: 'Prep Plan' },
            { to: '/companies',     icon: '🏢', label: 'Browse Companies' },
          ].map(({ to, icon, label }) => (
            <Link
              key={to}
              to={to}
              className="flex flex-col items-center gap-2 p-4 bg-gray-50 rounded-xl
                         hover:bg-blue-50 hover:text-blue-700 transition-colors text-sm font-medium text-gray-700"
            >
              <span className="text-2xl">{icon}</span>
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
