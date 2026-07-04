import React, { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useNavigate } from 'react-router-dom'

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [confirmLogout, setConfirmLogout] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Profile</h1>

      <div className="card space-y-4">
        {/* Avatar placeholder */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-2xl font-bold">
            {user?.email?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <p className="font-semibold text-gray-900">{user?.email || '—'}</p>
            <p className="text-sm text-gray-500">{user?.college || '—'}</p>
          </div>
        </div>

        <hr className="border-gray-100" />

        {/* Profile fields */}
        {[
          ['Email',       user?.email],
          ['College',     user?.college],
          ['Department',  user?.department],
          ['CGPA',        user?.cgpa],
          ['Batch Year',  user?.batch_year],
        ].map(([label, val]) => (
          <div key={label} className="flex justify-between text-sm">
            <span className="text-gray-500 font-medium">{label}</span>
            <span className="text-gray-800">{val || '—'}</span>
          </div>
        ))}
      </div>

      {/* Privacy notice */}
      <div className="mt-4 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-sm text-blue-700">
        🔒 Your placement reports are stored <strong>anonymously</strong> — your profile is never
        linked to submitted reports.
      </div>

      {/* Danger zone */}
      <div className="mt-8 card border-red-100">
        <h2 className="font-semibold text-red-600 mb-3">Account Actions</h2>
        {!confirmLogout ? (
          <button
            onClick={() => setConfirmLogout(true)}
            className="btn-danger text-sm"
          >
            Sign Out
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <p className="text-sm text-gray-600">Are you sure?</p>
            <button onClick={handleLogout} className="btn-danger text-sm">
              Yes, sign out
            </button>
            <button
              onClick={() => setConfirmLogout(false)}
              className="btn-secondary text-sm"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
