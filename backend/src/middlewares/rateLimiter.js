import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'

export const inquiryRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests submitted. Please wait a few minutes before trying again.',
    },
  },
})
