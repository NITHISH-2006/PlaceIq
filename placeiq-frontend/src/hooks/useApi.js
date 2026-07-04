import { useState, useCallback } from 'react'

const API_URL = import.meta.env.VITE_API_URL || ''

/**
 * useApi – thin wrapper around fetch with:
 * - Automatic Authorization header injection
 * - JSON body serialisation
 * - loading / error state management
 *
 * Usage:
 *   const { request, loading, error } = useApi()
 *   const data = await request('/api/companies')
 *   const result = await request('/api/reports/submit', { method: 'POST', body: payload })
 */
export function useApi() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const request = useCallback(async (endpoint, options = {}) => {
    setLoading(true)
    setError(null)

    try {
      const token = localStorage.getItem('accessToken')

      const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
      }

      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      // Serialise body if it's a plain object
      const body =
        options.body && typeof options.body === 'object'
          ? JSON.stringify(options.body)
          : options.body

      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
        body,
      })

      // Try to parse JSON even on error responses (to get error message)
      let data
      const contentType = response.headers.get('content-type') || ''
      if (contentType.includes('application/json')) {
        data = await response.json()
      } else {
        data = await response.text()
      }

      if (!response.ok) {
        throw new Error(
          (typeof data === 'object' && data.error) ||
          `Request failed with status ${response.status}`
        )
      }

      return data
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return { request, loading, error }
}
