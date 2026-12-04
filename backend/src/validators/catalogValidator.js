import { z } from 'zod'

export const toursQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  kind: z.enum(['all', 'inbound', 'tour', 'experience', 'car']).optional().default('all'),
  region: z.string().trim().max(60).optional().default(''),
  dest: z.string().trim().max(500).optional().default(''),
  len: z.string().trim().max(40).optional().default(''),
  style: z.string().trim().max(40).optional().default(''),
  lang: z.string().trim().max(10).optional().default('en'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(500).optional().default(24),
})

export const packagesQuerySchema = z.object({
  region: z.enum(['north', 'central', 'south']).optional(),
  len: z.enum(['w1', 'w2', 'w3']).optional(),
})

export const postsQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  topic: z.enum(['', 'dest', 'north', 'central', 'south', 'seasons', 'food', 'tips']).optional().default(''),
  type: z.enum(['', 'news', 'blog']).optional().default(''),
  lang: z.string().trim().max(10).optional().default('en'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(500).optional().default(12),
})

export const policyParamsSchema = z.object({
  slug: z.enum(['terms', 'privacy', 'payment', 'cancellation']),
})
