import React, { useEffect, useState, useCallback } from 'react'
import { useApi } from '../hooks/useApi'

/** Badge colour based on company type */
function TypeBadge({ type }) {
  const cls = {
    product: 'badge-product',
    service: 'badge-service',
    startup: 'badge-startup',
  }[type?.toLowerCase()] || 'badge-unknown'
  return <span className={cls}>{type || 'unknown'}</span>
}

/** Modal with full company details + placement history */
function CompanyModal({ company, onClose }) {
  const { request, loading } = useApi()
  const [history, setHistory] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    request(`/api/companies/${company.id}/history`)
      .then(setHistory)
      .catch((e) => setErr(e.message))
  }, [company.id])

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-xl font-bold">{company.name}</h2>
            <div className="flex gap-2 mt-1">
              <TypeBadge type={company.type} />
              {company.location && (
                <span className="text-xs text-gray-500">{company.location}</span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {/* Basic info */}
        <div className="grid grid-cols-2 gap-4 mb-5">
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-500">Avg Salary</p>
            <p className="text-lg font-bold text-green-700">₹{company.avg_salary_lpa || '—'}L</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-500">Placement Rate</p>
            <p className="text-lg font-bold text-blue-700">{company.placement_rate || '—'}%</p>
          </div>
        </div>

        {loading && <p className="text-sm text-gray-400 text-center py-4">Loading history…</p>}
        {err && <p className="text-sm text-red-500">{err}</p>}

        {history && (
          <>
            {/* Placement stats */}
            <div className="mb-5">
              <h3 className="font-semibold text-gray-700 mb-2">Placement Stats</h3>
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                {[
                  ['Reports', history.placement_stats?.total_reports ?? 0],
                  ['Offer Rate', `${history.placement_stats?.offer_rate ?? 0}%`],
                  ['Avg CGPA', history.placement_stats?.avg_cgpa_cutoff ?? '—'],
                ].map(([label, val]) => (
                  <div key={label} className="bg-gray-50 rounded-lg p-2">
                    <p className="font-bold text-gray-800">{val}</p>
                    <p className="text-gray-400 text-xs">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Top questions */}
            {history.common_questions?.length > 0 && (
              <div>
                <h3 className="font-semibold text-gray-700 mb-2">Frequently Asked Questions</h3>
                <ul className="space-y-2">
                  {history.common_questions.map((q) => (
                    <li key={q.id} className="bg-gray-50 rounded-lg p-3 text-sm">
                      <p className="text-gray-800">{q.question_text}</p>
                      <div className="flex gap-2 mt-1">
                        {q.round_type && (
                          <span className="text-xs text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                            {q.round_type}
                          </span>
                        )}
                        <span className="text-xs text-gray-400">Difficulty: {q.difficulty}/5</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {company.website && (
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center mt-5 text-blue-600 text-sm hover:underline"
          >
            Visit website →
          </a>
        )}
      </div>
    </div>
  )
}

export default function CompaniesPage() {
  const { request, loading } = useApi()
  const [companies, setCompanies] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [fetchError, setFetchError] = useState('')

  const fetchCompanies = useCallback(() => {
    const endpoint = search
      ? `/api/companies?search=${encodeURIComponent(search)}`
      : '/api/companies'
    request(endpoint)
      .then((data) => setCompanies(Array.isArray(data) ? data : []))
      .catch((e) => setFetchError(e.message))
  }, [search])

  // Debounce search
  useEffect(() => {
    const t = setTimeout(fetchCompanies, 300)
    return () => clearTimeout(t)
  }, [fetchCompanies])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Company Intelligence Hub</h1>
        <span className="text-sm text-gray-400">{companies.length} companies</span>
      </div>

      {/* Search */}
      <div className="mb-6 relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        <input
          type="text"
          placeholder="Search companies…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field pl-9"
        />
      </div>

      {fetchError && (
        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg mb-4">{fetchError}</div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : companies.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">🏢</p>
          <p>No companies found{search ? ` for "${search}"` : ''}.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {companies.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelected(c)}
              className="card text-left hover:shadow-md hover:border-blue-200 transition-all duration-150 cursor-pointer"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-gray-900 text-base leading-snug">{c.name}</h3>
                <TypeBadge type={c.type} />
              </div>
              {c.location && (
                <p className="text-xs text-gray-400 mb-3">📍 {c.location}</p>
              )}
              <div className="flex gap-4">
                <div>
                  <p className="text-xs text-gray-500">Avg Salary</p>
                  <p className="font-bold text-green-600">₹{c.avg_salary_lpa || '—'}L</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Placement</p>
                  <p className="font-bold text-blue-600">{c.placement_rate || '—'}%</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <CompanyModal company={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
