import { Router } from 'express'
import * as ctrl from '../controllers/catalogController.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { validate } from '../middlewares/validate.js'
import { packagesQuerySchema, policyParamsSchema, postsQuerySchema, toursQuerySchema } from '../validators/catalogValidator.js'

const router = Router()

router.get('/health', asyncHandler(ctrl.health))
router.get('/site-config', asyncHandler(ctrl.siteConfig))
router.get('/destinations', asyncHandler(ctrl.destinations))
router.get('/packages', validate(packagesQuerySchema, 'query'), asyncHandler(ctrl.packages))
router.get('/packages/:id', asyncHandler(ctrl.packageDetail))
router.get('/tours', validate(toursQuerySchema, 'query'), asyncHandler(ctrl.tours))
router.get('/tours/:id', asyncHandler(ctrl.tourDetail))
router.get('/cars/overview', asyncHandler(ctrl.carsOverview))
router.get('/fast-track', asyncHandler(ctrl.fastTrack))
router.get('/experiences', asyncHandler(ctrl.experiences))
router.get('/reviews', asyncHandler(ctrl.reviews))
router.get('/partner-projects', asyncHandler(ctrl.partnerProjects))
router.get('/policies/:slug', validate(policyParamsSchema, 'params'), asyncHandler(ctrl.policy))
router.get('/posts', validate(postsQuerySchema, 'query'), asyncHandler(ctrl.posts))
router.get('/posts/:slug', asyncHandler(ctrl.postDetail))

export default router
