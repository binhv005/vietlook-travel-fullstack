import mongoose from 'mongoose'
import {
  AdminUser,
  CarCity,
  Destination,
  Experience,
  FastTrackPackage,
  Inquiry,
  MediaFile,
  Package,
  PartnerProject,
  Policy,
  Post,
  Review,
  SiteSetting,
  Tour,
  Vehicle,
} from '../models/index.js'

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(String(id))

const mapAdminUser = (row) =>
  row
    ? {
        id: String(row._id),
        email: row.email,
        name: row.name,
        role: row.role,
        isActive: Boolean(row.isActive),
        lastLoginAt: row.lastLoginAt ? new Date(row.lastLoginAt).toISOString() : null,
        createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
        updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
      }
    : null

// ---------- Admin Users & Auth ----------
export async function findAdminUserByEmail(email) {
  return AdminUser.findOne({ email: email.toLowerCase().trim() }).lean()
}

export async function findAdminUserById(id) {
  if (!isValidObjectId(id)) return null
  const row = await AdminUser.findById(id).lean()
  return mapAdminUser(row)
}

export async function getAdminUserWithHash(id) {
  if (!isValidObjectId(id)) return null
  return AdminUser.findById(id).lean()
}

export async function touchAdminLastLogin(id) {
  await AdminUser.updateOne({ _id: id }, { $set: { lastLoginAt: new Date() } })
}

export async function updateAdminPassword(id, passwordHash) {
  const row = await AdminUser.findByIdAndUpdate(
    id,
    { $set: { passwordHash }, $inc: { tokenVersion: 1 } },
    { returnDocument: 'after' },
  ).lean()
  return mapAdminUser(row)
}

export async function listAdminUsers() {
  const rows = await AdminUser.find().select('-passwordHash').sort({ _id: 1 }).lean()
  return rows.map(mapAdminUser)
}

export async function countActiveSuperAdmins(excludeId = null) {
  const filter = { role: 'super_admin', isActive: true }
  if (excludeId !== null && isValidObjectId(excludeId)) {
    filter._id = { $ne: new mongoose.Types.ObjectId(String(excludeId)) }
  }
  return AdminUser.countDocuments(filter)
}

export async function createAdminUser({ email, name, passwordHash, role, isActive }) {
  const doc = await AdminUser.create({
    email: email.toLowerCase().trim(),
    name,
    passwordHash,
    role,
    isActive: Boolean(isActive),
  })
  return mapAdminUser(doc.toObject())
}

export async function updateAdminUser(id, fields) {
  if (!isValidObjectId(id)) return null
  const update = {}
  if (fields.name !== undefined) update.name = fields.name
  if (fields.role !== undefined) update.role = fields.role
  if (fields.isActive !== undefined) update.isActive = Boolean(fields.isActive)
  if (fields.passwordHash !== undefined) update.passwordHash = fields.passwordHash
  const revokeTokens =
    fields.passwordHash !== undefined || fields.role !== undefined || fields.isActive === false
  const ops = { $set: update, ...(revokeTokens ? { $inc: { tokenVersion: 1 } } : {}) }
  const row = await AdminUser.findByIdAndUpdate(id, ops, { returnDocument: 'after' }).lean()
  return mapAdminUser(row)
}

export async function deleteAdminUser(id) {
  if (!isValidObjectId(id)) return false
  const res = await AdminUser.deleteOne({ _id: id })
  return res.deletedCount > 0
}

