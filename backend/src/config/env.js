import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BACKEND_ROOT = path.resolve(__dirname, '../..')

dotenv.config({ path: path.join(BACKEND_ROOT, '.env') })

const parseList = (val) =>
  (val || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean)

const nodeEnv = process.env.NODE_ENV || 'development'
const isProd = nodeEnv === 'production'
const ephemeralJwtSecret = isProd ? '' : crypto.randomBytes(32).toString('hex')

export const env = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT) || 4000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/vietlook_travel',
  uploadsDir: path.join(BACKEND_ROOT, 'uploads'),
  corsOrigins: parseList(process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173'),
  jwtSecret: process.env.JWT_SECRET || ephemeralJwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  adminSeedEmail: process.env.ADMIN_SEED_EMAIL || '',
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD || '',
  adminSeedName: process.env.ADMIN_SEED_NAME || 'Super Admin',
  adminApiKey: process.env.ADMIN_API_KEY || '',
  tripadvisorWebhookSecret: process.env.TRIPADVISOR_WEBHOOK_SECRET || '',
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
  telegramChatId: process.env.TELEGRAM_CHAT_ID || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'vietlook-travel',
  },
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 30,
  rateLimitLoginMax: Number(process.env.RATE_LIMIT_LOGIN_MAX) || 10,
}
