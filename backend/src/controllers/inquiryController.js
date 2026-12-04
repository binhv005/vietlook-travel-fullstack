import * as inquiryService from '../services/inquiryService.js'
import { sendCreated } from '../utils/response.js'

const publicReceipt = ({ referenceCode, type, status, createdAt, estimatedPriceUsd, tourTitle }) => ({
  referenceCode,
  type,
  status,
  createdAt,
  ...(estimatedPriceUsd !== undefined && estimatedPriceUsd !== null ? { estimatedPriceUsd } : {}),
  ...(tourTitle ? { tourTitle } : {}),
})

export const tripPlan = async (req, res) => {
  const result = await inquiryService.submitTripPlan(req.validatedBody)
  return sendCreated(res, publicReceipt(result))
}

export const tourBooking = async (req, res) => {
  const result = await inquiryService.submitTourBooking(req.validatedBody)
  return sendCreated(res, publicReceipt(result))
}

export const carQuote = async (req, res) => {
  const result = await inquiryService.submitCarQuote(req.validatedBody)
  return sendCreated(res, publicReceipt(result))
}

export const fastTrack = async (req, res) => {
  const result = await inquiryService.submitFastTrack(req.validatedBody)
  return sendCreated(res, publicReceipt(result))
}

export const partner = async (req, res) => {
  const result = await inquiryService.submitPartnerApplication(req.validatedBody)
  return sendCreated(res, publicReceipt(result))
}
