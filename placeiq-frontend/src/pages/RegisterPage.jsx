import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', college: '', department: '', cgpa: '', batch_year: '' })

  const set = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return }
    setLoading(true); setError('')
    try {
      await register({
        email: form.email, password: form.password,
        college: form.college, department: form.department,
        cgpa: form.cgpa ? parseFloat(form.cgpa) : 0,
        batch_year: parseInt(form.batch_year),
      })
      setSuccess(true)
      setTimeout(() => navigate('/login'), 1800)
    } catch (err) {
      setError(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white text-2xl font-extrabold mx-auto mb-4 shadow-lg shadow-blue-200">P</div>
          <h1 className="text-2xl font-extrabold text-slate-900">Create your account</h1>
          <p className="text-slate-500 text-sm mt-1">Free forever · No credit card needed</p>
        </div>

        <div className="card shadow-lg shadow-slate-100">
          {error   && <div className="alert-error mb-4">{error}</div>}
          {success && <div className="alert-success mb-4">✅ Account created! Redirecting to login…</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label>Email <span className="text-red-500">*</span></label>
              <input type="email" name="email" value={form.email} onChange={set} required className="input" placeholder="you@college.edu" />
            </div>
            <div>
              <label>Password <span className="text-red-500">*</span></label>
              <input type="password" name="password" value={form.password} onChange={set} required minLength={8} className="input" placeholder="Min 8 characters" />
            </div>
            <div>
              <label>College <span className="text-red-500">*</span></label>
              <input type="text" name="college" value={form.college} onChange={set} required className="input" placeholder="e.g. NITK Surathkal" />
            </div>
            <div>
              <label>Department</label>
              <input type="text" name="department" value={form.department} onChange={set} className="input" placeholder="e.g. Computer Science" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label>CGPA</label>
                <input type="number" name="cgpa" value={form.cgpa} onChange={set} step="0.01" min="0" max="10" className="input" placeholder="8.5" />
              </div>
              <div>
                <label>Batch Year <span className="text-red-500">*</span></label>
                <input type="number" name="batch_year" value={form.batch_year} onChange={set} required min="2020" max="2030" className="input" placeholder="2025" />
              </div>
            </div>

            <button type="submit" disabled={loading || success} className="btn-primary w-full btn-lg mt-2">
              {loading ? <><span className="spinner" /> Creating account…</> : 'Create Account'}
            </button>
          </form>

          <div className="divider" />
          <p className="text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
