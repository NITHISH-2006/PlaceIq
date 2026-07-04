import { useState, useEffect, useCallback } from 'react'

const API_URL = import.meta.env.VITE_API_URL || ''

/**
 * useAuth – manages authentication state.
 * Persists tokens + user data in localStorage.
 * Exposes: user, isAuthenticated, loading, login, register, logout
 */
export function useAuth() {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)

  // Rehydrate from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      const raw = localStorage.getItem('user')
      try {
        const parsed = raw ? JSON.parse(raw) : null
        setUser(parsed)
        setIsAuthenticated(true)
      } catch {
        // Corrupted data — clear it
        localStorage.clear()
      }
    }
    setLoading(false)
  }, [])

  /**
   * login – POST /api/auth/login
   * Stores tokens in localStorage on success.
   * Throws on non-OK responses so callers can catch.
   */
  const login = useCallback(async (email, password) => {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    const data = await res.json()

    if (!res.ok) {
      throw new Error(data.error || 'Login failed')
    }

    localStorage.setItem('accessToken', data.access_token)
    localStorage.setItem('refreshToken', data.refresh_token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)
    setIsAuthenticated(true)
    return data
  }, [])

  /**
   * register – POST /api/auth/register
   * Does NOT auto-login — redirect to /login after.
   */
  const register = useCallback(async ({ email, password, college, department, cgpa, batch_year }) => {
    const res = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, college, department, cgpa, batch_year }),
    })

    const data = await res.json()

    if (!res.ok) {
      throw new Error(data.error || 'Registration failed')
    }

    return data
  }, [])

  /**
   * logout – clears all stored auth data.
   */
  const logout = useCallback(() => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    setUser(null)
    setIsAuthenticated(false)
  }, [])

  return { user, isAuthenticated, loading, login, register, logout }
}
