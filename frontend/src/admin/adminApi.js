import { buildApiUrl, clearApiCache } from '../services/api'

const TOKEN_KEY = 'vl-admin-token'
let unauthorizedHandler = null

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn
}

export function getAdminToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setAdminToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* storage unavailable */
  }
}

export function clearAdminToken() {
  setAdminToken('')
}

export async function adminFetch(path, options = {}) {
  const token = getAdminToken()
  const method = (options.method || 'GET').toUpperCase()
  const isFormData = options.body instanceof FormData

  const headers = {
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(!isFormData && options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  }

  const res = await fetch(buildApiUrl(path), {
    ...options,
    headers,
    body: isFormData || typeof options.body === 'string' || !options.body ? options.body : JSON.stringify(options.body),
  })

  let payload = null
  try {
    payload = await res.json()
  } catch {
    payload = null
  }

  if (res.status === 401 && !path.includes('/admin/auth/login')) {
    clearAdminToken()
    if (unauthorizedHandler) unauthorizedHandler()
  }

  if (!res.ok || !payload || payload.success === false) {
    const err = new Error(
      payload?.error?.message ||
        (!payload ? `Invalid JSON response (${res.status})` : `Request failed (${res.status})`),
    )
    err.status = res.status
    err.code = payload?.error?.code || 'REQUEST_ERROR'
    err.details = payload?.error?.details || []
    throw err
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !path.includes('/admin/auth/login')) {
    clearApiCache()
  }

  return payload
}

export async function uploadAdminMedia(file) {
  const fd = new FormData()
  fd.append('file', file)
  const res = await adminFetch('/admin/media', { method: 'POST', body: fd })
  return res.data
}
