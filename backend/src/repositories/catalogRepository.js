import { checkDbConnected } from '../config/db.js'
import {
  Airport,
  CarCity,
  Destination,
  Experience,
  FastTrackPackage,
  Package,
  PartnerProject,
  Policy,
  Post,
  Review,
  SiteSetting,
  Tour,
  Vehicle,
} from '../models/index.js'

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export async function checkDatabaseHealth() {
  return checkDbConnected()
}

export async function getSiteSettings() {
  const rows = await SiteSetting.find().lean()
  const map = {}
  for (const r of rows) {
    map[r.key] = r.value
  }
  return {
    contact: map.contact || {},
    ratings: map.ratings || [],
    heroSlides: map.hero_slides || [],
    otherLocations: map.other_locations || { count: 32, avatars: [] },
    stopInfo: map.stop_info || {},
  }
}

export async function getDestinations() {
  const rows = await Destination.find().sort({ sortOrder: 1, _id: 1 }).lean()
  const regions = { north: [], central: [], south: [] }
  for (const r of rows) {
    if (regions[r.region]) {
      regions[r.region].push({
        name: r.name,
        img: r.img,
        tags: r.tags || [],
        more: r.more || 0,
        desc: r.desc,
      })
    }
  }
  const { otherLocations } = await getSiteSettings()
  return { regions, otherLocations }
}

const mapPackage = (r) => ({
  id: r.id,
  title: r.title,
  desc: r.desc,
  route: r.route,
  days: r.days,
  nights: r.nights,
  price: r.price,
  ...(r.oldPrice !== null && r.oldPrice !== undefined ? { oldPrice: r.oldPrice } : {}),
  img: r.img,
  ...(r.featured ? { featured: true } : {}),
  regions: r.regions || [],
  highlights: r.highlights || [],
})

export async function listPackages() {
  const rows = await Package.find().sort({ sortOrder: 1, _id: 1 }).lean()
  return rows.map(mapPackage)
}

export async function getPackageById(id) {
  const row = await Package.findOne({ id }).lean()
  return row ? mapPackage(row) : null
}

const mapTourSummary = (r) => ({
  id: r.id,
  wpId: r.wpId ?? null,
  title: r.title,
  kind: r.kind,
  lang: r.lang,
  types: r.types || [],
  region: r.region || [],
  days: r.days ?? null,
  nights: r.nights ?? null,
  priceFrom: r.priceFrom ?? null,
  currency: r.currency ?? null,
  img: r.img ?? null,
  summary: r.summary ?? null,
  modified: r.modified ?? null,
  source: r.source ?? null,
  code: r.code ?? null,
  imgRemote: r.imgRemote ?? null,
})

export async function listToursSummary({ kind = 'all', lang = 'en' } = {}) {
  const filter = { lang }
  if (kind === 'inbound') {
    filter.kind = { $in: ['tour', 'experience'] }
  } else if (kind && kind !== 'all') {
    filter.kind = kind
  }
  const rows = await Tour.find(filter)
    .select('id wpId code title kind lang types region days nights priceFrom currency img imgRemote summary modified source')
    .sort({ sortOrder: 1, _id: 1 })
    .lean()
  return rows.map(mapTourSummary)
}

export async function getTourById(idOrCode) {
  const row = await Tour.findOne({ $or: [{ id: idOrCode }, { code: idOrCode }] }).lean()
  if (!row) return null
  return {
    ...mapTourSummary(row),
    prices: row.prices || [],
    inclusions: row.inclusions || [],
    exclusions: row.exclusions || [],
    children: row.children || [],
    cancellation: row.cancellation || [],
    html: row.html || '',
    outline: row.outline || [],
  }
}

export async function listVehicles() {
  const rows = await Vehicle.find().sort({ sortOrder: 1, _id: 1 }).lean()
  return rows.map((v) => ({
    key: v.key,
    name: v.name,
    seats: v.seats,
    models: v.models,
    img: v.img,
    studio: Boolean(v.studio),
    thumbs: v.thumbs || [],
    price: v.price ?? null,
  }))
}

export async function findVehicleByInput(input) {
  if (!input) return null
  const rx = new RegExp(`^${escapeRegex(input.trim())}$`, 'i')
  const row = await Vehicle.findOne({ $or: [{ key: rx }, { name: rx }] }).select('key name').lean()
  return row ? { key: row.key, name: row.name } : null
}

