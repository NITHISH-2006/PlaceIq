import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApi } from '../hooks/useApi'

const ROUND_TYPES = ['aptitude','coding','technical','system_design','hr']
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function RoundForm({ index, round, onChange, onRemove }) {
  const setQ = (qi, val) => onChange({ ...round, questions: round.questions.map((q,i) => i===qi ? val : q) })
  return (
    <div className="bg-slate-50 rounded-2xl p-4 space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-sm font-bold text-slate-700">Round {index + 1}</span>
        <button onClick={onRemove} className="text-xs text-red-400 hover:text-red-600 font-medium">Remove</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs">Type</label>
          <select value={round.round_type} onChange={e => onChange({ ...round, round_type: e.target.value })} className="input text-sm">
            {ROUND_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs">Difficulty (1–5)</label>
          <input type="number" min="1" max="5" value={round.difficulty_level}
            onChange={e => onChange({ ...round, difficulty_level: +e.target.value })} className="input text-sm" />
        </div>
      </div>
      <div>
        <label className="text-xs">Questions asked</label>
        {round.questions.map((q, qi) => (
          <div key={qi} className="flex gap-2 mb-2">
            <input type="text" value={q} onChange={e => setQ(qi, e.target.value)}
              placeholder={`Question ${qi+1}`} className="input text-sm flex-1" />
            <button onClick={() => onChange({ ...round, questions: round.questions.filter((_,i) => i!==qi) })}
              className="text-slate-400 hover:text-red-500 text-lg leading-none px-1">×</button>
          </div>
        ))}
        <button onClick={() => onChange({ ...round, questions: [...round.questions, ''] })}
          className="text-xs text-blue-600 hover:underline font-medium">+ Add question</button>
      </div>
    </div>
  )
}

export default function SubmitReportPage() {
  const navigate = useNavigate()
  const { request } = useApi()
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState(false)
  const [form, setForm] = useState({
    company_name: '', visit_month: '', visit_year: new Date().getFullYear(),
    salary_lpa: '', job_role: '', cgpa_student: '', num_rounds: '', result: 'offered',
  })
  const [rounds, setRounds] = useState([{ round_type: 'technical', difficulty_level: 3, questions: [''] }])

  const set = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    if (!form.company_name.trim()) { setError('Company name is required.'); return }
    setLoading(true); setError('')
    try {
      await request('/api/reports/submit', {
        method: 'POST',
        body: {
          ...form,
          visit_month:   +form.visit_month || 0,
          visit_year:    +form.visit_year,
          salary_lpa:    +form.salary_lpa  || 0,
          cgpa_student:  +form.cgpa_student|| 0,
          num_rounds:    +form.num_rounds  || rounds.length,
          rounds_details: rounds.map(r => ({ ...r, questions: r.questions.filter(Boolean) })),
        },
      })
      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 2000)
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  if (success) return (
    <div className="page-narrow text-center py-20">
      <div className="text-6xl mb-4">🎉</div>
      <h2 className="text-xl font-bold text-slate-900">Report submitted!</h2>
      <p className="text-slate-500 text-sm mt-2">Thank you for contributing. Redirecting…</p>
    </div>
  )

  return (
    <div className="page-narrow">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-slate-900">Submit Placement Report</h1>
        <p className="text-slate-500 text-sm mt-1">Your report is stored anonymously — no personal data is linked.</p>
      </div>

      {error && <div className="alert-error mb-5">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Company */}
        <div className="card space-y-4">
          <h2 className="section-title">Company Details</h2>
          <div>
            <label>Company Name <span className="text-red-500">*</span></label>
            <input type="text" name="company_name" value={form.company_name} onChange={set} required className="input" placeholder="e.g. Google" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label>Visit Month</label>
              <select name="visit_month" value={form.visit_month} onChange={set} className="input">
                <option value="">Select</option>
                {MONTHS.map((m,i) => <option key={m} value={i+1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label>Visit Year</label>
              <input type="number" name="visit_year" value={form.visit_year} onChange={set} min="2015" max="2030" className="input" />
            </div>
          </div>
        </div>

        {/* Offer */}
        <div className="card space-y-4">
          <h2 className="section-title">Offer Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label>Job Role</label>
              <input type="text" name="job_role" value={form.job_role} onChange={set} className="input" placeholder="Software Engineer" />
            </div>
            <div>
              <label>Result <span className="text-red-500">*</span></label>
              <select name="result" value={form.result} onChange={set} required className="input">
                <option value="offered">Offered ✅</option>
                <option value="rejected">Rejected ❌</option>
                <option value="waitlisted">Waitlisted ⏳</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label>Salary (LPA)</label>
              <input type="number" name="salary_lpa" value={form.salary_lpa} onChange={set} step="0.5" className="input" placeholder="12.5" />
            </div>
            <div>
              <label>Your CGPA</label>
              <input type="number" name="cgpa_student" value={form.cgpa_student} onChange={set} step="0.01" max="10" className="input" placeholder="8.2" />
            </div>
            <div>
              <label>No. of Rounds</label>
              <input type="number" name="num_rounds" value={form.num_rounds} onChange={set} min="1" className="input" placeholder="3" />
            </div>
          </div>
        </div>

        {/* Rounds */}
        <div className="card space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="section-title">Interview Rounds</h2>
            <button type="button" onClick={() => setRounds(r => [...r, { round_type: 'technical', difficulty_level: 3, questions: [''] }])}
              className="btn-outline btn-sm">+ Add Round</button>
          </div>
          {rounds.map((r, i) => (
            <RoundForm key={i} index={i} round={r}
              onChange={u => setRounds(rs => rs.map((x,j) => j===i ? u : x))}
              onRemove={() => setRounds(rs => rs.filter((_,j) => j!==i))} />
          ))}
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full btn-lg">
          {loading ? <><span className="spinner" /> Submitting…</> : '📝 Submit Anonymously'}
        </button>
      </form>
    </div>
  )
}
