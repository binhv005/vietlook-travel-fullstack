import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import * as adminRepo from '../repositories/adminRepository.js'
import * as catalogRepo from '../repositories/catalogRepository.js'
import * as inquiryRepo from '../repositories/inquiryRepository.js'
import { detectImageExtension } from '../middlewares/upload.js'
import { ApiError } from '../utils/ApiError.js'
import { hashPassword, verifyPassword } from '../utils/password.js'
import { SITE_SETTING_SCHEMAS } from '../validators/adminValidator.js'
import { deleteFromCloudinary, isCloudinaryEnabled, uploadBufferToCloudinary } from './cloudinaryService.js'
import { clearDemoInquiries, seedDemoInquiries } from '../../database/demoInquiries.js'

const ALLOWED_SETTING_KEYS = new Set(['contact', 'ratings', 'hero_slides', 'other_locations', 'stop_info'])
const isDupKey = (err) => err?.code === 11000

export async function login(email, password) {
  if (!env.jwtSecret) {
    throw ApiError.serviceUnavailable('JWT authentication is not configured')
  }
  const user = await adminRepo.findAdminUserByEmail(email)
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw ApiError.unauthorized('Invalid email or password')
  }
  if (!user.isActive) {
    throw ApiError.forbidden('This admin account has been deactivated')
  }

  const userId = String(user._id)
  await adminRepo.touchAdminLastLogin(userId)
  const token = jwt.sign(
    { sub: userId, email: user.email, role: user.role, tv: user.tokenVersion ?? 0 },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  )

  return {
    token,
    expiresIn: env.jwtExpiresIn,
    user: {
      id: userId,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  }
}

export async function getProfile(adminUser) {
  if (!adminUser?.id) return adminUser
  const user = await adminRepo.findAdminUserById(adminUser.id)
  if (!user) throw ApiError.unauthorized('Admin user not found')
  return user
}

export async function changePassword(adminId, currentPassword, newPassword) {
  const user = await adminRepo.getAdminUserWithHash(adminId)
  if (!user) throw ApiError.unauthorized('Admin user not found')
  if (!verifyPassword(currentPassword, user.passwordHash)) {
    throw ApiError.badRequest('Current password is incorrect')
  }
  await adminRepo.updateAdminPassword(adminId, hashPassword(newPassword))
  const nextTv = (user.tokenVersion ?? 0) + 1
  const token = env.jwtSecret
    ? jwt.sign({ sub: String(user._id), email: user.email, role: user.role, tv: nextTv }, env.jwtSecret, {
        expiresIn: env.jwtExpiresIn,
      })
    : undefined
  return { updated: true, ...(token ? { token } : {}) }
}

// ---------- Admin Users RBAC ----------
export async function listUsers() {
  return adminRepo.listAdminUsers()
}

export async function createUser(data) {
  const existing = await adminRepo.findAdminUserByEmail(data.email)
  if (existing) throw ApiError.conflict('An admin account with this email already exists')
  return adminRepo.createAdminUser({
    email: data.email,
    name: data.name,
    passwordHash: hashPassword(data.password),
    role: data.role,
    isActive: data.isActive,
  })
}

export async function updateUser(id, data, actorId) {
  const target = await adminRepo.findAdminUserById(id)
  if (!target) throw ApiError.notFound('Admin user not found')

  const demotingSelfOrLast =
    target.role === 'super_admin' &&
    ((data.role && data.role !== 'super_admin') || data.isActive === false) &&
    (await adminRepo.countActiveSuperAdmins(id)) === 0
  if (demotingSelfOrLast) {
    throw ApiError.badRequest('Cannot deactivate or demote the last active super_admin')
  }
  if (actorId && actorId === id && data.isActive === false) {
    throw ApiError.badRequest('You cannot deactivate your own active session account')
  }

  return adminRepo.updateAdminUser(id, {
    ...(data.name !== undefined ? { name: data.name } : {}),
    ...(data.role !== undefined ? { role: data.role } : {}),
    ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    ...(data.password ? { passwordHash: hashPassword(data.password) } : {}),
  })
}

export async function deleteUser(id, actorId) {
  if (actorId && actorId === id) {
    throw ApiError.badRequest('You cannot delete your own account')
  }
  const target = await adminRepo.findAdminUserById(id)
  if (!target) throw ApiError.notFound('Admin user not found')
  if (target.role === 'super_admin' && (await adminRepo.countActiveSuperAdmins(id)) === 0) {
    throw ApiError.badRequest('Cannot delete the last active super_admin')
  }
  return adminRepo.deleteAdminUser(id)
}

// ---------- Dashboard Stats ----------
export async function getDashboardStats() {
  return adminRepo.getDashboardStats()
}

export async function seedDemoData() {
  return seedDemoInquiries()
}

export async function clearDemoData() {
  return clearDemoInquiries()
}

