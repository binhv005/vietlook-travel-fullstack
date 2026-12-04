import crypto from 'node:crypto'
import { v2 as cloudinary } from 'cloudinary'
import { env } from '../config/env.js'

let configured = false

export function isCloudinaryEnabled() {
  return Boolean(
    env.nodeEnv !== 'test' &&
      env.cloudinary.cloudName &&
      env.cloudinary.apiKey &&
      env.cloudinary.apiSecret,
  )
}

function ensureConfigured() {
  if (!configured && isCloudinaryEnabled()) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
    })
    configured = true
  }
}

export async function uploadBufferToCloudinary(buffer, originalName = 'image') {
  ensureConfigured()
  const baseName = originalName
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'image'
  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`
  const publicId = `${baseName}-${uniqueSuffix}`
  const folder = `${env.cloudinary.folder}/uploads`

  const res = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'image',
        overwrite: false,
      },
      (err, result) => {
        if (err) reject(err)
        else resolve(result)
      },
    )
    stream.end(buffer)
  })

  return {
    publicId: res.public_id,
    url: res.secure_url,
    bytes: res.bytes,
  }
}

export async function deleteFromCloudinary(publicId) {
  if (!publicId || !isCloudinaryEnabled()) return
  ensureConfigured()
  await cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
}
