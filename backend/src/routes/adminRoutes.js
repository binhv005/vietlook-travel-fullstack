import { Router } from 'express'
import * as ctrl from '../controllers/adminController.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { requireAdminAuth, requireRole } from '../middlewares/auth.js'
import { loginRateLimiter } from '../middlewares/rateLimiter.js'
import { uploadImageMiddleware } from '../middlewares/upload.js'
import { validate } from '../middlewares/validate.js'
import { policyParamsSchema } from '../validators/catalogValidator.js'
import { inquiryStatusSchema } from '../validators/inquiryValidator.js'
import {
  adminInquiriesSearchSchema,
  carCityWriteSchema,
  changePasswordSchema,
  createAdminUserSchema,
  destinationWriteSchema,
  experienceWriteSchema,
  fastTrackIdParamsSchema,
  fastTrackUpdateSchema,
  loginSchema,
  packageWriteSchema,
  partnerProjectWriteSchema,
  policyUpdateSchema,
  postUpdateSchema,
  postWriteSchema,
  reviewWriteSchema,
  siteSettingUpdateSchema,
  tourUpdateSchema,
  tourWriteSchema,
  updateAdminUserSchema,
  vehicleWriteSchema,
} from '../validators/adminValidator.js'

const router = Router()

// Public auth endpoint (dedicated rate limiter separate from public inquiries)
router.post('/auth/login', loginRateLimiter, validate(loginSchema), asyncHandler(ctrl.login))

// Protected Admin endpoints
router.use(requireAdminAuth)

router.get('/auth/me', asyncHandler(ctrl.me))
router.post('/auth/change-password', validate(changePasswordSchema), asyncHandler(ctrl.changePassword))

router.get('/stats', asyncHandler(ctrl.stats))
router.post('/demo-data', requireRole('super_admin'), asyncHandler(ctrl.seedDemoData))
router.delete('/demo-data', requireRole('super_admin'), asyncHandler(ctrl.clearDemoData))

// Admin Users (super_admin only)
router.get('/users', requireRole('super_admin'), asyncHandler(ctrl.listUsers))
router.post('/users', requireRole('super_admin'), validate(createAdminUserSchema), asyncHandler(ctrl.createUser))
router.put('/users/:id', requireRole('super_admin'), validate(updateAdminUserSchema), asyncHandler(ctrl.updateUser))
router.delete('/users/:id', requireRole('super_admin'), asyncHandler(ctrl.deleteUser))

// Inquiries (contains customer PII - super_admin only)
router.get('/inquiries', requireRole('super_admin'), validate(adminInquiriesSearchSchema, 'query'), asyncHandler(ctrl.listInquiries))
router.get('/inquiries/:referenceCode', requireRole('super_admin'), asyncHandler(ctrl.getInquiry))
router.patch('/inquiries/:referenceCode/status', requireRole('super_admin'), validate(inquiryStatusSchema), asyncHandler(ctrl.updateStatus))
router.delete('/inquiries/:referenceCode', requireRole('super_admin'), asyncHandler(ctrl.deleteInquiry))

// Tours
router.post('/tours', validate(tourWriteSchema), asyncHandler(ctrl.createTour))
router.put('/tours/:id', validate(tourUpdateSchema), asyncHandler(ctrl.updateTour))
router.delete('/tours/:id', asyncHandler(ctrl.deleteTour))

// Packages
router.post('/packages', validate(packageWriteSchema), asyncHandler(ctrl.createPackage))
router.put('/packages/:id', validate(packageWriteSchema), asyncHandler(ctrl.updatePackage))
router.delete('/packages/:id', asyncHandler(ctrl.deletePackage))

// Posts
router.post('/posts', validate(postWriteSchema), asyncHandler(ctrl.createPost))
router.put('/posts/:slug', validate(postUpdateSchema), asyncHandler(ctrl.updatePost))
router.delete('/posts/:slug', asyncHandler(ctrl.deletePost))

// Destinations
router.get('/destinations', asyncHandler(ctrl.listDestinations))
router.post('/destinations', validate(destinationWriteSchema), asyncHandler(ctrl.createDestination))
router.put('/destinations/:id', validate(destinationWriteSchema), asyncHandler(ctrl.updateDestination))
router.delete('/destinations/:id', asyncHandler(ctrl.deleteDestination))

// Vehicles & Car Cities
router.post('/vehicles', validate(vehicleWriteSchema), asyncHandler(ctrl.createVehicle))
router.put('/vehicles/:key', validate(vehicleWriteSchema), asyncHandler(ctrl.updateVehicle))
router.delete('/vehicles/:key', asyncHandler(ctrl.deleteVehicle))

router.post('/car-cities', validate(carCityWriteSchema), asyncHandler(ctrl.createCarCity))
router.put('/car-cities/:slug', validate(carCityWriteSchema), asyncHandler(ctrl.updateCarCity))
router.delete('/car-cities/:slug', asyncHandler(ctrl.deleteCarCity))

// Fast-Track
router.put('/fast-track/:id', validate(fastTrackIdParamsSchema, 'params'), validate(fastTrackUpdateSchema), asyncHandler(ctrl.updateFastTrack))

// Experiences
router.get('/experiences', asyncHandler(ctrl.listExperiences))
router.post('/experiences', validate(experienceWriteSchema), asyncHandler(ctrl.createExperience))
router.put('/experiences/:id', validate(experienceWriteSchema), asyncHandler(ctrl.updateExperience))
router.delete('/experiences/:id', asyncHandler(ctrl.deleteExperience))

// Reviews
router.get('/reviews', asyncHandler(ctrl.listReviews))
router.post('/reviews', validate(reviewWriteSchema), asyncHandler(ctrl.createReview))
router.put('/reviews/:id', validate(reviewWriteSchema), asyncHandler(ctrl.updateReview))
router.delete('/reviews/:id', asyncHandler(ctrl.deleteReview))

// Partner Projects
router.post('/partner-projects', validate(partnerProjectWriteSchema), asyncHandler(ctrl.createPartnerProject))
router.put('/partner-projects/:id', validate(partnerProjectWriteSchema), asyncHandler(ctrl.updatePartnerProject))
router.delete('/partner-projects/:id', asyncHandler(ctrl.deletePartnerProject))

// Policies & Site Settings (super_admin only)
router.get('/policies', requireRole('super_admin'), asyncHandler(ctrl.listPolicies))
router.put('/policies/:slug', requireRole('super_admin'), validate(policyParamsSchema, 'params'), validate(policyUpdateSchema), asyncHandler(ctrl.updatePolicy))

router.get('/site-settings', requireRole('super_admin'), asyncHandler(ctrl.getSiteSettings))
router.put('/site-settings/:key', requireRole('super_admin'), validate(siteSettingUpdateSchema), asyncHandler(ctrl.updateSiteSetting))

// Media Library
router.get('/media', asyncHandler(ctrl.listMedia))
router.post('/media', uploadImageMiddleware, asyncHandler(ctrl.uploadMedia))
router.delete('/media/:id', asyncHandler(ctrl.deleteMedia))

export default router
