import React, { useState } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV_LINKS = [
  { to: '/dashboard',     label: 'Dashboard',    icon: '⚡' },
  { to: '/companies',     label: 'Companies',    icon: '🏢' },
  { to: '/interview',     label: 'Mock Interview', icon: '🤖' },
  { to: '/prep-plan',     label: 'Prep Plan',    icon: '🗺️' },
  { to: '/submit-report', label: 'Submit Report', icon: '📝' },
]

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const handleLogout = () => { logout(); navigate('/') }

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link to={isAuthenticated ? '/dashboard' : '/'} className="flex items-center gap-2 select-none">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-extrabold text-sm">P</div>
            <span className="text-lg font-extrabold text-slate-900 tracking-tight">
              Place<span className="text-blue-600">IQ</span>
            </span>
          </Link>

          {/* Desktop nav */}
          {isAuthenticated && (
            <nav className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map(({ to, label }) => (
                <NavLink
                  key={to} to={to}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                      isActive
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          )}

          {/* Right side */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <NavLink to="/profile" className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors">
                  <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">
                    {user?.email?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <span className="text-sm text-slate-600 font-medium max-w-[120px] truncate">
                    {user?.email?.split('@')[0]}
                  </span>
                </NavLink>
                <button onClick={handleLogout} className="btn-outline btn-sm">Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login"    className="btn-ghost btn-sm">Sign in</Link>
                <Link to="/register" className="btn-primary btn-sm">Get started</Link>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {open
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="md:hidden pb-4 pt-2 space-y-1 border-t border-slate-100">
            {isAuthenticated
              ? NAV_LINKS.map(({ to, label, icon }) => (
                  <NavLink key={to} to={to} onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium ${
                        isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'
                      }`
                    }
                  >
                    <span>{icon}</span>{label}
                  </NavLink>
                ))
              : (
                <>
                  <Link to="/login"    className="block px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50 rounded-xl" onClick={() => setOpen(false)}>Sign in</Link>
                  <Link to="/register" className="block px-3 py-2.5 text-sm text-blue-600 font-semibold hover:bg-blue-50 rounded-xl" onClick={() => setOpen(false)}>Get started</Link>
                </>
              )
            }
            {isAuthenticated && (
              <button onClick={handleLogout} className="w-full text-left px-3 py-2.5 text-sm text-red-500 hover:bg-red-50 rounded-xl font-medium">
                Sign out
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
