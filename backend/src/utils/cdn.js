import { env } from '../config/env.js'

const RASTER_ROOT =
  /^\/(img|vl|l1|l3)\/|^\/(logo|logo-mark|mountain|nui-bg|trong-dong|di-tich-vn|footer-landmarks)(-\d+)?\.(webp|png|jpe?g)$/i

export function toCdnUrl(val) {
  if (!val || typeof val !== 'string') return val
  if (!env.cloudinary.cloudName) return val
  const base = `https://res.cloudinary.com/${env.cloudinary.cloudName}/image/upload/f_auto,q_auto/${env.cloudinary.folder}/public`
  const variant = val.match(/^(\/(?:img|vl|l1|l3)\/.+)-(640|1024)\.webp$/i)
  if (variant) {
    return `https://res.cloudinary.com/${env.cloudinary.cloudName}/image/upload/f_auto,q_auto,w_${variant[2]}/${env.cloudinary.folder}/public${variant[1]}.webp`
  }
  if (RASTER_ROOT.test(val)) {
    return `${base}${val}`
  }
  return val
}

export function mapSeedMedia(value) {
  if (typeof value === 'string') return toCdnUrl(value)
  if (Array.isArray(value)) return value.map(mapSeedMedia)
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = mapSeedMedia(v)
    }
    return out
  }
  return value
}
