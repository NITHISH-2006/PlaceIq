import React, { useState, useEffect, useRef } from 'react'
import { useApi } from '../hooks/useApi'

function WeekCard({ week }) {
  const [open, setOpen] = useState(week.week === 1)
  return (
    <div className="border border-slate-100 rounded-2xl overflow-hidden">
      <button onClick={() => setOpen(!open)}
        className="w-full flex justify-between items-center px-5 py-4 bg-white hover:bg-slate-50 transition-colors text-left">
        <div>
          <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Week {week.week}</span>
          <p className="font-bold text-slate-900 mt-0.5">{week.theme}</p>
          {week.milestone && <p className="text-xs text-slate-400 mt-0.5">🎯 {week.milestone}</p>}
        </div>
        <svg className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="bg-slate-50 border-t border-slate-100 px-5 py-4 space-y-4">
          {week.topics?.length > 0 && (
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Topics</p>
              <div className="flex flex-wrap gap-1.5">
                {week.topics.map(t => <span key={t} className="badge-blue">{t}</span>)}
              </div>
            </div>
          )}

          {week.daily_tasks && (
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Daily Plan</p>
              <div className="space-y-1.5">
                {Object.entries(week.daily_tasks).map(([day, task]) => (
                  <div key={day} className="flex gap-3 text-sm">
                    <span className="font-semibold text-slate-500 capitalize w-20 flex-shrink-0">{day}</span>
                    <span className="text-slate-600">{task}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {week.resources?.length > 0 && (
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Resources</p>
              <ul className="space-y-2">
                {week.resources.map((r, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <span className="text-base">{r.type === 'video' ? '🎥' : r.type === 'practice' ? '💻' : '📄'}</span>
                    <a href={r.link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex-1">{r.name}</a>
                    <span className="text-slate-400 text-xs">{r.duration_hours}h</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {week.success_criteria && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2 text-sm text-emerald-700">
              ✅ <strong>Done when:</strong> {week.success_criteria}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function PrepPlanPage() {
  const { request } = useApi()
  const [plan, setPlan]       = useState(null)
  const [meta, setMeta]       = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [genError, setGenError] = useState('')
  const [form, setForm] = useState({ target_company: '', prep_weeks: 6, daily_hours: 3, current_skills: '', focus_areas: '' })
  const fetched = useRef(false)

  const set = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  useEffect(() => {
    if (fetched.current) return
    fetched.current = true
    request('/api/prep-plan')
      .then(d => { setMeta(d); setPlan(d.plan?.weeks || []) })
      .catch(() => setShowForm(true))
  }, []) // eslint-disable-line

  const generate = async e => {
    e.preventDefault()
    setGenError(''); setLoading(true)
    try {
      const data = await request('/api/prep-plan/generate', {
        method: 'POST',
        body: {
          target_company: form.target_company,
          prep_weeks:     +form.prep_weeks,
          daily_hours:    +form.daily_hours,
          current_skills: form.current_skills.split(',').map(s => s.trim()).filter(Boolean),
          focus_areas:    form.focus_areas.split(',').map(s => s.trim()).filter(Boolean),
        },
      })
      setMeta(data); setPlan(data.plan?.weeks || []); setShowForm(false)
    } catch (e) { setGenError(e.message) }
    finally { setLoading(false) }
  }

  if (showForm) return (
    <div className="page-narrow">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-purple-600 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 shadow-lg shadow-purple-200">🗺️</div>
        <h1 className="text-2xl font-extrabold text-slate-900">Generate Prep Plan</h1>
        <p className="text-slate-500 text-sm mt-2">Gemini AI builds a personalised week-by-week roadmap.</p>
      </div>

      <div className="card shadow-lg shadow-slate-100 space-y-4">
        {genError && <div className="alert-error">{genError}</div>}
        <div>
          <label>Target Company <span className="text-red-500">*</span></label>
          <input type="text" name="target_company" value={form.target_company} onChange={set} required className="input" placeholder="e.g. Google" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label>Weeks Available</label>
            <input type="number" name="prep_weeks" value={form.prep_weeks} onChange={set} min="1" max="24" className="input" />
          </div>
          <div>
            <label>Hours / Day</label>
            <input type="number" name="daily_hours" value={form.daily_hours} onChange={set} min="1" max="8" className="input" />
          </div>
        </div>
        <div>
          <label>Current Skills <span className="text-slate-400 font-normal text-xs">comma separated</span></label>
          <input type="text" name="current_skills" value={form.current_skills} onChange={set} className="input" placeholder="Arrays, OOP, SQL" />
        </div>
        <div>
          <label>Focus Areas <span className="text-slate-400 font-normal text-xs">comma separated</span></label>
          <input type="text" name="focus_areas" value={form.focus_areas} onChange={set} className="input" placeholder="DSA, System Design, Behavioral" />
        </div>
        <button onClick={generate} disabled={loading || !form.target_company.trim()} className="btn-primary w-full btn-lg">
          {loading ? <><span className="spinner" /> Generating with Gemini…</> : '✨ Generate My Plan'}
        </button>
      </div>
    </div>
  )

  if (loading && !plan) return (
    <div className="flex justify-center items-center h-64">
      <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="page max-w-3xl">
      <div className="flex justify-between items-start mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Your Prep Plan</h1>
          {meta && (
            <p className="text-sm text-slate-500 mt-1">
              {meta.prep_weeks} weeks · {meta.daily_hours}h/day
              {meta.focus_areas?.length > 0 && ` · ${meta.focus_areas.join(', ')}`}
            </p>
          )}
        </div>
        <button onClick={() => setShowForm(true)} className="btn-outline btn-sm">Regenerate</button>
      </div>

      {/* Progress */}
      {meta?.completion_percentage !== undefined && (
        <div className="card mb-6">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-semibold text-slate-700">Overall Progress</span>
            <span className="font-bold text-purple-600">{meta.completion_percentage}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5">
            <div className="bg-purple-600 h-2.5 rounded-full transition-all duration-700" style={{ width: `${meta.completion_percentage}%` }} />
          </div>
        </div>
      )}

      <div className="space-y-3">
        {plan?.length > 0
          ? plan.map(w => <WeekCard key={w.week} week={w} />)
          : <p className="text-center text-slate-400 py-12">No plan data available.</p>
        }
      </div>
    </div>
  )
}
