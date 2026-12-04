import { z } from 'zod'
import { sanitizeRichHtml } from '../utils/sanitizeHtml.js'

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required').max(200),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(200),
})

export const createAdminUserSchema = z.object({
  email: z.string().trim().email('Valid email is required').max(160),
  name: z.string().trim().min(2, 'Name is required').max(120),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
  role: z.enum(['super_admin', 'editor']).default('editor'),
  isActive: z.boolean().optional().default(true),
})

export const updateAdminUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  role: z.enum(['super_admin', 'editor']).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(200).optional(),
})

export const adminInquiriesSearchSchema = z.object({
  type: z.enum(['', 'trip-plan', 'booking', 'car-quote', 'fast-track', 'partner']).optional().default(''),
  status: z.enum(['', 'new', 'contacted', 'quoted', 'confirmed', 'cancelled']).optional().default(''),
  q: z.string().trim().max(120).optional().default(''),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
})

export const tourWriteSchema = z.object({
  id: z.string().trim().min(2).max(180).regex(slugRegex, 'Slug must use lowercase letters, numbers, and hyphens'),
  code: z.string().trim().max(40).nullable().optional(),
  title: z.string().trim().min(3, 'Title is required').max(300),
  kind: z.enum(['tour', 'experience', 'car']).default('tour'),
  lang: z.string().trim().max(10).default('en'),
  days: z.coerce.number().int().min(0).max(365).nullable().optional(),
  nights: z.coerce.number().int().min(0).max(365).nullable().optional(),
  priceFrom: z.coerce.number().min(0).nullable().optional(),
  currency: z.string().trim().max(10).nullable().optional(),
  img: z.string().trim().max(500).nullable().optional(),
  summary: z.string().trim().max(2000).nullable().optional(),
  modified: z.string().trim().max(30).nullable().optional(),
  regions: z.array(z.enum(['north', 'central', 'south'])).default([]),
  types: z.array(z.string().trim().min(1).max(100)).default([]),
  inclusions: z.array(z.string().trim()).default([]),
  exclusions: z.array(z.string().trim()).default([]),
  children: z.array(z.string().trim()).default([]),
  cancellation: z.array(z.string().trim()).default([]),
  outline: z.array(z.string().trim()).default([]),
  html: z.string().max(500000).default('').transform(sanitizeRichHtml),
})

export const tourUpdateSchema = z.object({
  id: z.string().trim().min(2).max(180).regex(slugRegex, 'Slug must use lowercase letters, numbers, and hyphens').optional(),
  code: z.string().trim().max(40).nullable().optional(),
  title: z.string().trim().min(3, 'Title is required').max(300),
  kind: z.enum(['tour', 'experience', 'car']).default('tour'),
  lang: z.string().trim().max(10).optional(),
  days: z.coerce.number().int().min(0).max(365).nullable().optional(),
  nights: z.coerce.number().int().min(0).max(365).nullable().optional(),
  priceFrom: z.coerce.number().min(0).nullable().optional(),
  currency: z.string().trim().max(10).nullable().optional(),
  img: z.string().trim().max(500).nullable().optional(),
  summary: z.string().trim().max(2000).nullable().optional(),
  modified: z.string().trim().max(30).nullable().optional(),
  regions: z.array(z.enum(['north', 'central', 'south'])).optional(),
  types: z.array(z.string().trim().min(1).max(100)).optional(),
  inclusions: z.array(z.string().trim()).optional(),
  exclusions: z.array(z.string().trim()).optional(),
  children: z.array(z.string().trim()).optional(),
  cancellation: z.array(z.string().trim()).optional(),
  outline: z.array(z.string().trim()).optional(),
  html: z.string().max(500000).default('').transform(sanitizeRichHtml),
})

export const packageWriteSchema = z.object({
  id: z.string().trim().min(2).max(120).regex(slugRegex, 'ID must be lowercase slug'),
  title: z.string().trim().min(3).max(300),
  desc: z.string().trim().max(2000).default(''),
  route: z.string().trim().min(2).max(300),
  days: z.coerce.number().int().min(1).max(90),
  nights: z.coerce.number().int().min(0).max(90),
  price: z.coerce.number().min(0),
  oldPrice: z.coerce.number().min(0).nullable().optional(),
  img: z.string().trim().min(1).max(500),
  featured: z.boolean().default(false),
  regions: z.array(z.enum(['north', 'central', 'south'])).min(1, 'Select at least one region'),
  highlights: z.array(z.string().trim().min(1)).default([]),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
})

export const postWriteSchema = z.object({
  slug: z.string().trim().min(2).max(200).regex(slugRegex, 'Slug must use lowercase letters, numbers, and hyphens'),
  title: z.string().trim().min(3).max(300),
  date: z.string().trim().max(30).nullable().optional(),
  lang: z.string().trim().max(10).default('en'),
  categories: z.array(z.string().trim().min(1)).default(['Blog']),
  topics: z.array(z.enum(['north', 'central', 'south', 'food', 'seasons', 'tips'])).default([]),
  img: z.string().trim().max(500).nullable().optional(),
  excerpt: z.string().trim().max(2000).nullable().optional(),
  html: z.string().max(500000).default('').transform(sanitizeRichHtml),
})