// ---------- Inquiries ----------
export async function deleteInquiry(referenceCode) {
  const ok = await inquiryRepo.deleteInquiryByReference(referenceCode)
  if (!ok) throw ApiError.notFound('Inquiry not found')
  return { deleted: true }
}

// ---------- Tours ----------
export async function createTour(data) {
  if (await catalogRepo.getTourById(data.id)) {
    throw ApiError.conflict(`Tour with slug "${data.id}" already exists`)
  }
  await adminRepo.createTour(data)
  return catalogRepo.getTourById(data.id)
}

export async function updateTour(id, data) {
  const ok = await adminRepo.updateTour(id, data)
  if (!ok) throw ApiError.notFound('Tour not found')
  return catalogRepo.getTourById(id)
}

export async function deleteTour(id) {
  const ok = await adminRepo.deleteTour(id)
  if (!ok) throw ApiError.notFound('Tour not found')
  return { deleted: true }
}

// ---------- Packages ----------
export async function createPackage(data) {
  if (await catalogRepo.getPackageById(data.id)) {
    throw ApiError.conflict(`Package "${data.id}" already exists`)
  }
  await adminRepo.createPackage(data)
  return catalogRepo.getPackageById(data.id)
}

export async function updatePackage(id, data) {
  const ok = await adminRepo.updatePackage(id, data)
  if (!ok) throw ApiError.notFound('Package not found')
  return catalogRepo.getPackageById(id)
}

export async function deletePackage(id) {
  const ok = await adminRepo.deletePackage(id)
  if (!ok) throw ApiError.notFound('Package not found')
  return { deleted: true }
}

// ---------- Posts ----------
export async function createPost(data) {
  if (await catalogRepo.getPostBySlug(data.slug)) {
    throw ApiError.conflict(`Post "${data.slug}" already exists`)
  }
  await adminRepo.createPost(data)
  return catalogRepo.getPostBySlug(data.slug)
}

export async function updatePost(slug, data) {
  const ok = await adminRepo.updatePost(slug, data)
  if (!ok) throw ApiError.notFound('Article not found')
  return catalogRepo.getPostBySlug(slug)
}

export async function deletePost(slug) {
  const ok = await adminRepo.deletePost(slug)
  if (!ok) throw ApiError.notFound('Article not found')
  return { deleted: true }
}

// ---------- Destinations ----------
export async function listDestinations() {
  return adminRepo.listDestinationsAdmin()
}

export async function createDestination(data) {
  try {
    const id = await adminRepo.createDestination(data)
    return { id, ...data }
  } catch (err) {
    if (isDupKey(err)) {
      throw ApiError.conflict(`Destination "${data.name}" already exists in ${data.region}`)
    }
    throw err
  }
}

export async function updateDestination(id, data) {
  try {
    const ok = await adminRepo.updateDestination(id, data)
    if (!ok) throw ApiError.notFound('Destination not found')
    return { id, ...data }
  } catch (err) {
    if (isDupKey(err)) {
      throw ApiError.conflict(`Destination "${data.name}" already exists in ${data.region}`)
    }
    throw err
  }
}

export async function deleteDestination(id) {
  const ok = await adminRepo.deleteDestination(id)
  if (!ok) throw ApiError.notFound('Destination not found')
  return { deleted: true }
}

// ---------- Vehicles & Car Cities ----------
export async function createVehicle(data) {
  try {
    await adminRepo.upsertVehicle(data.key, data, true)
    return data
  } catch (err) {
    if (isDupKey(err)) {
      throw ApiError.conflict(`Vehicle "${data.key}" already exists`)
    }
    throw err
  }
}

export async function updateVehicle(key, data) {
  const ok = await adminRepo.upsertVehicle(key, data, false)
  if (!ok) throw ApiError.notFound('Vehicle not found')
  return { ...data, key }
}

export async function deleteVehicle(key) {
  const ok = await adminRepo.deleteVehicle(key)
  if (!ok) throw ApiError.notFound('Vehicle not found')
  return { deleted: true }
}

export async function createCarCity(data) {
  try {
    await adminRepo.upsertCarCity(data.slug, data, true)
    return data
  } catch (err) {
    if (isDupKey(err)) {
      throw ApiError.conflict(`Car city "${data.slug}" already exists`)
    }
    throw err
  }
}

export async function updateCarCity(slug, data) {
  const ok = await adminRepo.upsertCarCity(slug, data, false)
  if (!ok) throw ApiError.notFound('Car city not found')
  return { ...data, slug }
}

export async function deleteCarCity(slug) {
  const ok = await adminRepo.deleteCarCity(slug)
  if (!ok) throw ApiError.notFound('Car city not found')
  return { deleted: true }
}

// ---------- Fast-Track ----------
export async function updateFastTrack(id, data) {
  const ok = await adminRepo.updateFastTrackPackage(id, data)
  if (!ok) throw ApiError.notFound('Fast-track package not found')
  const catalog = await catalogRepo.getFastTrackCatalog()
  return catalog.packages.find((p) => p.n === id)
}