// ---------- Dashboard Stats ----------
export async function getDashboardStats() {
  const [
    tours,
    carRoutes,
    packages,
    posts,
    destinations,
    inquiriesTotal,
    inquiriesNew,
    demoInquiries,
    reviewsTotal,
    reviewsPublished,
    adminUsers,
    mediaFiles,
    pendingPolicies,
    byTypeRows,
    byStatusRows,
    recentRows,
  ] = await Promise.all([
    Tour.countDocuments({ kind: { $in: ['tour', 'experience'] } }),
    Tour.countDocuments({ kind: 'car' }),
    Package.countDocuments(),
    Post.countDocuments(),
    Destination.countDocuments(),
    Inquiry.countDocuments(),
    Inquiry.countDocuments({ status: 'new' }),
    Inquiry.countDocuments({ referenceCode: /^VL-DEMO-/ }),
    Review.countDocuments(),
    Review.countDocuments({ isPublished: true }),
    AdminUser.countDocuments({ isActive: true }),
    MediaFile.countDocuments(),
    Policy.countDocuments({ isPending: true }),
    Inquiry.aggregate([{ $group: { _id: '$type', cnt: { $sum: 1 } } }]),
    Inquiry.aggregate([{ $group: { _id: '$status', cnt: { $sum: 1 } } }]),
    Inquiry.find().sort({ createdAt: -1, _id: -1 }).limit(8).lean(),
  ])

  const counts = {
    tours,
    carRoutes,
    packages,
    posts,
    destinations,
    inquiriesTotal,
    inquiriesNew,
    demoInquiries,
    reviewsTotal,
    reviewsPublished,
    adminUsers,
    mediaFiles,
    pendingPolicies,
  }

  const inquiriesByType = { 'trip-plan': 0, booking: 0, 'car-quote': 0, 'fast-track': 0, partner: 0 }
  for (const r of byTypeRows) inquiriesByType[r._id] = r.cnt

  const inquiriesByStatus = { new: 0, contacted: 0, quoted: 0, confirmed: 0, cancelled: 0 }
  for (const r of byStatusRows) inquiriesByStatus[r._id] = r.cnt

  // Last 14 days daily trend
  const trendMap = new Map()
  const now = new Date()
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(now)
    d.setUTCDate(d.getUTCDate() - i)
    trendMap.set(d.toISOString().slice(0, 10), 0)
  }
  const oldestDate = new Date(`${[...trendMap.keys()][0]}T00:00:00.000Z`)
  const trendRows = await Inquiry.aggregate([
    { $match: { createdAt: { $gte: oldestDate } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, cnt: { $sum: 1 } } },
  ])
  for (const r of trendRows) {
    if (trendMap.has(r._id)) trendMap.set(r._id, r.cnt)
  }
  const dailyTrend = [...trendMap.entries()].map(([date, countVal]) => ({ date, count: countVal }))

  const recentInquiries = recentRows.map((r) => ({
    referenceCode: r.referenceCode,
    type: r.type,
    status: r.status,
    fullName: r.fullName,
    email: r.email,
    preferredContact: r.preferredContact,
    createdAt: r.createdAt.toISOString(),
  }))

  return { counts, inquiriesByType, inquiriesByStatus, dailyTrend, recentInquiries }
}

// ---------- Tours CRUD ----------
export async function createTour(data) {
  const modified = data.modified || new Date().toISOString().slice(0, 10)
  await Tour.create({
    id: data.id,
    code: data.code || null,
    title: data.title,
    kind: data.kind,
    lang: data.lang || 'en',
    days: data.days ?? null,
    nights: data.nights ?? null,
    priceFrom: data.priceFrom ?? null,
    currency: data.currency || null,
    img: data.img || null,
    summary: data.summary || null,
    modified,
    region: data.regions || [],
    types: data.types || [],
    inclusions: data.inclusions || [],
    exclusions: data.exclusions || [],
    children: data.children || [],
    cancellation: data.cancellation || [],
    outline: data.outline || [],
    html: data.html || '',
  })
  return data.id
}

export async function updateTour(existingId, data) {
  const modified = data.modified || new Date().toISOString().slice(0, 10)
  const fields = {
    code: data.code ?? null,
    title: data.title,
    kind: data.kind,
    days: data.days ?? null,
    nights: data.nights ?? null,
    priceFrom: data.priceFrom ?? null,
    currency: data.currency ?? null,
    img: data.img ?? null,
    summary: data.summary ?? null,
    modified,
    html: data.html || '',
    ...(data.lang !== undefined ? { lang: data.lang || 'en' } : {}),
    ...(data.regions !== undefined ? { region: data.regions } : {}),
    ...(data.types !== undefined ? { types: data.types } : {}),
    ...(data.inclusions !== undefined ? { inclusions: data.inclusions } : {}),
    ...(data.exclusions !== undefined ? { exclusions: data.exclusions } : {}),
    ...(data.children !== undefined ? { children: data.children } : {}),
    ...(data.cancellation !== undefined ? { cancellation: data.cancellation } : {}),
    ...(data.outline !== undefined ? { outline: data.outline } : {}),
  }
  const res = await Tour.updateOne({ id: existingId }, { $set: fields })
  return res.matchedCount > 0
}

