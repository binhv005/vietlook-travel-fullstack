import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'

const RATE_LIMIT_MSG = {
  success: false,
  error: {
    code: 'RATE_LIMITED',
    message: 'Too many requests submitted. Please wait a few minutes before trying again.',
  },
}

export const inquiryRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: RATE_LIMIT_MSG,
})

// Separate bucket from inquiryRateLimiter so public inquiry traffic cannot DoS admin login
export const loginRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitLoginMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many login attempts. Please wait a few minutes before trying again.',
    },
  },
})
