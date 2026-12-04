import * as catalogService from '../services/catalogService.js'
import { sendOk } from '../utils/response.js'

export const health = async (_req, res) => {
  const data = await catalogService.getHealth()
  return sendOk(res, data, undefined, data.database === 'connected' ? 200 : 503)
}

export const siteConfig = async (_req, res) => sendOk(res, await catalogService.getSiteConfig())

export const destinations = async (_req, res) => sendOk(res, await catalogService.getDestinations())

export const packages = async (req, res) => sendOk(res, await catalogService.listPackages(req.validatedQuery))

export const packageDetail = async (req, res) => sendOk(res, await catalogService.getPackageDetail(req.params.id))

export const tours = async (req, res) => {
  const { items, meta } = await catalogService.queryTours(req.validatedQuery)
  return sendOk(res, items, meta)
}

export const tourDetail = async (req, res) => sendOk(res, await catalogService.getTourDetail(req.params.id))

export const carsOverview = async (req, res) => sendOk(res, await catalogService.getCarsOverview(req.query.city))

export const fastTrack = async (req, res) => sendOk(res, await catalogService.getFastTrack(req.query.group))

export const experiences = async (_req, res) => sendOk(res, await catalogService.getExperiences())

export const reviews = async (_req, res) => sendOk(res, await catalogService.getReviews())

export const partnerProjects = async (_req, res) => sendOk(res, await catalogService.getPartnerProjects())

export const policy = async (req, res) => sendOk(res, await catalogService.getPolicy(req.validatedParams.slug))

export const posts = async (req, res) => {
  const { items, meta } = await catalogService.queryPosts(req.validatedQuery)
  return sendOk(res, items, meta)
}

export const postDetail = async (req, res) => sendOk(res, await catalogService.getPostDetail(req.params.slug))
