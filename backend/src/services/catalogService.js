import * as repo from '../repositories/catalogRepository.js'
import { ApiError } from '../utils/ApiError.js'

const REGION_KEYS = ['north', 'central', 'south']
const DEST_NAME = (type) => (type === 'Hoi An' ? type : / Tour$/.test(type) ? type.slice(0, -5) : null)

const LEN_MATCH = {
  w1: (x) => Boolean(x.days && x.days <= 7),
  w2: (x) => Boolean(x.days && x.days >= 8 && x.days <= 14),
  w3: (x) => Boolean(x.days && x.days >= 15),
}

const STYLE_MATCH = {
  luxury: (x) => /luxury|vip|5[- ]star|cruise|emperor|paradise/i.test(`${x.title} ${x.summary || ''}`),
  signature: (x) => /signature|best|highlight|classic/i.test(`${x.title} ${x.summary || ''}`) || Boolean(x.days && x.days >= 5),
  culture: (x) =>
    x.kind === 'experience' ||
    /cultur|heritage|temple|citadel|village|craft|history|imperial|ancient|old quarter|war/i.test(
      `${x.title} ${x.summary || ''} ${(x.types || []).join(' ')}`,
    ),
  family: (x) => /family|boat|island|beach|day trip|easy|cooking|cycle/i.test(`${x.title} ${x.summary || ''}`) || (x.days && x.days <= 5),
  honeymoon: (x) => /honeymoon|romantic|cruise|beach|phu quoc|nha trang|hoi an|sunset/i.test(`${x.title} ${x.summary || ''}`),
  classic: (x) => /classic|highlight|hanoi|ha long|ninh binh|hue|hoi an|mekong/i.test(`${x.title} ${x.summary || ''}`),
  photography: (x) => /photo|scenic|terrace|ha giang|sapa|bay|sunset|cave|mountain/i.test(`${x.title} ${x.summary || ''}`),
  tailor: () => true,
}