export async function deleteTour(id) {
  const res = await Tour.deleteOne({ id })
  return res.deletedCount > 0
}

// ---------- Packages CRUD ----------
export async function createPackage(data) {
  await Package.create({
    id: data.id,
    title: data.title,
    desc: data.desc || '',
    route: data.route,
    days: data.days,
    nights: data.nights,
    price: data.price,
    oldPrice: data.oldPrice ?? null,
    img: data.img,
    featured: Boolean(data.featured),
    regions: data.regions || [],
    highlights: data.highlights || [],
    sortOrder: data.sortOrder ?? 0,
  })
  return data.id
}

export async function updatePackage(id, data) {
  const res = await Package.updateOne(
    { id },
    {
      $set: {
        title: data.title,
        desc: data.desc || '',
        route: data.route,
        days: data.days,
        nights: data.nights,
        price: data.price,
        oldPrice: data.oldPrice ?? null,
        img: data.img,
        featured: Boolean(data.featured),
        regions: data.regions || [],
        highlights: data.highlights || [],
        sortOrder: data.sortOrder ?? 0,
      },
    },
  )
  return res.matchedCount > 0
}

export async function deletePackage(id) {
  const res = await Package.deleteOne({ id })
  return res.deletedCount > 0
}

// ---------- Posts CRUD ----------
export async function createPost(data) {
  const pubDate = data.date || new Date().toISOString().slice(0, 10)
  await Post.create({
    slug: data.slug,
    title: data.title,
    date: pubDate,
    lang: data.lang || 'en',
    categories: data.categories || ['Blog'],
    topics: data.topics || [],
    img: data.img || null,
    excerpt: data.excerpt || null,
    html: data.html || '',
  })
  return data.slug
}

export async function updatePost(slug, data) {
  const pubDate = data.date || new Date().toISOString().slice(0, 10)
  const fields = {
    title: data.title,
    date: pubDate,
    img: data.img || null,
    excerpt: data.excerpt || null,
    html: data.html || '',
    ...(data.lang !== undefined ? { lang: data.lang || 'en' } : {}),
    ...(data.categories !== undefined ? { categories: data.categories } : {}),
    ...(data.topics !== undefined ? { topics: data.topics } : {}),
  }
  const res = await Post.updateOne({ slug }, { $set: fields })
  return res.matchedCount > 0
}

export async function deletePost(slug) {
  const res = await Post.deleteOne({ slug })
  return res.deletedCount > 0
}

// ---------- Destinations CRUD ----------
export async function listDestinationsAdmin() {
  const rows = await Destination.find().sort({ region: 1, sortOrder: 1, _id: 1 }).lean()
  return rows.map((r) => ({
    id: String(r._id),
    region: r.region,
    name: r.name,
    img: r.img,
    tags: r.tags || [],
    more: r.more || 0,
    desc: r.desc,
    sortOrder: r.sortOrder || 0,
  }))
}

export async function createDestination(data) {
  const doc = await Destination.create({
    region: data.region,
    name: data.name,
    img: data.img,
    tags: data.tags || [],
    more: data.more ?? 0,
    desc: data.desc,
    sortOrder: data.sortOrder ?? 0,
  })
  return String(doc._id)
}

export async function updateDestination(id, data) {
  if (!isValidObjectId(id)) return false
  const res = await Destination.updateOne(
    { _id: id },
    {
      $set: {
        region: data.region,
        name: data.name,
        img: data.img,
        tags: data.tags || [],
        more: data.more ?? 0,
        desc: data.desc,
        sortOrder: data.sortOrder ?? 0,
      },
    },
  )
  return res.matchedCount > 0
}

export async function deleteDestination(id) {
  if (!isValidObjectId(id)) return false
  const res = await Destination.deleteOne({ _id: id })
  return res.deletedCount > 0
}

