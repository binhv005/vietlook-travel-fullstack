import * as inquiryService from '../services/inquiryService.js'
import * as adminService from '../services/adminService.js'
import * as catalogService from '../services/catalogService.js'
import { ApiError } from '../utils/ApiError.js'
import { sendCreated, sendOk } from '../utils/response.js'

// ---------- Auth ----------
export const login = async (req, res) => sendOk(res, await adminService.login(req.validatedBody.email, req.validatedBody.password))
export const me = async (req, res) => sendOk(res, await adminService.getProfile(req.adminUser))
export const changePassword = async (req, res) => {
  if (!req.adminUser?.id) {
    throw ApiError.badRequest('Password cannot be changed when authenticated via API key')
  }
  const { currentPassword, newPassword } = req.validatedBody
  return sendOk(res, await adminService.changePassword(req.adminUser.id, currentPassword, newPassword))
}

// ---------- Dashboard Stats ----------
export const stats = async (req, res) => {
  const data = await adminService.getDashboardStats()
  if (req.adminUser?.role !== 'super_admin') {
    return sendOk(res, { ...data, recentInquiries: [] })
  }
  return sendOk(res, data)
}
export const seedDemoData = async (_req, res) => sendOk(res, await adminService.seedDemoData())
export const clearDemoData = async (_req, res) => sendOk(res, await adminService.clearDemoData())

// ---------- Admin Users (super_admin) ----------
export const listUsers = async (_req, res) => sendOk(res, await adminService.listUsers())
export const createUser = async (req, res) => sendCreated(res, await adminService.createUser(req.validatedBody))
export const updateUser = async (req, res) => sendOk(res, await adminService.updateUser(req.params.id, req.validatedBody, req.adminUser.id))
export const deleteUser = async (req, res) => sendOk(res, { deleted: await adminService.deleteUser(req.params.id, req.adminUser.id) })

// ---------- Inquiries ----------
export const listInquiries = async (req, res) => {
  const { items, total, page, limit, pages } = await inquiryService.listAdminInquiries(req.validatedQuery)
  return sendOk(res, items, { total, page, limit, pages })
}
export const getInquiry = async (req, res) => sendOk(res, await inquiryService.getAdminInquiryDetail(req.params.referenceCode))
export const updateStatus = async (req, res) =>
  sendOk(res, await inquiryService.updateAdminInquiryStatus(req.params.referenceCode, req.validatedBody.status))
export const deleteInquiry = async (req, res) => sendOk(res, await adminService.deleteInquiry(req.params.referenceCode))

// ---------- Tours ----------
export const createTour = async (req, res) => sendCreated(res, await adminService.createTour(req.validatedBody))
export const updateTour = async (req, res) => sendOk(res, await adminService.updateTour(req.params.id, req.validatedBody))
export const deleteTour = async (req, res) => sendOk(res, await adminService.deleteTour(req.params.id))

// ---------- Packages ----------
export const createPackage = async (req, res) => sendCreated(res, await adminService.createPackage(req.validatedBody))
export const updatePackage = async (req, res) => sendOk(res, await adminService.updatePackage(req.params.id, req.validatedBody))
export const deletePackage = async (req, res) => sendOk(res, await adminService.deletePackage(req.params.id))

// ---------- Posts ----------
export const createPost = async (req, res) => sendCreated(res, await adminService.createPost(req.validatedBody))
export const updatePost = async (req, res) => sendOk(res, await adminService.updatePost(req.params.slug, req.validatedBody))
export const deletePost = async (req, res) => sendOk(res, await adminService.deletePost(req.params.slug))

// ---------- Destinations ----------
export const listDestinations = async (_req, res) => sendOk(res, await adminService.listDestinations())
export const createDestination = async (req, res) => sendCreated(res, await adminService.createDestination(req.validatedBody))
export const updateDestination = async (req, res) => sendOk(res, await adminService.updateDestination(req.params.id, req.validatedBody))
export const deleteDestination = async (req, res) => sendOk(res, await adminService.deleteDestination(req.params.id))

// ---------- Vehicles & Car Cities ----------
export const createVehicle = async (req, res) => sendCreated(res, await adminService.createVehicle(req.validatedBody))
export const updateVehicle = async (req, res) => sendOk(res, await adminService.updateVehicle(req.params.key, req.validatedBody))
export const deleteVehicle = async (req, res) => sendOk(res, await adminService.deleteVehicle(req.params.key))

export const createCarCity = async (req, res) => sendCreated(res, await adminService.createCarCity(req.validatedBody))
export const updateCarCity = async (req, res) => sendOk(res, await adminService.updateCarCity(req.params.slug, req.validatedBody))
export const deleteCarCity = async (req, res) => sendOk(res, await adminService.deleteCarCity(req.params.slug))

// ---------- Fast-Track ----------
export const updateFastTrack = async (req, res) => {
  const id = req.validatedParams?.id ?? Number(req.params.id)
  return sendOk(res, await adminService.updateFastTrack(id, req.validatedBody))
}

// ---------- Experiences ----------
export const listExperiences = async (_req, res) => sendOk(res, await adminService.listExperiences())
export const createExperience = async (req, res) => sendCreated(res, await adminService.createExperience(req.validatedBody))
export const updateExperience = async (req, res) => sendOk(res, await adminService.updateExperience(req.params.id, req.validatedBody))
export const deleteExperience = async (req, res) => sendOk(res, await adminService.deleteExperience(req.params.id))

// ---------- Reviews ----------
export const listReviews = async (_req, res) => sendOk(res, await adminService.listReviews())
export const createReview = async (req, res) => sendCreated(res, await adminService.createReview(req.validatedBody))
export const updateReview = async (req, res) => sendOk(res, await adminService.updateReview(req.params.id, req.validatedBody))
export const deleteReview = async (req, res) => sendOk(res, await adminService.deleteReview(req.params.id))

// ---------- Partner Projects ----------
export const createPartnerProject = async (req, res) => sendCreated(res, await adminService.createPartnerProject(req.validatedBody))
export const updatePartnerProject = async (req, res) => sendOk(res, await adminService.updatePartnerProject(req.params.id, req.validatedBody))
export const deletePartnerProject = async (req, res) => sendOk(res, await adminService.deletePartnerProject(req.params.id))

// ---------- Policies & Site Settings ----------
export const listPolicies = async (_req, res) => sendOk(res, await adminService.listPolicies())
export const updatePolicy = async (req, res) => sendOk(res, await adminService.updatePolicy(req.params.slug, req.validatedBody))

export const getSiteSettings = async (_req, res) => sendOk(res, await catalogService.getSiteConfig())
export const updateSiteSetting = async (req, res) => sendOk(res, await adminService.updateSiteSetting(req.params.key, req.validatedBody.value))

// ---------- Media Library ----------
export const listMedia = async (_req, res) => sendOk(res, await adminService.listMedia())
export const uploadMedia = async (req, res) => sendCreated(res, await adminService.saveUploadedMedia(req.file, req.adminUser?.id))
export const deleteMedia = async (req, res) => sendOk(res, await adminService.deleteMedia(req.params.id))
