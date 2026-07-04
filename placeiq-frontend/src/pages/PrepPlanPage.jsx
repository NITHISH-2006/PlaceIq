import React, { useState, useEffect } from 'react'
import { useApi } from '../hooks/useApi'

/** Displays a single week card */
function WeekCard({ week }) {
  const [open, setOpen] = useState(week.week === 1)

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex justify-between items-center px-5 py-4 bg-white hover:bg-gray-50 transition-colors"
      >
        <div className="text-left">
          <span className="text-xs font-bold text-blue-600 uppercase tracking-wide">
            Week {week.week}
          </span>
          <h3 className="font-semibold text-gray-900 mt-0.5">{week.theme}</h3>
          {week.milestone && (
            <p className="text-xs text-gray-500 mt-0.5">🎯 {week.milestone}</p>
          )}
        </div>
        <span className="text-gray-400 text-lg">{open ? '▲' : '▼'}</span>
      </button>

      {/* Expanded content */}
      {open && (
        <div className="bg-gray-50 border-t border-gray-200 px-5 py-4 space-y-4">
          {/* Topics */}
          {week.topics?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Topics</p>
              <div className="flex flex-wrap gap-2">
                {week.topics.map((t) => (
                  <span key={t} className="badge bg-blue-100 text-blue-700">{t}</span>
                ))}
              </div>
            </div>
          )}

          {/* Daily tasks */}
          {week.daily_tasks && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Daily Tasks</p>
              <ul className="space-y-1.5">
                {Object.entries(week.daily_tasks).map(([day, task]) => (
                  <li key={day} className="flex gap-3 text-sm">
                    <span className="font-medium text-gray-700 capitalize w-20 flex-shrink-0">{day}</span>
                    <span className="text-gray-600">{task}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Resources */}
          {week.resources?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Resources</p>
              <ul className="space-y-2">
                {week.resources.map((res, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm">
                    <span className="text-gray-400">
                      {res.type === 'video' ? '🎥' : res.type === 'practice' ? '💻' : '📄'}
                    </span>
                    <a
                      href={res.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex-1"
                    >
                      {res.name}
                    </a>
                    <span className="text-gray-400 text-xs">{res.duration_hours}h</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Success criteria */}
          {week.success_criteria && (
            <div className="bg-green-50 rounded-lg px-3 py-2 text-sm text-green-700">
              ✅ <strong>Done when:</strong> {week.success_criteria}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function PrepPlanPage() {
  const { request, loading } = useApi()

  // Existing plan
  const [plan, setPlan] = useState(null)
  const [planMeta, setPlanMeta] = useState(null)
  const [fetchError, setFetchError] = useState('')

  // Generator form
  const [showForm, setShowForm] = useState(false)
  const [genError, setGenError] = useState('')
  const [form, setForm] = useState({
    target_company: '',
    prep_weeks: 6,
    daily_hours: 3,
    current_skills: '',
    focus_areas: '',
  })

  // Fetch existing plan on mount
  useEffect(() => {
    request('/api/prep-plan')
      .then((data) => {
        setPlanMeta(data)
        setPlan(data.plan?.weeks || [])
      })
      .catch(() => {
        // No plan yet — show generator
        setShowForm(true)
      })
  }, [])

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const generatePlan = async (e) => {
    e.preventDefault()
    setGenError('')

    const skills = form.current_skills.split(',').map((s) => s.trim()).filter(Boolean)
    const areas  = form.focus_areas.split(',').map((s) => s.trim()).filter(Boolean)

    try {
      const data = await request('/api/prep-plan/generate', {
        method: 'POST',
        body: {
          target_company: form.target_company,
          prep_weeks:     parseInt(form.prep_weeks),
          daily_hours:    parseInt(form.daily_hours),
          current_skills: skills,
          focus_areas:    areas,
        },
      })
      setPlanMeta(data)
      setPlan(data.plan?.weeks || [])
      setShowForm(false)
    } catch (e) {
      setGenError(e.message)
    }
  }

  // ── Generator form ────────────────────────────────────────────────────────
  if (showForm) {
    return (
      <div className="max-w-lg mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <span className="text-4xl">🗺️</span>
          <h1 className="text-2xl font-bold mt-3">Generate Your Prep Plan</h1>
          <p className="text-gray-500 text-sm mt-2">
            Gemini AI will build a personalised week-by-week roadmap for you.
          </p>
        </div>

        <div className="card space-y-4">
          {genError && (
            <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{genError}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Target Company <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="target_company"
              value={form.target_company}
              onChange={handleChange}
              required
              className="input-field"
              placeholder="e.g. Google"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weeks Available</label>
              <input
                type="number"
                name="prep_weeks"
                value={form.prep_weeks}
                onChange={handleChange}
                min="1" max="24"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hours / Day</label>
              <input
                type="number"
                name="daily_hours"
                value={form.daily_hours}
                onChange={handleChange}
                min="1" max="8"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Current Skills <span className="text-gray-400 font-normal">(comma separated)</span>
            </label>
            <input
              type="text"
              name="current_skills"
              value={form.current_skills}
              onChange={handleChange}
              className="input-field"
              placeholder="Arrays, OOP, SQL"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Focus Areas <span className="text-gray-400 font-normal">(comma separated)</span>
            </label>
            <input
              type="text"
              name="focus_areas"
              value={form.focus_areas}
              onChange={handleChange}
              className="input-field"
              placeholder="DSA, System Design, Behavioral"
            />
          </div>

          <button
            onClick={generatePlan}
            disabled={loading || !form.target_company.trim()}
            className="btn-primary w-full py-3"
          >
            {loading ? 'Generating with Gemini AI…' : '✨ Generate Plan'}
          </button>
        </div>
      </div>
    )
  }

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading && !plan) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  // ── Plan view ─────────────────────────────────────────────────────────────
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Your Prep Plan</h1>
          {planMeta && (
            <p className="text-sm text-gray-500 mt-1">
              {planMeta.prep_weeks} weeks · {planMeta.daily_hours}h/day ·{' '}
              {planMeta.focus_areas?.join(', ')}
            </p>
          )}
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-secondary text-sm"
        >
          Regenerate
        </button>
      </div>

      {/* Progress bar */}
      {planMeta?.completion_percentage !== undefined && (
        <div className="card mb-6">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-medium text-gray-700">Overall Progress</span>
            <span className="font-bold text-blue-600">{planMeta.completion_percentage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${planMeta.completion_percentage}%` }}
            />
          </div>
        </div>
      )}

      {fetchError && (
        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg mb-4">{fetchError}</div>
      )}

      {/* Week cards */}
      <div className="space-y-3">
        {plan?.length > 0 ? (
          plan.map((week) => <WeekCard key={week.week} week={week} />)
        ) : (
          <p className="text-center text-gray-400 py-12">No plan data available.</p>
        )}
      </div>
    </div>
  )
}
