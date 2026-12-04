// CDN Cloudinary cho ảnh tĩnh đã upload từ frontend/public/ (không cần giữ ~127MB ảnh raster trong Git).
export const CLOUDINARY_PUBLIC_BASE = (
  import.meta.env.VITE_CLOUDINARY_BASE ||
  'https://res.cloudinary.com/ai1z2oaj/image/upload/f_auto,q_auto/vietlook-travel/public'
).replace(/\/$/, '')

const RASTER_ROOT =
  /^\/(img|vl|l1|l3)\/|^\/(logo|logo-mark|mountain|nui-bg|trong-dong|di-tich-vn|footer-landmarks)(-\d+)?\.(webp|png|jpe?g)$/i
const CLOUD_PUBLIC_RE = /\/image\/upload\/(?:[^/]+\/)?([^/]+\/public\/(img|vl|l1|l3)\/.+\.webp)$/i

export function cdn(src) {
  if (!src || typeof src !== 'string') return src
  if (/^(https?:|data:|\/uploads\/|\/brush-mask|\/pay\/)/i.test(src)) return src
  const variant = src.match(/^(\/(?:img|vl|l1|l3)\/.+)-(640|1024)\.webp$/i)
  if (variant) {
    const base = CLOUDINARY_PUBLIC_BASE.replace('/image/upload/f_auto,q_auto/', `/image/upload/f_auto,q_auto,w_${variant[2]}/`)
    return `${base}${variant[1]}.webp`
  }
  if (RASTER_ROOT.test(src)) {
    return `${CLOUDINARY_PUBLIC_BASE}${src}`
  }
  return src
}

export function sized(src, w) {
  const url = cdn(src)
  if (!url || typeof url !== 'string') return url
  const m = url.match(CLOUD_PUBLIC_RE)
  if (m) {
    return url.replace(/\/image\/upload\/(?:[^/]+\/)?/, `/image/upload/f_auto,q_auto,w_${w}/`)
  }
  return url
}

export function srcSet(src) {
  const url = cdn(src)
  if (!url || typeof url !== 'string') return undefined
  if (CLOUD_PUBLIC_RE.test(url)) {
    return `${sized(url, 640)} 640w, ${sized(url, 1024)} 1024w, ${url} 1920w`
  }
  return undefined
}

// sizes dùng chung (giá trị khởi đầu; autoSizes chỉnh lại theo khung thật)
export const CARD = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
export const FULL = '100vw'

// Ảnh object-fit: cover trong khung khác tỉ lệ (ô dọc chứa ảnh ngang, nền tràn màn hình…) cần bản rộng hơn bề ngang khung.
export function autoSizes() {
  const box = new WeakMap()
  const fix = (img) => {
    const b = box.get(img)
    if (!img.srcset || !b || !b.width || !b.height) return
    const w = +img.getAttribute('width'), h = +img.getAttribute('height')
    const ratio = img.naturalWidth ? img.naturalWidth / img.naturalHeight : w && h ? w / h : 1.5
    const cover = img.classList.contains('object-cover')
    const need = Math.ceil(cover ? Math.max(b.width, b.height * ratio) : b.width)
    const cur = parseInt(img.dataset.need || '0', 10)
    if (need > cur) {
      img.dataset.need = need
      img.sizes = `${need}px`
    }
  }
  const ro = new ResizeObserver((entries) => entries.forEach((e) => {
    box.set(e.target, e.contentRect)
    fix(e.target)
  }))
  const watch = (img) => {
    if (img.dataset.sized) return
    img.dataset.sized = '1'
    ro.observe(img)
    if (!img.complete) img.addEventListener('load', () => fix(img), { once: true })
  }
  document.querySelectorAll('img[srcset]').forEach(watch)
  new MutationObserver(() => document.querySelectorAll('img[srcset]:not([data-sized])').forEach(watch)).observe(document.body, { childList: true, subtree: true })
}
