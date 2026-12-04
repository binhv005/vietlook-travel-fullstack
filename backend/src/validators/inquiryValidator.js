import { z } from 'zod'

const cleanStr = (max) => z.string().trim().max(max)
const optStr = (max) => z.string().trim().max(max).optional().default('')
const uiLangSchema = z.enum(['en', 'zh']).optional().default('en')

const coerceBool = z.preprocess((v) => {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') return ['true', '1', 'on', 'yes'].includes(v.toLowerCase())
  return false
}, z.boolean())

const coerceInt = (min, max, def) =>
  z.preprocess((v) => (v === '' || v === undefined || v === null ? def : Number(v)), z.number().int().min(min).max(max))

export const tripPlanSchema = z.object({
  name: cleanStr(120).min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please provide a valid email address').max(160),
  phone: optStr(40),
  month: optStr(30),
  pax: coerceInt(1, 500, 2),
  length: optStr(30),
  destinations: optStr(200),
  message: optStr(3000),
  agency: coerceBool.optional().default(false),
  uiLang: uiLangSchema,
  sourcePath: optStr(200),
})

export const tourBookingSchema = z.object({
  name: cleanStr(120).min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please provide a valid email address').max(160),
  date: optStr(40),
  pax: coerceInt(1, 500, 2),
  tour: cleanStr(160).min(1, 'Tour reference is required'),
  uiLang: uiLangSchema,
  sourcePath: optStr(200),
})

export const carQuoteSchema = z
  .object({
    name: optStr(120),
    email: z.string().trim().max(160).optional().default(''),
    contact: optStr(160),
    city: optStr(100),
    service: optStr(80),
    pickup: optStr(200),
    dropoff: optStr(200),
    date: optStr(40),
    pax: coerceInt(1, 200, 2),
    vehicle: optStr(120),
    driverLang: optStr(40),
    lang: optStr(40),
    uiLang: uiLangSchema,
    sourcePath: optStr(200),
  })
  .superRefine((data, ctx) => {
    const hasContact = data.contact.length >= 4
    const hasEmail = data.email.length > 0
    if (hasEmail && !z.string().email().safeParse(data.email).success) {
      ctx.addIssue({ code: 'custom', path: ['email'], message: 'Please provide a valid email address' })
    }
    if (!hasContact && (!data.name || !hasEmail)) {
      ctx.addIssue({
        code: 'custom',
        path: [data.contact !== undefined && !data.name ? 'contact' : 'email'],
        message: 'Please provide your name & email, or a valid email/WhatsApp contact',
      })
    }
  })

export const fastTrackSchema = z.object({
  name: cleanStr(120).min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please provide a valid email address').max(160),
  nationality: cleanStr(80).min(2, 'Nationality is required'),
  pax: coerceInt(1, 100, 1),
  date: optStr(40),
  airport: cleanStr(100).min(3, 'Airport is required'),
  flight: optStr(30),
  package: coerceInt(1, 15, 1),
  uiLang: uiLangSchema,
  sourcePath: optStr(200),
})

export const partnerSchema = z.object({
  company: cleanStr(160).min(2, 'Company name is required'),
  country: optStr(100),
  name: cleanStr(120).min(2, 'Contact name is required'),
  email: z.string().trim().email('Please provide a valid email address').max(160),
  phone: optStr(40),
  volume: optStr(40),
  message: optStr(3000),
  uiLang: uiLangSchema,
  sourcePath: optStr(200),
})

export const inquiryStatusSchema = z.object({
  status: z.enum(['new', 'contacted', 'quoted', 'confirmed', 'cancelled']),
})

export const tripadvisorWebhookSchema = z.object({
  externalId: cleanStr(120).optional(),
  reviewerName: cleanStr(120).min(1, 'Reviewer name is required'),
  reviewDate: optStr(40),
  place: optStr(120),
  title: cleanStr(200).min(1, 'Review title is required'),
  img: optStr(300),
  content: cleanStr(4000).min(1, 'Review content is required'),
  rating: z.coerce.number().min(1).max(5).optional().default(5),
})
