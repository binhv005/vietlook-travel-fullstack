import * as catalogRepo from '../repositories/catalogRepository.js'
import * as inquiryRepo from '../repositories/inquiryRepository.js'
import { sendTelegramMessage } from './telegramService.js'
import { ApiError } from '../utils/ApiError.js'

async function notifyTelegram(inquiryId, message) {
  const res = await sendTelegramMessage(message)
  if (res.sent) {
    await inquiryRepo.markTelegramSent(inquiryId)
  }
}

export async function submitTripPlan(data) {
  const result = await inquiryRepo.createTripPlanInquiry(data)
  await notifyTelegram(
    result.id,
    `[Vietlook Trip Plan] ${result.referenceCode}\nName: ${data.name}\nEmail: ${data.email}\nPax: ${data.pax}\nAgency B2B: ${data.agency ? 'Yes' : 'No'}`,
  )
  return result
}

export async function submitTourBooking(data) {
  const pkg = await catalogRepo.getPackageById(data.tour)
  const tour = pkg ? null : await catalogRepo.getTourById(data.tour)
  const result = await inquiryRepo.createTourBookingInquiry(data, {
    packageId: pkg?.id || null,
    tourId: tour?.id || null,
  })
  await notifyTelegram(
    result.id,
    `[Vietlook Tour Booking] ${result.referenceCode}\nTour: ${pkg?.title || tour?.title || data.tour}\nName: ${data.name}\nEmail: ${data.email}\nDate: ${data.date || 'Flexible'}\nPax: ${data.pax}`,
  )
  return {
    ...result,
    tourTitle: pkg?.title || tour?.title || data.tour,
  }
}

export async function submitCarQuote(data) {
  const [city, vehicle] = await Promise.all([
    catalogRepo.findCarCityByInput(data.city),
    catalogRepo.findVehicleByInput(data.vehicle),
  ])
  const result = await inquiryRepo.createCarQuoteInquiry(data, {
    citySlug: city?.slug || null,
    vehicleKey: vehicle?.key || null,
  })
  await notifyTelegram(
    result.id,
    `[Vietlook Car Quote] ${result.referenceCode}\nContact: ${data.contact || data.email}\nCity: ${data.city || '-'}\nRoute: ${data.pickup || '-'} -> ${data.dropoff || '-'}\nVehicle: ${data.vehicle || '-'}`,
  )
  return result
}

export async function submitFastTrack(data) {
  const match = data.airport.trim().toUpperCase().match(/^([A-Z]{3})\b/)
  const airportCode = match ? match[1] : null
  if (!airportCode) {
    throw ApiError.badRequest('Invalid airport code. Supported: SGN, HAN, DAD, CXR, PQC', [
      { field: 'airport', message: 'Unsupported airport code' },
    ])
  }

  const { pkg, airport, priceUsd } = await catalogRepo.getFastTrackPrice(data.package, airportCode)
  if (!airport) {
    throw ApiError.badRequest(`Unsupported airport: ${airportCode}`, [{ field: 'airport', message: 'Unsupported airport' }])
  }
  if (!pkg) {
    throw ApiError.badRequest(`Unsupported fast-track package: ${data.package}`, [{ field: 'package', message: 'Invalid package' }])
  }
  if (priceUsd === null) {
    throw ApiError.badRequest(`Package "${pkg.name_en}" is not available at ${airport.code} (${airport.name})`, [
      { field: 'package', message: 'Selected package is not offered at this airport' },
    ])
  }

  const estimatedPriceUsd = Number((priceUsd * data.pax).toFixed(2))
  const result = await inquiryRepo.createFastTrackInquiry(data, {
    airportCode: airport.code,
    packageId: pkg.id,
    estimatedPriceUsd,
  })
  await notifyTelegram(
    result.id,
    `[Vietlook Fast-Track] ${result.referenceCode}\nAirport: ${airport.code}\nPackage: #${pkg.id} ${pkg.name_en}\nFlight: ${data.flight || '-'}\nPax: ${data.pax} (Est. USD ${estimatedPriceUsd})`,
  )
  return result
}

export async function submitPartnerApplication(data) {
  const result = await inquiryRepo.createPartnerInquiry(data)
  await notifyTelegram(
    result.id,
    `[Vietlook B2B Partner] ${result.referenceCode}\nCompany: ${data.company}\nCountry: ${data.country || '-'}\nContact: ${data.name} (${data.email})`,
  )
  return result
}

export async function listAdminInquiries(query) {
  return inquiryRepo.listInquiries(query)
}

export async function getAdminInquiryDetail(referenceCode) {
  const item = await inquiryRepo.getInquiryByReference(referenceCode)
  if (!item) throw ApiError.notFound('Inquiry not found')
  return item
}

export async function updateAdminInquiryStatus(referenceCode, status) {
  const updated = await inquiryRepo.updateInquiryStatus(referenceCode, status)
  if (!updated) throw ApiError.notFound('Inquiry not found')
  return updated
}

export async function handleTripAdvisorWebhook(data) {
  const inserted = await catalogRepo.insertReview(data)
  if (!inserted.duplicate) {
    await sendTelegramMessage(
      `[TripAdvisor New Review ★${data.rating}]\nFrom: ${data.reviewerName} (${data.place || 'Vietnam'})\nTitle: ${data.title}\n"${data.content}"`,
    )
  }
  return inserted
}