// ---------- Experiences ----------
export async function listExperiences() {
  return adminRepo.listExperiencesAdmin()
}

export async function createExperience(data) {
  try {
    const id = await adminRepo.createExperience(data)
    return { id, ...data }
  } catch (err) {
    if (isDupKey(err)) {
      throw ApiError.conflict('Experience with this title already exists in category')
    }
    throw err
  }
}

export async function updateExperience(id, data) {
  try {
    const ok = await adminRepo.updateExperience(id, data)
    if (!ok) throw ApiError.notFound('Experience not found')
    return { id, ...data }
  } catch (err) {
    if (isDupKey(err)) {
      throw ApiError.conflict('Experience with this title already exists in category')
    }
    throw err
  }
}

export async function deleteExperience(id) {
  const ok = await adminRepo.deleteExperience(id)
  if (!ok) throw ApiError.notFound('Experience not found')
  return { deleted: true }
}

// ---------- Reviews ----------
export async function listReviews() {
  return adminRepo.listAllReviewsAdmin()
}

export async function createReview(data) {
  const id = await adminRepo.createReviewAdmin(data)
  return { id, ...data }
}

export async function updateReview(id, data) {
  const ok = await adminRepo.updateReviewAdmin(id, data)
  if (!ok) throw ApiError.notFound('Review not found')
  return { id, ...data }
}

export async function deleteReview(id) {
  const ok = await adminRepo.deleteReviewAdmin(id)
  if (!ok) throw ApiError.notFound('Review not found')
  return { deleted: true }
}

// ---------- Partner Projects ----------
export async function createPartnerProject(data) {
  try {
    const id = await adminRepo.createPartnerProject(data)
    return { id, ...data }
  } catch (err) {
    if (isDupKey(err)) {
      throw ApiError.conflict('A partner project with this image already exists')
    }
    throw err
  }
}

export async function updatePartnerProject(id, data) {
  try {
    const ok = await adminRepo.updatePartnerProject(id, data)
    if (!ok) throw ApiError.notFound('Partner project not found')
    return { id, ...data }
  } catch (err) {
    if (isDupKey(err)) {
      throw ApiError.conflict('A partner project with this image already exists')
    }
    throw err
  }
}

export async function deletePartnerProject(id) {
  const ok = await adminRepo.deletePartnerProject(id)
  if (!ok) throw ApiError.notFound('Partner project not found')
  return { deleted: true }
}

// ---------- Policies & Site Settings ----------
export async function listPolicies() {
  return adminRepo.listPoliciesAdmin()
}

export async function updatePolicy(slug, data) {
  const ok = await adminRepo.updatePolicy(slug, data)
  if (!ok) throw ApiError.notFound('Policy not found')
  return catalogRepo.getPolicyBySlug(slug)
}

export async function updateSiteSetting(key, value) {
  if (!ALLOWED_SETTING_KEYS.has(key)) {
    throw ApiError.badRequest(`Unsupported site setting key: ${key}`)
  }
  const schema = SITE_SETTING_SCHEMAS[key]
  const parsed = schema.safeParse(value)
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'value',
      message: issue.message,
    }))
    throw new ApiError(400, 'VALIDATION_ERROR', `Invalid setting payload for "${key}"`, details)
  }
  return adminRepo.updateSiteSetting(key, parsed.data)
}

// ---------- Media Library ----------
export async function listMedia() {
  return adminRepo.listMediaFiles()
}

export async function saveUploadedMedia(file, adminId) {
  if (!file || !file.buffer) throw ApiError.badRequest('No image file uploaded')
  const ext = detectImageExtension(file.buffer)
  if (!ext) {
    throw ApiError.badRequest('Invalid or unsupported image file signature')
  }
  if (isCloudinaryEnabled()) {
    const uploaded = await uploadBufferToCloudinary(file.buffer, file.originalname)
    return adminRepo.createMediaFile({
      filename: uploaded.publicId,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: uploaded.bytes || file.size,
      url: uploaded.url,
      publicId: uploaded.publicId,
      uploadedBy: adminId || null,
    })
  }
  fs.mkdirSync(env.uploadsDir, { recursive: true })
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`
  const filePath = path.join(env.uploadsDir, filename)
  fs.writeFileSync(filePath, file.buffer)
  try {
    return await adminRepo.createMediaFile({
      filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      url: `/uploads/${filename}`,
      publicId: null,
      uploadedBy: adminId || null,
    })
  } catch (err) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
    throw err
  }
}

export async function deleteMedia(id) {
  const media = await adminRepo.findMediaById(id)
  if (!media) throw ApiError.notFound('Media file not found')
  if (media.publicId) {
    await deleteFromCloudinary(media.publicId)
  } else {
    const safeName = path.basename(media.filename)
    const filePath = path.join(env.uploadsDir, safeName)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
  }
  await adminRepo.deleteMediaById(id)
  return { deleted: true }
}
