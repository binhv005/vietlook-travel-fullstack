import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import { env } from '../config/env.js'
import { isCloudinaryEnabled } from '../services/cloudinaryService.js'
import { ApiError } from '../utils/ApiError.js'

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
}

const diskStorage = multer.diskStorage({
  destination(_req, _file, cb) {
    fs.mkdirSync(env.uploadsDir, { recursive: true })
    cb(null, env.uploadsDir)
  },
  filename(_req, file, cb) {
    const ext = MIME_TO_EXT[file.mimetype] || '.bin'
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`
    cb(null, unique)
  },
})

const storage = isCloudinaryEnabled() ? multer.memoryStorage() : diskStorage

export const uploadImageMiddleware = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    if (!MIME_TO_EXT[file.mimetype]) {
      return cb(ApiError.badRequest('Only JPEG, PNG, WebP, GIF, and SVG images are allowed'))
    }
    return cb(null, true)
  },
}).single('file')
