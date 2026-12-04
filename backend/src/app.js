import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import apiRoutes from './routes/index.js'
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js'

const isOriginAllowed = (origin, allowedList) => {
  const clean = origin.replace(/\/+$/, '')
  return allowedList.some((pattern) => {
    if (pattern === '*') return true
    if (pattern === clean) return true
    if (pattern.includes('*')) {
      const re = new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]+')}$`)
      return re.test(clean)
    }
    return false
  })
}

export function createApp() {
  const app = express()

  app.set('trust proxy', 1)
  app.disable('x-powered-by')
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  )
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true)
        if (isOriginAllowed(origin, env.corsOrigins)) return callback(null, true)
        return callback(null, false)
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Key', 'X-Webhook-Secret'],
    }),
  )
  app.use(express.json({ limit: '1mb' }))
  app.use(
    '/uploads',
    express.static(env.uploadsDir, {
      maxAge: '7d',
      setHeaders(res) {
        res.setHeader('X-Content-Type-Options', 'nosniff')
        res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox")
      },
    }),
  )

  app.use('/api', apiRoutes)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