// ---------- Vehicles & Car Cities ----------
export async function upsertVehicle(key, data, createOnly = false) {
  if (createOnly) {
    await Vehicle.create({
      key,
      name: data.name,
      seats: data.seats,
      models: data.models,
      img: data.img,
      studio: Boolean(data.studio),
      thumbs: data.thumbs || [],
      price: data.price ?? null,
      sortOrder: data.sortOrder ?? 0,
    })
    return true
  }
  const res = await Vehicle.updateOne(
    { key },
    {
      $set: {
        name: data.name,
        seats: data.seats,
        models: data.models,
        img: data.img,
        studio: Boolean(data.studio),
        thumbs: data.thumbs || [],
        price: data.price ?? null,
        sortOrder: data.sortOrder ?? 0,
      },
    },
  )
  return res.matchedCount > 0
}

export async function deleteVehicle(key) {
  const res = await Vehicle.deleteOne({ key })
  return res.deletedCount > 0
}

export async function upsertCarCity(slug, data, createOnly = false) {
  if (createOnly) {
    await CarCity.create({
      slug,
      name: data.name,
      type: data.type,
      airport: data.airport,
      img: data.img,
      tile: data.tile,
      sortOrder: data.sortOrder ?? 0,
    })
    return true
  }
  const res = await CarCity.updateOne(
    { slug },
    {
      $set: {
        name: data.name,
        type: data.type,
        airport: data.airport,
        img: data.img,
        tile: data.tile,
        sortOrder: data.sortOrder ?? 0,
      },
    },
  )
  return res.matchedCount > 0
}

export async function deleteCarCity(slug) {
  const res = await CarCity.deleteOne({ slug })
  return res.deletedCount > 0
}

// ---------- Fast-Track ----------
export async function updateFastTrackPackage(id, data) {
  const existing = await FastTrackPackage.findOne({ n: id }).lean()
  if (!existing) return false
  const nextPrices = { ...(existing.prices || {}) }
  for (const [code, price] of Object.entries(data.prices || {})) {
    nextPrices[code] = price ?? null
  }
  await FastTrackPackage.updateOne(
    { n: id },
    {
      $set: {
        group: data.group,
        en: data.en,
        zh: data.zh,
        desc: data.desc,
        prices: nextPrices,
      },
    },
  )
  return true
}

// ---------- Experiences ----------
export async function listExperiencesAdmin() {
  const rows = await Experience.find().sort({ category: 1, sortOrder: 1, _id: 1 }).lean()
  return rows.map((r) => ({
    id: String(r._id),
    category: r.category,
    title: r.title,
    img: r.img,
    price: r.price ?? null,
    sortOrder: r.sortOrder || 0,
  }))
}

export async function createExperience(data) {
  const doc = await Experience.create({
    category: data.category,
    title: data.title,
    img: data.img,
    price: data.price ?? null,
    sortOrder: data.sortOrder ?? 0,
  })
  return String(doc._id)
}

export async function updateExperience(id, data) {
  if (!isValidObjectId(id)) return false
  const res = await Experience.updateOne(
    { _id: id },
    {
      $set: {
        category: data.category,
        title: data.title,
        img: data.img,
        price: data.price ?? null,
        sortOrder: data.sortOrder ?? 0,
      },
    },
  )
  return res.matchedCount > 0
}

export async function deleteExperience(id) {
  if (!isValidObjectId(id)) return false
  const res = await Experience.deleteOne({ _id: id })
  return res.deletedCount > 0
}

// ---------- Reviews ----------
export async function listAllReviewsAdmin() {
  const rows = await Review.find().sort({ _id: -1 }).lean()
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
    externalId: r.externalId ?? null,
    isPublished: Boolean(r.isPublished),
    createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
  }))
}

export async function createReviewAdmin(data) {
  const doc = await Review.create({
    name: data.name,
    date: data.date || '',
    place: data.place || 'Vietnam',
    title: data.title,
    img: data.img || '/img/tour/ha-long.webp',
    text: data.text,
    rating: data.rating ?? 5,
    source: data.source || 'tripadvisor',
    isPublished: Boolean(data.isPublished),
  })
  return String(doc._id)
}

