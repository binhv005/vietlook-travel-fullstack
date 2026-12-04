import { timingSafeEqual } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AdminUser } from '../models/index.js'
import { ApiError } from '../utils/ApiError.js'

const safeCompare = (a, b) => {
  if (!a || !b) return false
  const bufA = Buffer.from(String(a))
  const bufB = Buffer.from(String(b))
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

export const requireAdminAuth = async (req, _res, next) => {
  const apiKeyHeader = req.get('x-admin-key')
  if (apiKeyHeader && env.adminApiKey && safeCompare(apiKeyHeader, env.adminApiKey)) {
    req.adminUser = { id: null, email: 'system@api-key', name: 'System API Key', role: 'super_admin' }
    return next()
  }

  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token) {
    return next(ApiError.unauthorized('Authentication required'))
  }

  if (!env.jwtSecret) {
    return next(ApiError.serviceUnavailable('JWT authentication is not configured on server'))
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
    const user = await AdminUser.findById(payload.sub).select('email name role isActive tokenVersion').lean()
    if (!user || !user.isActive) {
      return next(ApiError.unauthorized('Account is inactive or no longer exists'))
    }
    if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      return next(ApiError.unauthorized('Session invalidated. Please sign in again.'))
    }
    req.adminUser = {
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    }
    return next()
  } catch (err) {
    if (err?.name === 'TokenExpiredError') {
      return next(ApiError.unauthorized('Session expired. Please sign in again.'))
    }
    return next(ApiError.unauthorized('Invalid authentication token'))
  }
}

export const requireRole = (...allowedRoles) => (req, _res, next) => {
  if (!req.adminUser) {
    return next(ApiError.unauthorized('Authentication required'))
  }
  if (!allowedRoles.includes(req.adminUser.role)) {
    return next(ApiError.forbidden('You do not have permission to perform this action'))
  }
  return next()
}

export const requireWebhookSecret = (req, _res, next) => {
  const expected = env.tripadvisorWebhookSecret
  if (!expected) {
    return next(ApiError.serviceUnavailable('Webhook secret is not configured on server'))
  }
  const provided = req.get('x-webhook-secret') || ''
  if (!safeCompare(provided, expected)) {
    return next(ApiError.unauthorized('Invalid or missing X-Webhook-Secret'))
  }
  return next()
}