export async function listCarCities() {
  const rows = await CarCity.find().sort({ sortOrder: 1, _id: 1 }).lean()
  return rows.map((c) => ({
    slug: c.slug,
    name: c.name,
    type: c.type,
    airport: c.airport,
    img: c.img,
    tile: c.tile,
  }))
}

export async function findCarCityByInput(input) {
  if (!input) return null
  const rx = new RegExp(`^${escapeRegex(input.trim())}$`, 'i')
  const row = await CarCity.findOne({ $or: [{ slug: rx }, { name: rx }] }).select('slug name type').lean()
  return row ? { slug: row.slug, name: row.name, tour_type: row.type } : null
}

export async function getFastTrackCatalog() {
  const [airports, packages] = await Promise.all([
    Airport.find().sort({ sortOrder: 1 }).select('-_id code name city').lean(),
    FastTrackPackage.find().sort({ sortOrder: 1, n: 1 }).lean(),
  ])
  return {
    airports,
    packages: packages.map((p) => ({
      n: p.n,
      group: p.group,
      en: p.en,
      zh: p.zh,
      desc: p.desc,
      prices: p.prices || {},
    })),
  }
}

export async function getFastTrackPrice(packageId, airportCode) {
  const [pkg, airport] = await Promise.all([
    FastTrackPackage.findOne({ n: packageId }).lean(),
    Airport.findOne({ code: airportCode }).lean(),
  ])
  const priceUsd = pkg?.prices?.[airportCode] ?? null
  return {
    pkg: pkg ? { id: pkg.n, name_en: pkg.en } : null,
    airport: airport ? { code: airport.code, name: airport.name } : null,
    priceUsd,
  }
}

export async function getExperiences() {
  const rows = await Experience.find().sort({ sortOrder: 1, _id: 1 }).lean()
  const result = { culture: [], cruises: [] }
  for (const r of rows) {
    if (result[r.category]) {
      result[r.category].push({ title: r.title, img: r.img, price: r.price ?? null })
    }
  }
  return result
}

export async function listPublishedReviews() {
  const rows = await Review.find({ isPublished: true }).sort({ _id: 1 }).lean()
  return rows.map((r) => ({
    id: String(r._id),
    name: r.name,
    date: r.date,
    place: r.place,
    title: r.title,
    img: r.img,
    text: r.text,
    rating: r.rating,
    source: r.source,
  }))
}

export async function insertReview({ reviewerName, reviewDate, place, title, img, content, rating, source = 'tripadvisor', externalId }) {
  if (externalId) {
    const existing = await Review.findOne({ externalId }).select('_id').lean()
    if (existing) return { id: String(existing._id), duplicate: true }
  }
  const doc = await Review.create({
    name: reviewerName,
    date: reviewDate || '',
    place: place || 'Vietnam',
    title,
    img: img || '/img/tour/ha-long.webp',
    text: content,
    rating,
    source,
    externalId: externalId || null,
    isPublished: true,
  })
  return { id: String(doc._id), duplicate: false }
}

export async function listPartnerProjects() {
  const rows = await PartnerProject.find().sort({ sortOrder: 1, _id: 1 }).lean()
  return rows.map((p) => ({
    id: String(p._id),
    title: p.title,
    img: p.img,
    summary: p.summary,
    isPending: Boolean(p.isPending),
  }))
}

export async function getPolicyBySlug(slug) {
  const row = await Policy.findOne({ slug }).lean()
  if (!row) return null
  return {
    slug: row.slug,
    title: row.title,
    html: row.html || '',
    modified: row.modified ?? null,
    source: row.source ?? null,
    isPending: Boolean(row.isPending),
  }
}

const mapPostSummary = (r) => ({
  slug: r.slug,
  title: r.title,
  date: r.date ?? null,
  lang: r.lang,
  categories: r.categories || [],
  topics: r.topics || [],
  img: r.img ?? null,
  excerpt: r.excerpt ?? null,
  source: r.source ?? null,
  imgRemote: r.imgRemote ?? null,
})

export async function listPostsSummary({ lang = 'en' } = {}) {
  const rows = await Post.find({ lang })
    .select('slug title date lang categories topics img imgRemote excerpt source')
    .sort({ date: -1, sortOrder: 1, _id: 1 })
    .lean()
  return rows.map(mapPostSummary)
}

export async function getPostBySlug(slug) {
  const row = await Post.findOne({ slug }).lean()
  if (!row) return null
  return {
    ...mapPostSummary(row),
    html: row.html || '',
  }
}