const splitCsv = (val) =>
  (val || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export async function getHealth() {
  const dbOk = await repo.checkDatabaseHealth()
  return {
    status: dbOk ? 'ok' : 'degraded',
    database: dbOk ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  }
}

export async function getSiteConfig() {
  return repo.getSiteSettings()
}

export async function getDestinations() {
  return repo.getDestinations()
}

export async function listPackages({ region, len } = {}) {
  let items = await repo.listPackages()
  if (region) items = items.filter((p) => p.regions.includes(region))
  if (len && LEN_MATCH[len]) items = items.filter(LEN_MATCH[len])
  return items
}

export async function getPackageDetail(id) {
  const pkg = await repo.getPackageById(id)
  if (!pkg) throw ApiError.notFound('Package not found')
  const [{ stopInfo }, allPackages] = await Promise.all([repo.getSiteSettings(), repo.listPackages()])
  const related = allPackages
    .filter((x) => x.id !== pkg.id && x.regions.some((r) => pkg.regions.includes(r)))
    .slice(0, 3)
  return { package: pkg, stopInfo, related }
}

export async function queryTours({ q = '', kind = 'all', region = '', dest = '', len = '', style = '', lang = 'en', page = 1, limit = 24 }) {
  const all = await repo.listToursSummary({ kind, lang })

  const regions = splitCsv(region).filter((k) => REGION_KEYS.includes(k))
  const dests = splitCsv(dest)
  const lens = splitCsv(len).filter((k) => Boolean(LEN_MATCH[k]))
  const styleKey = style.trim().toLowerCase()
  const qLower = q.trim().toLowerCase()

  const destInfo = {}
  for (const x of all) {
    for (const type of x.types) {
      if (!DEST_NAME(type)) continue
      const d = (destInfo[type] ||= { n: 0, region: {} })
      d.n += 1
      for (const r of x.region) {
        d.region[r] = (d.region[r] || 0) + 1
      }
    }
  }
  const destTree = { north: [], central: [], south: [] }
  for (const [type, d] of Object.entries(destInfo)) {
    const top = Object.entries(d.region).sort((a, b) => b[1] - a[1])[0]
    if (top && d.n >= 2) destTree[top[0]].push(type)
  }
  for (const arr of Object.values(destTree)) {
    arr.sort((a, b) => destInfo[b].n - destInfo[a].n)
  }

  const byText = qLower
    ? all.filter((x) => `${x.title} ${x.summary || ''} ${x.types.join(' ')} ${x.code || ''}`.toLowerCase().includes(qLower))
    : all
  const byStyle = STYLE_MATCH[styleKey] ? byText.filter(STYLE_MATCH[styleKey]) : byText
  const byLen = (x) => !lens.length || lens.some((k) => LEN_MATCH[k](x))
  const byPlace = (x) => (!regions.length && !dests.length) || regions.some((r) => x.region.includes(r)) || dests.some((d) => x.types.includes(d))

  const placePool = byStyle.filter(byLen)
  const lenPool = byStyle.filter(byPlace)
  const filtered = byStyle.filter(byLen).filter(byPlace)

  const regionCounts = {}
  for (const r of REGION_KEYS) {
    regionCounts[r] = placePool.filter((x) => x.region.includes(r)).length
  }
  const destCounts = {}
  for (const r of REGION_KEYS) {
    for (const d of destTree[r]) {
      destCounts[d] = placePool.filter((x) => x.types.includes(d)).length
    }
  }
  const durationCounts = {}
  for (const k of Object.keys(LEN_MATCH)) {
    durationCounts[k] = lenPool.filter(LEN_MATCH[k]).length
  }

  const total = filtered.length
  const pages = Math.max(1, Math.ceil(total / limit))
  const currentPage = Math.min(page, pages)
  const items = filtered.slice((currentPage - 1) * limit, currentPage * limit)

  return {
    items,
    meta: {
      total,
      page: currentPage,
      limit,
      pages,
      facets: {
        destTree,
        regions: regionCounts,
        destCounts,
        durations: durationCounts,
      },
    },
  }
}

export async function getTourDetail(id) {
  const tour = await repo.getTourById(id)
  if (!tour) throw ApiError.notFound('Tour not found')
  const inbound = await repo.listToursSummary({ kind: 'inbound', lang: tour.lang || 'en' })
  const related = inbound
    .filter((x) => x.id !== tour.id && x.region.some((r) => tour.region.includes(r)))
    .slice(0, 3)
  return { tour, related }
}

export async function getCarsOverview(citySlug) {
  const [vehicles, cities, allRoutes] = await Promise.all([
    repo.listVehicles(),
    repo.listCarCities(),
    repo.listToursSummary({ kind: 'car', lang: 'en' }),
  ])
  let routes = allRoutes
  if (citySlug) {
    const city = cities.find((c) => c.slug === citySlug)
    if (!city) throw ApiError.notFound('City not found')
    routes = routes.filter((x) => x.types.includes(city.type))
  }
  return { vehicles, cities, routes }
}

export async function getFastTrack(group) {
  const data = await repo.getFastTrackCatalog()
  if (group) {
    return {
      airports: data.airports,
      packages: data.packages.filter((p) => p.group === group),
    }
  }
  return data
}

export async function getExperiences() {
  return repo.getExperiences()
}

export async function getReviews() {
  const [reviews, { ratings }] = await Promise.all([repo.listPublishedReviews(), repo.getSiteSettings()])
  return { reviews, ratings }
}

export async function getPartnerProjects() {
  return repo.listPartnerProjects()
}

export async function getPolicy(slug) {
  const policy = await repo.getPolicyBySlug(slug)
  if (!policy) throw ApiError.notFound('Policy not found')
  return policy
}

const DEST_TOPICS = ['north', 'central', 'south']
const TOPIC_KEYS = ['north', 'central', 'south', 'food', 'seasons', 'tips']
const matchTopic = (x, topic) => !topic || (topic === 'dest' ? DEST_TOPICS.some((k) => x.topics.includes(k)) : x.topics.includes(topic))

export async function queryPosts({ q = '', topic = '', type = '', lang = 'en', page = 1, limit = 12 }) {
  let all = await repo.listPostsSummary({ lang })
  if (type === 'news') {
    all = all.filter((x) => !x.categories.includes('Blog'))
  } else if (type === 'blog') {
    all = all.filter((x) => x.categories.includes('Blog'))
  }

  const topicCounts = {
    '': all.length,
    dest: all.filter((x) => matchTopic(x, 'dest')).length,
  }
  for (const k of TOPIC_KEYS) {
    topicCounts[k] = all.filter((x) => matchTopic(x, k)).length
  }

  const qLower = q.trim().toLowerCase()
  const filtered = all
    .filter((x) => matchTopic(x, topic))
    .filter((x) => !qLower || `${x.title} ${x.excerpt || ''}`.toLowerCase().includes(qLower))

  const total = filtered.length
  const pages = Math.max(1, Math.ceil(total / limit))
  const currentPage = Math.min(page, pages)
  const items = filtered.slice((currentPage - 1) * limit, currentPage * limit)

  return {
    items,
    meta: {
      total,
      page: currentPage,
      limit,
      pages,
      topicCounts,
    },
  }
}

export async function getPostDetail(slug) {
  const post = await repo.getPostBySlug(slug)
  if (!post) throw ApiError.notFound('Article not found')
  const all = await repo.listPostsSummary({ lang: post.lang || 'en' })
  const others = all.filter((x) => x.slug !== slug)
  const near = others.filter((x) => x.topics.some((k) => post.topics.includes(k)))
  const maybe = near.slice(0, 5)
  const related = near.length >= 8 ? near.slice(5, 11) : others.slice(0, 6)
  const region = DEST_TOPICS.find((k) => post.topics.includes(k))
  const relatedTours = region
    ? (await repo.listToursSummary({ kind: 'inbound', lang: 'en' }))
        .filter((x) => x.region.includes(region))
        .slice(0, 3)
    : []

  return { post, maybe, related, relatedTours }
}
