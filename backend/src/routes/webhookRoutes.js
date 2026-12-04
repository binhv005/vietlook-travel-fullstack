import { Router } from 'express'
import * as ctrl from '../controllers/webhookController.js'
import { requireWebhookSecret } from '../middlewares/auth.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { validate } from '../middlewares/validate.js'
import { tripadvisorWebhookSchema } from '../validators/inquiryValidator.js'

const router = Router()

router.post('/tripadvisor', requireWebhookSecret, validate(tripadvisorWebhookSchema), asyncHandler(ctrl.tripadvisorReview))

export default router
