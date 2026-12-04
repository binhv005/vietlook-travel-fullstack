import { Router } from 'express'
import * as ctrl from '../controllers/inquiryController.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { validate } from '../middlewares/validate.js'
import { inquiryRateLimiter } from '../middlewares/rateLimiter.js'
import {
  carQuoteSchema,
  fastTrackSchema,
  partnerSchema,
  tourBookingSchema,
  tripPlanSchema,
} from '../validators/inquiryValidator.js'

const router = Router()

router.use(inquiryRateLimiter)

router.post('/trip-plan', validate(tripPlanSchema), asyncHandler(ctrl.tripPlan))
router.post('/booking', validate(tourBookingSchema), asyncHandler(ctrl.tourBooking))
router.post('/car-quote', validate(carQuoteSchema), asyncHandler(ctrl.carQuote))
router.post('/fast-track', validate(fastTrackSchema), asyncHandler(ctrl.fastTrack))
router.post('/partner', validate(partnerSchema), asyncHandler(ctrl.partner))

export default router
