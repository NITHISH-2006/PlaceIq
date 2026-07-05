import React, { useEffect, useState, useCallback } from 'react'
import { useApi } from '../hooks/useApi'

const TYPE_BADGE = { product: 'badge-blue', service: 'badge-green', startup: 'badge-purple', unknown: 'badge-gray' }

function CompanyModal({ company, onClose }) {
  const { request } = useApi()
  const [history, setHistory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  useEffect(() => {
    request(`/api/companies/${company.id}/history`)
      .then(h => { setHistory(h); setLoading(false) })
      .catch(e => { setErr(e.message); setLoading(false) })
  }, [company.id]) // eslint-disable-line

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[88vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex justify-between items-start">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">{company.name}</h2>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={TYPE_BADGE[company.type] || 'badge-gray'}>{company.type || 'unknown'}</span>
              {company.location && <span className="text-xs text-slate-400">📍 {company.location}</span>}
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost btn-sm text-slate-400 text-xl leading-none p-1">×</button>
        </div>

        <div className="p-6 space-y-6">
          {/* Salary + placement */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-emerald-50 rounded-2xl p-4 text-center">
              <p className="text-xs text-emerald-600 font-medium mb-1">Avg Salary</p>
              <p className="text-2xl font-extrabold text-emerald-700">₹{company.avg_salary_lpa || '—'}L</p>
            </div>
            <div className="bg-blue-50 rounded-2xl p-4 text-center">
              <p className="text-xs text-blue-600 font-medium mb-1">Offer Rate</p>
              <p className="text-2xl font-extrabold text-blue-700">{company.placement_rate || '—'}%</p>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center py-6">
              <div className="spinner text-blue-500" />
            </div>
          )}
          {err && <p className="alert-error">{err}</p>}

          {history && (
            <>
              {/* Stats row */}
              <div>
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wide mb-3">Placement Stats</h3>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['Reports', history.placement_stats?.total_reports ?? 0],
                    ['Avg CGPA', history.placement_stats?.avg_cgpa_cutoff ?? '—'],
                    ['Avg Rounds', history.placement_stats?.num_rounds ?? '—'],
                  ].map(([l, v]) => (
                    <div key={l} className="bg-slate-50 rounded-xl p-3 text-center">
                      <p className="text-lg font-extrabold text-slate-800">{v}</p>
                      <p className="text-xs text-slate-500">{l}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Salary distribution */}
              {history.salary_distribution?.min > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wide mb-3">Salary Range</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {[['Min', history.salary_distribution.min], ['Median', history.salary_distribution.median], ['Max', history.salary_distribution.max]].map(([l, v]) => (
                      <div key={l} className="bg-emerald-50 rounded-xl p-3 text-center">
                        <p className="text-base font-extrabold text-emerald-700">₹{v}L</p>
                        <p className="text-xs text-emerald-600">{l}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Questions */}
              {history.common_questions?.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wide mb-3">Frequently Asked ({history.common_questions.length})</h3>
                  <ul className="space-y-2">
                    {history.common_questions.map(q => (
                      <li key={q.id} className="bg-slate-50 rounded-xl p-3">
                        <p className="text-sm text-slate-700 leading-relaxed">{q.question_text}</p>
                        <div className="flex gap-2 mt-2">
                          {q.round_type && <span className="badge-blue">{q.round_type}</span>}
                          <span className="badge-gray">Difficulty {q.difficulty}/5</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {company.website && (
            <a href={company.website} target="_blank" rel="noopener noreferrer"
              className="block text-center text-sm text-blue-600 hover:underline">
              Visit website →
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CompaniesPage() {
  const { request } = useApi()
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')

  const fetch = useCallback(() => {
    setLoading(true)
    const ep = search ? `/api/companies?search=${encodeURIComponent(search)}` : '/api/companies'
    request(ep)
      .then(d => setCompanies(Array.isArray(d) ? d : []))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [search]) // eslint-disable-line

  useEffect(() => {
    const t = setTimeout(fetch, 300)
    return () => clearTimeout(t)
  }, [fetch])

  return (
    <div className="page">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Company Intelligence</h1>
          <p className="text-slate-500 text-sm mt-1">Browse placement data, salaries, and interview questions.</p>
        </div>
        <span className="text-sm text-slate-400 font-medium">{companies.length} companies</span>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search companies…" className="input pl-10" />
      </div>

      {error && <div className="alert-error mb-4">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : companies.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <p className="text-5xl mb-4">🏢</p>
          <p className="font-medium">No companies found{search ? ` for "${search}"` : ''}.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {companies.map(c => (
            <button key={c.id} onClick={() => setSelected(c)}
              className="card-hover text-left group"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-base font-bold text-slate-600">
                    {c.name[0]}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug group-hover:text-blue-700 transition-colors">{c.name}</h3>
                    {c.location && <p className="text-xs text-slate-400 mt-0.5">📍 {c.location}</p>}
                  </div>
                </div>
                <span className={TYPE_BADGE[c.type] || 'badge-gray'}>{c.type || 'unknown'}</span>
              </div>
              <div className="flex gap-4 pt-3 border-t border-slate-50">
                <div>
                  <p className="text-xs text-slate-400">Avg Salary</p>
                  <p className="text-sm font-bold text-emerald-600">₹{c.avg_salary_lpa || '—'}L</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Placement</p>
                  <p className="text-sm font-bold text-blue-600">{c.placement_rate || '—'}%</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && <CompanyModal company={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
