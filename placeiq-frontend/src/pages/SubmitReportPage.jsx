import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApi } from '../hooks/useApi'

const ROUND_TYPES = ['aptitude', 'coding', 'technical', 'system_design', 'hr']

function RoundForm({ index, round, onChange, onRemove }) {
  const handleQChange = (qi, val) => {
    const updated = [...round.questions]
    updated[qi] = val
    onChange({ ...round, questions: updated })
  }

  const addQuestion = () =>
    onChange({ ...round, questions: [...round.questions, ''] })

  const removeQuestion = (qi) =>
    onChange({ ...round, questions: round.questions.filter((_, i) => i !== qi) })

  return (
    <div className="border border-gray-200 rounded-xl p-4 space-y-3">
      <div className="flex justify-between items-center">
        <h4 className="font-medium text-gray-700">Round {index + 1}</h4>
        <button onClick={onRemove} className="text-red-400 hover:text-red-600 text-sm">Remove</button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Type</label>
          <select
            value={round.round_type}
            onChange={(e) => onChange({ ...round, round_type: e.target.value })}
            className="input-field text-sm"
          >
            {ROUND_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Difficulty (1-5)</label>
          <input
            type="number"
            min="1" max="5"
            value={round.difficulty_level}
            onChange={(e) => onChange({ ...round, difficulty_level: parseInt(e.target.value) })}
            className="input-field text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs text-gray-500 mb-1">Questions asked</label>
        {round.questions.map((q, qi) => (
          <div key={qi} className="flex gap-2 mb-2">
            <input
              type="text"
              value={q}
              onChange={(e) => handleQChange(qi, e.target.value)}
              placeholder={`Question ${qi + 1}`}
              className="input-field text-sm flex-1"
            />
            <button
              onClick={() => removeQuestion(qi)}
              className="text-gray-400 hover:text-red-500 text-lg leading-none px-1"
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addQuestion}
          className="text-blue-600 text-xs hover:underline"
        >
          + Add question
        </button>
      </div>
    </div>
  )
}

export default function SubmitReportPage() {
  const navigate = useNavigate()
  const { request, loading } = useApi()

  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    company_name: '',
    visit_month: '',
    visit_year: new Date().getFullYear(),
    salary_lpa: '',
    job_role: '',
    cgpa_student: '',
    num_rounds: '',
    result: 'offered',
  })

  const [rounds, setRounds] = useState([
    { round_type: 'technical', difficulty_level: 3, questions: [''] },
  ])

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const addRound = () =>
    setRounds((prev) => [
      ...prev,
      { round_type: 'technical', difficulty_level: 3, questions: [''] },
    ])

  const updateRound = (i, updated) =>
    setRounds((prev) => prev.map((r, idx) => (idx === i ? updated : r)))

  const removeRound = (i) =>
    setRounds((prev) => prev.filter((_, idx) => idx !== i))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.company_name.trim()) {
      setError('Company name is required.')
      return
    }

    try {
      await request('/api/reports/submit', {
        method: 'POST',
        body: {
          ...form,
          visit_month:  parseInt(form.visit_month) || 0,
          visit_year:   parseInt(form.visit_year),
          salary_lpa:   parseFloat(form.salary_lpa) || 0,
          cgpa_student: parseFloat(form.cgpa_student) || 0,
          num_rounds:   parseInt(form.num_rounds) || rounds.length,
          rounds_details: rounds.map((r) => ({
            ...r,
            questions: r.questions.filter(Boolean),
          })),
        },
      })
      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 2000)
    } catch (e) {
      setError(e.message)
    }
  }

  if (success) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <span className="text-5xl">🎉</span>
        <h2 className="text-xl font-bold mt-4">Report submitted!</h2>
        <p className="text-gray-500 mt-2 text-sm">
          Thank you for contributing. Redirecting to dashboard…
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Submit Placement Report</h1>
        <p className="text-sm text-gray-500 mt-1">
          Your report is stored anonymously — no personal data is linked.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-5 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Company */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-gray-800">Company Details</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="company_name"
              value={form.company_name}
              onChange={handleChange}
              required
              className="input-field"
              placeholder="e.g. Google"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Visit Month</label>
              <select name="visit_month" value={form.visit_month} onChange={handleChange} className="input-field">
                <option value="">Select</option>
                {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Visit Year</label>
              <input
                type="number"
                name="visit_year"
                value={form.visit_year}
                onChange={handleChange}
                min="2015" max="2030"
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Offer details */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-gray-800">Offer Details</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job Role</label>
              <input
                type="text"
                name="job_role"
                value={form.job_role}
                onChange={handleChange}
                className="input-field"
                placeholder="Software Engineer"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Result <span className="text-red-500">*</span></label>
              <select name="result" value={form.result} onChange={handleChange} required className="input-field">
                <option value="offered">Offered ✅</option>
                <option value="rejected">Rejected ❌</option>
                <option value="waitlisted">Waitlisted ⏳</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Salary (LPA)</label>
              <input
                type="number"
                name="salary_lpa"
                value={form.salary_lpa}
                onChange={handleChange}
                step="0.5"
                className="input-field"
                placeholder="12.5"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your CGPA</label>
              <input
                type="number"
                name="cgpa_student"
                value={form.cgpa_student}
                onChange={handleChange}
                step="0.01"
                max="10"
                className="input-field"
                placeholder="8.2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">No. of Rounds</label>
              <input
                type="number"
                name="num_rounds"
                value={form.num_rounds}
                onChange={handleChange}
                min="1"
                className="input-field"
                placeholder="3"
              />
            </div>
          </div>
        </div>

        {/* Interview rounds */}
        <div className="card space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-semibold text-gray-800">Interview Rounds</h2>
            <button type="button" onClick={addRound} className="btn-secondary text-xs px-3 py-1.5">
              + Add Round
            </button>
          </div>

          {rounds.map((round, i) => (
            <RoundForm
              key={i}
              index={i}
              round={round}
              onChange={(updated) => updateRound(i, updated)}
              onRemove={() => removeRound(i)}
            />
          ))}
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
          {loading ? 'Submitting…' : '📝 Submit Report Anonymously'}
        </button>
      </form>
    </div>
  )
}
