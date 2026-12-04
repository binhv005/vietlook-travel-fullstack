import { useEffect, useState } from 'react'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

const cache = new Map()

export function clearApiCache() {
  cache.clear()
}

export function buildApiUrl(path) {
  if (/^https?:\/\//.test(path)) return path
  if (path === API_BASE_URL || path.startsWith(`${API_BASE_URL}/`) || path.startsWith(`${API_BASE_URL}?`)) {
    return path
  }
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}${normalized}`
}

export async function apiFetch(path, options = {}) {
  const url = buildApiUrl(path)
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok || !payload || payload.success === false) {
    const err = new Error(
      payload?.error?.message ||
        (!payload ? `Invalid JSON response (${response.status})` : `Request failed (${response.status})`),
    )
    err.status = response.status
    err.code = payload?.error?.code || 'REQUEST_ERROR'
    err.details = payload?.error?.details || []
    throw err
  }

  return payload
}

export function useApiQuery(path, { enabled = true } = {}) {
  const url = enabled && path ? buildApiUrl(path) : null
  const [state, setState] = useState(() => (url && cache.has(url) ? cache.get(url) : undefined))

  useEffect(() => {
    if (!url) {
      setState(undefined)
      return
    }
    if (cache.has(url)) {
      setState(cache.get(url))
      return
    }
    let alive = true
    setState(undefined)
    apiFetch(path)
      .then((res) => {
        cache.set(url, res)
        if (alive) setState(res)
      })
      .catch(() => {
        if (alive) setState(false)
      })
    return () => {
      alive = false
    }
  }, [path, url])

  return state
}

const INQUIRY_ENDPOINTS = {
  'trip-plan': '/inquiries/trip-plan',
  booking: '/inquiries/booking',
  'car-quote': '/inquiries/car-quote',
  'fast-track': '/inquiries/fast-track',
  partner: '/inquiries/partner',
  lead: '/inquiries/trip-plan',
}

export async function submitInquiry(formName, payload) {
  const endpoint = INQUIRY_ENDPOINTS[formName] || '/inquiries/trip-plan'
  const res = await apiFetch(endpoint, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.data
}

export function formatPrice(amount, currency) {
  if (!amount) return null
  return `${currency || 'USD'} ${amount.toLocaleString('en-US')}`
}
