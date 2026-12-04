import crypto from 'node:crypto'
import { Inquiry } from '../models/index.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const generateReferenceCode = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `VL-${datePart}-${randPart}`
}

const toMasterReceipt = (doc) => ({
  id: String(doc._id),
  referenceCode: doc.referenceCode,
  type: doc.type,
  status: doc.status,
  createdAt: doc.createdAt.toISOString(),
})

export async function createTripPlanInquiry(data) {
  const doc = await Inquiry.create({
    referenceCode: generateReferenceCode(),
    type: 'trip-plan',
    status: 'new',
    fullName: data.name,
    email: data.email,
    phone: data.phone || null,
    preferredContact: data.email,
    uiLang: data.uiLang || 'en',
    sourcePath: data.sourcePath || null,
    details: {
      travel_month: data.month || null,
      pax: data.pax,
      trip_length: data.length || null,
      destinations: data.destinations || null,
      ideas: data.message || null,
      is_agency: data.agency ? 1 : 0,
    },
  })
  return toMasterReceipt(doc)
}

export async function createTourBookingInquiry(data, resolvedRefs) {
  const doc = await Inquiry.create({
    referenceCode: generateReferenceCode(),
    type: 'booking',
    status: 'new',
    fullName: data.name,
    email: data.email,
    phone: null,
    preferredContact: data.email,
    uiLang: data.uiLang || 'en',
    sourcePath: data.sourcePath || null,
    details: {
      tour_ref: data.tour,
      package_id: resolvedRefs.packageId || null,
      tour_id: resolvedRefs.tourId || null,
      departure_date: data.date || null,
      pax: data.pax,
    },
  })
  return toMasterReceipt(doc)
}

export async function createCarQuoteInquiry(data, resolvedRefs) {
  const doc = await Inquiry.create({
    referenceCode: generateReferenceCode(),
    type: 'car-quote',
    status: 'new',
    fullName: data.name || null,
    email: data.email || (data.contact && EMAIL_RE.test(data.contact.trim()) ? data.contact.trim() : null),
    phone: null,
    preferredContact: data.contact || data.email,
    uiLang: data.uiLang || 'en',
    sourcePath: data.sourcePath || null,
    details: {
      city_slug: resolvedRefs.citySlug || null,
      city_name: data.city || null,
      service_type: data.service || null,
      pickup_location: data.pickup || null,
      dropoff_location: data.dropoff || null,
      pickup_datetime: data.date || null,
      pax: data.pax,
      vehicle_key: resolvedRefs.vehicleKey || null,
      vehicle_name: data.vehicle || null,
      driver_lang: data.driverLang || data.lang || null,
    },
  })
  return toMasterReceipt(doc)
}

export async function createFastTrackInquiry(data, resolvedRefs) {
  const doc = await Inquiry.create({
    referenceCode: generateReferenceCode(),
    type: 'fast-track',
    status: 'new',
    fullName: data.name,
    email: data.email,
    phone: null,
    preferredContact: data.email,
    uiLang: data.uiLang || 'en',
    sourcePath: data.sourcePath || null,
    details: {
      nationality: data.nationality,
      pax: data.pax,
      travel_date: data.date || null,
      airport_code: resolvedRefs.airportCode || null,
      airport_label: data.airport,
      flight_number: data.flight || null,
      fast_track_package_id: resolvedRefs.packageId || null,
      estimated_price_usd: resolvedRefs.estimatedPriceUsd ?? null,
    },
  })
  return {
    ...toMasterReceipt(doc),
    estimatedPriceUsd: resolvedRefs.estimatedPriceUsd ?? null,
  }
}

export async function createPartnerInquiry(data) {
  const doc = await Inquiry.create({
    referenceCode: generateReferenceCode(),
    type: 'partner',
    status: 'new',
    fullName: data.name,
    email: data.email,
    phone: data.phone || null,
    preferredContact: data.email,
    uiLang: data.uiLang || 'en',
    sourcePath: data.sourcePath || null,
    details: {
      company_name: data.company,
      country: data.country || null,
      estimated_volume: data.volume || null,
      message: data.message || null,
    },
  })
  return toMasterReceipt(doc)
}

export async function markTelegramSent(inquiryId) {
  await Inquiry.updateOne({ _id: inquiryId }, { $set: { telegramSent: true } })
}

export async function listInquiries({ type = '', status = '', q = '', page = 1, limit = 20 }) {
  const filter = {}
  if (type) filter.type = type
  if (status) filter.status = status
  if (q && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i')
    filter.$or = [{ referenceCode: rx }, { fullName: rx }, { email: rx }, { phone: rx }, { preferredContact: rx }]
  }

  const total = await Inquiry.countDocuments(filter)
  const offset = (page - 1) * limit
  const rows = await Inquiry.find(filter).sort({ createdAt: -1, _id: -1 }).skip(offset).limit(limit).lean()

  return {
    items: rows.map((r) => ({
      id: String(r._id),
      referenceCode: r.referenceCode,
      type: r.type,
      status: r.status,
      fullName: r.fullName,
      email: r.email,
      phone: r.phone,
      preferredContact: r.preferredContact,
      uiLang: r.uiLang,
      sourcePath: r.sourcePath,
      telegramSent: Boolean(r.telegramSent),
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
    total,
    page,
    limit,
    pages: Math.ceil(total / limit) || 1,
  }
}

export async function getInquiryByReference(referenceCode) {
  const r = await Inquiry.findOne({ referenceCode }).lean()
  if (!r) return null
  return {
    id: String(r._id),
    referenceCode: r.referenceCode,
    type: r.type,
    status: r.status,
    fullName: r.fullName,
    email: r.email,
    phone: r.phone,
    preferredContact: r.preferredContact,
    uiLang: r.uiLang,
    sourcePath: r.sourcePath,
    telegramSent: Boolean(r.telegramSent),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    details: r.details || null,
  }
}

export async function updateInquiryStatus(referenceCode, status) {
  const updated = await Inquiry.findOneAndUpdate({ referenceCode }, { $set: { status } }, { returnDocument: 'after' }).lean()
  if (!updated) return null
  return getInquiryByReference(referenceCode)
}

export async function deleteInquiryByReference(referenceCode) {
  const res = await Inquiry.deleteOne({ referenceCode })
  return res.deletedCount > 0
}