export const postUpdateSchema = z.object({
  slug: z.string().trim().min(2).max(200).regex(slugRegex, 'Slug must use lowercase letters, numbers, and hyphens').optional(),
  title: z.string().trim().min(3).max(300),
  date: z.string().trim().max(30).nullable().optional(),
  lang: z.string().trim().max(10).optional(),
  categories: z.array(z.string().trim().min(1)).optional(),
  topics: z.array(z.enum(['north', 'central', 'south', 'food', 'seasons', 'tips'])).optional(),
  img: z.string().trim().max(500).nullable().optional(),
  excerpt: z.string().trim().max(2000).nullable().optional(),
  html: z.string().max(500000).default('').transform(sanitizeRichHtml),
})

export const destinationWriteSchema = z.object({
  region: z.enum(['north', 'central', 'south']),
  name: z.string().trim().min(2).max(120),
  img: z.string().trim().min(1).max(500),
  tags: z.array(z.string().trim().min(1)).default([]),
  more: z.coerce.number().int().min(0).max(999).default(0),
  desc: z.string().trim().min(2).max(1000),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
})

export const vehicleWriteSchema = z.object({
  key: z.string().trim().min(2).max(60).regex(slugRegex),
  name: z.string().trim().min(2).max(120),
  seats: z.coerce.number().int().min(1).max(100),
  models: z.string().trim().min(2).max(300),
  img: z.string().trim().min(1).max(500),
  studio: z.boolean().default(true),
  thumbs: z.array(z.string().trim()).default([]),
  price: z.coerce.number().min(0).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
})

export const carCityWriteSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(slugRegex),
  name: z.string().trim().min(2).max(120),
  type: z.string().trim().min(2).max(120),
  airport: z.string().trim().min(2).max(200),
  img: z.string().trim().min(1).max(500),
  tile: z.string().trim().min(1).max(500),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
})

export const fastTrackIdParamsSchema = z.object({
  id: z.coerce.number().int().min(1, 'Fast-track package ID must be a positive integer'),
})

export const fastTrackUpdateSchema = z.object({
  group: z.enum(['arrival', 'departure', 'extra']),
  en: z.string().trim().min(2).max(200),
  zh: z.string().trim().min(1).max(200),
  desc: z.object({
    en: z.string().trim().min(2).max(500),
    zh: z.string().trim().min(1).max(500),
  }),
  prices: z.record(z.string().trim().min(3).max(5), z.coerce.number().min(0).nullable()),
})

export const experienceWriteSchema = z.object({
  category: z.enum(['culture', 'cruises']),
  title: z.string().trim().min(2).max(240),
  img: z.string().trim().min(1).max(500),
  price: z.coerce.number().min(0).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
})

export const reviewWriteSchema = z.object({
  name: z.string().trim().min(2).max(120),
  date: z.string().trim().max(40).default(''),
  place: z.string().trim().max(120).default('Vietnam'),
  title: z.string().trim().min(2).max(200),
  img: z.string().trim().max(500).default('/img/tour/ha-long.webp'),
  text: z.string().trim().min(4).max(4000),
  rating: z.coerce.number().min(1).max(5).default(5),
  source: z.enum(['tripadvisor', 'google', 'direct']).default('tripadvisor'),
  isPublished: z.boolean().default(true),
})

export const partnerProjectWriteSchema = z.object({
  title: z.string().trim().max(240).nullable().optional(),
  img: z.string().trim().min(1).max(500),
  summary: z.string().trim().max(2000).nullable().optional(),
  isPending: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
})

export const policyUpdateSchema = z.object({
  title: z.string().trim().min(2).max(200),
  html: z.string().max(500000).default('').transform(sanitizeRichHtml),
  modified: z.string().trim().max(40).nullable().optional(),
  isPending: z.boolean().default(false),
})

export const siteSettingUpdateSchema = z.object({
  value: z.unknown().refine((v) => v !== undefined, 'Setting value is required'),
})

export const SITE_SETTING_SCHEMAS = {
  contact: z
    .object({
      phone: z.string().trim().max(40),
      email: z.string().trim().email('Valid contact email is required').max(160),
      address: z.string().trim().max(300).optional(),
      companyEn: z.string().trim().max(200).optional(),
      companyVi: z.string().trim().max(200).optional(),
      phoneHref: z.string().trim().max(80).optional(),
      whatsapp: z.string().trim().max(200).optional(),
      businessNo: z.string().trim().max(120).optional(),
      licenseNo: z.string().trim().max(120).optional(),
    })
    .passthrough(),
  ratings: z.array(
    z
      .object({
        id: z.string().trim().min(1),
        name: z.string().trim().min(1),
        score: z.union([z.string(), z.number()]),
        count: z.coerce.number().int().min(0),
        label: z.string().optional(),
        href: z.string().optional(),
      })
      .passthrough(),
  ),
  hero_slides: z
    .array(
      z
        .object({
          img: z.string().trim().min(1),
          place: z.string().trim().min(1),
          region: z.enum(['north', 'central', 'south']).optional(),
        })
        .passthrough(),
    )
    .min(1, 'At least one hero slide is required'),
  other_locations: z
    .object({
      count: z.coerce.number().int().min(0),
      avatars: z.array(z.string().trim().min(1)),
    })
    .passthrough(),
  stop_info: z.record(
    z.string().trim().min(1),
    z
      .object({
        img: z.string().optional(),
        en: z.string().optional(),
        zh: z.string().optional(),
      })
      .passthrough(),
  ),
}