export async function updateReviewAdmin(id, data) {
  if (!isValidObjectId(id)) return false
  const res = await Review.updateOne(
    { _id: id },
    {
      $set: {
        name: data.name,
        date: data.date || '',
        place: data.place || 'Vietnam',
        title: data.title,
        img: data.img || '/img/tour/ha-long.webp',
        text: data.text,
        rating: data.rating ?? 5,
        source: data.source || 'tripadvisor',
        isPublished: Boolean(data.isPublished),
      },
    },
  )
  return res.matchedCount > 0
}

export async function deleteReviewAdmin(id) {
  if (!isValidObjectId(id)) return false
  const res = await Review.deleteOne({ _id: id })
  return res.deletedCount > 0
}

// ---------- Partner Projects ----------
export async function createPartnerProject(data) {
  const doc = await PartnerProject.create({
    title: data.title || null,
    img: data.img,
    summary: data.summary || null,
    isPending: Boolean(data.isPending),
    sortOrder: data.sortOrder ?? 0,
  })
  return String(doc._id)
}

export async function updatePartnerProject(id, data) {
  if (!isValidObjectId(id)) return false
  const res = await PartnerProject.updateOne(
    { _id: id },
    {
      $set: {
        title: data.title || null,
        img: data.img,
        summary: data.summary || null,
        isPending: Boolean(data.isPending),
        sortOrder: data.sortOrder ?? 0,
      },
    },
  )
  return res.matchedCount > 0
}

export async function deletePartnerProject(id) {
  if (!isValidObjectId(id)) return false
  const res = await PartnerProject.deleteOne({ _id: id })
  return res.deletedCount > 0
}

// ---------- Policies ----------
export async function listPoliciesAdmin() {
  const rows = await Policy.find().sort({ slug: 1 }).lean()
  return rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    html: r.html || '',
    modified: r.modified ?? null,
    source: r.source ?? null,
    isPending: Boolean(r.isPending),
    updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : null,
  }))
}

export async function updatePolicy(slug, data) {
  const nowDate = new Date().toISOString().slice(0, 10)
  const res = await Policy.updateOne(
    { slug },
    {
      $set: {
        title: data.title,
        html: data.html || '',
        modified: data.modified || nowDate,
        isPending: Boolean(data.isPending),
      },
    },
  )
  return res.matchedCount > 0
}

// ---------- Site Settings ----------
export async function updateSiteSetting(key, value) {
  const doc = await SiteSetting.findOneAndUpdate({ key }, { $set: { key, value } }, { upsert: true, returnDocument: 'after' }).lean()
  return { key, value, updatedAt: doc.updatedAt.toISOString() }
}

// ---------- Media Library ----------
export async function listMediaFiles() {
  const rows = await MediaFile.find().populate('uploadedBy', 'name').sort({ createdAt: -1, _id: -1 }).lean()
  return rows.map((r) => ({
    id: String(r._id),
    filename: r.filename,
    originalName: r.originalName,
    mimeType: r.mimeType,
    sizeBytes: r.sizeBytes,
    url: r.url,
    uploadedByName: r.uploadedBy?.name || null,
    createdAt: r.createdAt.toISOString(),
  }))
}

export async function createMediaFile({ filename, originalName, mimeType, sizeBytes, url, publicId = null, uploadedBy }) {
  const doc = await MediaFile.create({
    filename,
    originalName,
    mimeType,
    sizeBytes,
    url,
    publicId,
    uploadedBy: isValidObjectId(uploadedBy) ? uploadedBy : null,
  })
  return {
    id: String(doc._id),
    filename: doc.filename,
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    url: doc.url,
    publicId: doc.publicId || null,
    createdAt: doc.createdAt.toISOString(),
  }
}

export async function findMediaById(id) {
  if (!isValidObjectId(id)) return null
  return MediaFile.findById(id).lean()
}

export async function deleteMediaById(id) {
  if (!isValidObjectId(id)) return false
  const res = await MediaFile.deleteOne({ _id: id })
  return res.deletedCount > 0
}
