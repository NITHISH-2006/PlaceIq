import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const [form, setForm] = useState({
    email: '',
    password: '',
    college: '',
    department: '',
    cgpa: '',
    batch_year: '',
  })

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.')
      setLoading(false)
      return
    }

    try {
      await register({
        email: form.email,
        password: form.password,
        college: form.college,
        department: form.department,
        cgpa: form.cgpa ? parseFloat(form.cgpa) : 0,
        batch_year: parseInt(form.batch_year),
      })
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2000)
    } catch (err) {
      setError(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="text-3xl font-extrabold text-blue-600">
            Place<span className="text-gray-900">IQ</span>
          </Link>
          <p className="text-gray-500 mt-2">Create your free account</p>
        </div>

        <div className="card">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-5 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-5 text-sm">
              ✅ Account created! Redirecting to login…
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                id="email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                className="input-field"
                placeholder="you@college.edu"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password <span className="text-red-500">*</span>
              </label>
              <input
                id="password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength={8}
                className="input-field"
                placeholder="Min 8 characters"
              />
            </div>

            <div>
              <label htmlFor="college" className="block text-sm font-medium text-gray-700 mb-1">
                College <span className="text-red-500">*</span>
              </label>
              <input
                id="college"
                type="text"
                name="college"
                value={form.college}
                onChange={handleChange}
                required
                className="input-field"
                placeholder="e.g. NITK Surathkal"
              />
            </div>

            <div>
              <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-1">
                Department
              </label>
              <input
                id="department"
                type="text"
                name="department"
                value={form.department}
                onChange={handleChange}
                className="input-field"
                placeholder="e.g. Computer Science"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="cgpa" className="block text-sm font-medium text-gray-700 mb-1">
                  CGPA
                </label>
                <input
                  id="cgpa"
                  type="number"
                  name="cgpa"
                  step="0.01"
                  min="0"
                  max="10"
                  value={form.cgpa}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="8.5"
                />
              </div>

              <div>
                <label htmlFor="batch_year" className="block text-sm font-medium text-gray-700 mb-1">
                  Batch Year <span className="text-red-500">*</span>
                </label>
                <input
                  id="batch_year"
                  type="number"
                  name="batch_year"
                  min="2020"
                  max="2030"
                  value={form.batch_year}
                  onChange={handleChange}
                  required
                  className="input-field"
                  placeholder="2025"
                />
              </div>
            </div>

            <button type="submit" disabled={loading || success} className="btn-primary w-full py-2.5 mt-2">
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
