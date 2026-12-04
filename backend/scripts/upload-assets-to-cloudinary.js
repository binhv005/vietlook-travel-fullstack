import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { v2 as cloudinary } from 'cloudinary'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BACKEND_ROOT = path.resolve(__dirname, '..')
const FRONTEND_PUBLIC = path.resolve(BACKEND_ROOT, '../frontend/public')

dotenv.config({ path: path.join(BACKEND_ROOT, '.env') })

const cloudName = process.env.CLOUDINARY_CLOUD_NAME
const apiKey = process.env.CLOUDINARY_API_KEY
const apiSecret = process.env.CLOUDINARY_API_SECRET
const folder = process.env.CLOUDINARY_FOLDER || 'vietlook-travel'

if (!cloudName || !apiKey || !apiSecret) {
  console.error('Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in backend/.env')
  process.exit(1)
}

cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret })

const RASTER_EXT = /\.(webp|png|jpe?g)$/i
const VARIANT_DUP = /-(640|1024)\.webp$/i

function collectFiles(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      collectFiles(full, list)
    } else {
      const rel = full.slice(FRONTEND_PUBLIC.length).replace(/\\/g, '/')
      if (RASTER_EXT.test(rel) && !VARIANT_DUP.test(rel)) {
        list.push({ full, rel })
      }
    }
  }
  return list
}

async function uploadWithRetry(item, retries = 2) {
  const noExt = item.rel.replace(/\.[^.]+$/, '')
  const publicId = `${folder}/public${noExt}`
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await cloudinary.uploader.upload(item.full, {
        public_id: publicId,
        resource_type: 'image',
        overwrite: false,
      })
      return { rel: item.rel, url: res.secure_url, publicId: res.public_id }
    } catch (err) {
      if (attempt === retries) throw new Error(`Failed ${item.rel}: ${err.message}`)
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)))
    }
  }
}

const files = collectFiles(FRONTEND_PUBLIC)
console.log(`Found ${files.length} base raster files in frontend/public to upload to ${cloudName}/${folder}/public`)

const CONCURRENCY = 12
const manifest = { cloudName, folder, uploadedAt: new Date().toISOString(), files: {} }
let done = 0
let failed = 0
let cursor = 0

async function worker() {
  while (cursor < files.length) {
    const idx = cursor++
    const item = files[idx]
    try {
      const out = await uploadWithRetry(item)
      manifest.files[out.rel] = out.url
    } catch (err) {
      failed++
      console.error(err.message)
    } finally {
      done++
      if (done % 100 === 0 || done === files.length) {
        console.log(`Progress: ${done}/${files.length} (failed: ${failed})`)
      }
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker))

const manifestPath = path.join(__dirname, 'cloudinary-manifest.json')
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
console.log(`Upload complete. Saved manifest to ${manifestPath} (${Object.keys(manifest.files).length} entries, failed: ${failed})`)
if (failed > 0) process.exit(1)
