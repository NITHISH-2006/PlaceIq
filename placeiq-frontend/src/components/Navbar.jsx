import React, { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function Navbar() {
  const navigate = useNavigate()
  const { logout, user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  // Active link helper — blue for active, gray otherwise
  const navClass = ({ isActive }) =>
    isActive
      ? 'text-blue-600 font-semibold'
      : 'text-gray-600 hover:text-blue-600 transition-colors duration-150'

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* Logo */}
          <Link to="/dashboard" className="flex items-center gap-2">
            <span className="text-2xl font-extrabold text-blue-600 tracking-tight">
              Place<span className="text-gray-900">IQ</span>
            </span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-6">
            <NavLink to="/dashboard"     className={navClass}>Dashboard</NavLink>
            <NavLink to="/companies"     className={navClass}>Companies</NavLink>
            <NavLink to="/interview"     className={navClass}>Mock Interview</NavLink>
            <NavLink to="/prep-plan"     className={navClass}>Prep Plan</NavLink>
            <NavLink to="/submit-report" className={navClass}>Submit Report</NavLink>
            <NavLink to="/profile"       className={navClass}>Profile</NavLink>
          </div>

          {/* User info + Logout */}
          <div className="hidden md:flex items-center gap-3">
            {user && (
              <span className="text-sm text-gray-500">
                {user.email}
              </span>
            )}
            <button onClick={handleLogout} className="btn-danger text-sm">
              Logout
            </button>
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded text-gray-600 hover:bg-gray-100"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden pb-4 space-y-2 border-t border-gray-100 pt-3">
            {[
              ['/dashboard',     'Dashboard'],
              ['/companies',     'Companies'],
              ['/interview',     'Mock Interview'],
              ['/prep-plan',     'Prep Plan'],
              ['/submit-report', 'Submit Report'],
              ['/profile',       'Profile'],
            ].map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded text-sm ${isActive ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-gray-700 hover:bg-gray-50'}`
                }
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </NavLink>
            ))}
            <button
              onClick={handleLogout}
              className="w-full text-left px-3 py-2 rounded text-sm text-red-600 hover:bg-red-50"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}
