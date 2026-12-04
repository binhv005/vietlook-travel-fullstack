import * as inquiryService from '../services/inquiryService.js'
import { sendCreated, sendOk } from '../utils/response.js'

export const tripadvisorReview = async (req, res) => {
  const result = await inquiryService.handleTripAdvisorWebhook(req.validatedBody)
  if (result.duplicate) {
    return sendOk(res, { id: result.id, duplicate: true })
  }
  return sendCreated(res, { id: result.id, duplicate: false })
}
