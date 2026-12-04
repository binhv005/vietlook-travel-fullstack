import { Router } from 'express'
import catalogRoutes from './catalogRoutes.js'
import inquiryRoutes from './inquiryRoutes.js'
import adminRoutes from './adminRoutes.js'
import webhookRoutes from './webhookRoutes.js'

const router = Router()

router.use('/', catalogRoutes)
router.use('/inquiries', inquiryRoutes)
router.use('/admin', adminRoutes)
router.use('/webhooks', webhookRoutes)

export default router
