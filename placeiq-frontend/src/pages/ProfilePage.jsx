import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)

  const fields = [
    ['Email',       user?.email],
    ['College',     user?.college],
    ['Department',  user?.department],
    ['CGPA',        user?.cgpa],
    ['Batch Year',  user?.batch_year],
  ]

  return (
    <div className="page max-w-lg">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">Profile</h1>

      {/* Avatar + name card */}
      <div className="card mb-4 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white flex items-center justify-center text-2xl font-extrabold shadow-lg shadow-blue-200">
          {user?.email?.[0]?.toUpperCase() || '?'}
        </div>
        <div>
          <p className="font-bold text-slate-900 text-lg">{user?.email?.split('@')[0]}</p>
          <p className="text-sm text-slate-500">{user?.college}</p>
          <span className="badge-blue mt-1 inline-block">Batch {user?.batch_year}</span>
        </div>
      </div>

      {/* Details */}
      <div className="card mb-4">
        <h2 className="section-title mb-4">Account Details</h2>
        <dl className="space-y-3">
          {fields.map(([label, val]) => (
            <div key={label} className="flex justify-between items-center text-sm py-2 border-b border-slate-50 last:border-0">
              <dt className="text-slate-500 font-medium">{label}</dt>
              <dd className="text-slate-800 font-semibold">{val || '—'}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Privacy notice */}
      <div className="alert-info mb-6 flex gap-2">
        <span className="text-lg">🔒</span>
        <p className="text-sm">
          Your placement reports are stored <strong>anonymously</strong>. Your profile is never linked to submitted reports.
        </p>
      </div>

      {/* Danger zone */}
      <div className="card border-red-100">
        <h2 className="font-bold text-red-500 mb-3">Sign Out</h2>
        {!confirm ? (
          <button onClick={() => setConfirm(true)} className="btn-danger btn-sm">Sign out of PlaceIQ</button>
        ) : (
          <div className="flex items-center gap-3">
            <p className="text-sm text-slate-600">Are you sure?</p>
            <button onClick={() => { logout(); navigate('/') }} className="btn-danger btn-sm">Yes, sign out</button>
            <button onClick={() => setConfirm(false)} className="btn-outline btn-sm">Cancel</button>
          </div>
        )}
      </div>
    </div>
  )
}
