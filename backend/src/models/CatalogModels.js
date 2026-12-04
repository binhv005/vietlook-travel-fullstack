import mongoose from 'mongoose'

const { Schema } = mongoose

const siteSettingSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true, collection: 'site_settings' },
)

const destinationSchema = new Schema(
  {
    region: { type: String, required: true, enum: ['north', 'central', 'south'], index: true },
    name: { type: String, required: true, trim: true },
    img: { type: String, required: true },
    tags: { type: [String], default: [] },
    more: { type: Number, default: 0 },
    desc: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'destinations' },
)
destinationSchema.index({ region: 1, name: 1 }, { unique: true })
destinationSchema.index({ region: 1, sortOrder: 1 })

const packageSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    desc: { type: String, default: '' },
    route: { type: String, required: true },
    days: { type: Number, required: true, min: 1 },
    nights: { type: Number, required: true, min: 0 },
    price: { type: Number, required: true, min: 0 },
    oldPrice: { type: Number, default: null },
    img: { type: String, required: true },
    featured: { type: Boolean, default: false },
    regions: { type: [String], default: [] },
    highlights: { type: [String], default: [] },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'packages' },
)

const tourSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    wpId: { type: Number, default: null },
    code: { type: String, default: null, index: true },
    title: { type: String, required: true, trim: true },
    kind: { type: String, required: true, enum: ['tour', 'experience', 'car'], index: true },
    lang: { type: String, default: 'en', index: true },
    types: { type: [String], default: [], index: true },
    region: { type: [String], default: [], index: true },
    days: { type: Number, default: null, index: true },
    nights: { type: Number, default: null },
    priceFrom: { type: Number, default: null },
    currency: { type: String, default: null },
    img: { type: String, default: null },
    imgRemote: { type: String, default: null },
    summary: { type: String, default: null },
    modified: { type: String, default: null },
    source: { type: String, default: null },
    prices: { type: [Schema.Types.Mixed], default: [] },
    inclusions: { type: [String], default: [] },
    exclusions: { type: [String], default: [] },
    children: { type: [String], default: [] },
    cancellation: { type: [String], default: [] },
    outline: { type: [String], default: [] },
    html: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'tours' },
)
tourSchema.index({ wpId: 1 }, { unique: true, partialFilterExpression: { wpId: { $type: 'number' } } })
tourSchema.index({ kind: 1, lang: 1 })

const vehicleSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true },
    seats: { type: Number, required: true, min: 1 },
    models: { type: String, required: true },
    img: { type: String, required: true },
    studio: { type: Boolean, default: true },
    thumbs: { type: [String], default: [] },
    price: { type: Number, default: null },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'vehicles' },
)

const carCitySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    airport: { type: String, required: true },
    img: { type: String, required: true },
    tile: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'car_cities' },
)

const airportSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true },
    city: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'airports' },
)

const fastTrackPackageSchema = new Schema(
  {
    n: { type: Number, required: true, unique: true },
    group: { type: String, required: true, enum: ['arrival', 'departure', 'extra'] },
    en: { type: String, required: true },
    zh: { type: String, required: true },
    desc: {
      en: { type: String, required: true },
      zh: { type: String, required: true },
    },
    prices: { type: Schema.Types.Mixed, default: {} },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'fast_track_packages' },
)

const experienceSchema = new Schema(
  {
    category: { type: String, required: true, enum: ['culture', 'cruises'] },
    title: { type: String, required: true },
    img: { type: String, required: true },
    price: { type: Number, default: null },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'experiences' },
)
experienceSchema.index({ category: 1, title: 1 }, { unique: true })

const postSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true },
    date: { type: String, default: null },
    lang: { type: String, default: 'en' },
    categories: { type: [String], default: [] },
    topics: { type: [String], default: [], index: true },
    img: { type: String, default: null },
    imgRemote: { type: String, default: null },
    excerpt: { type: String, default: null },
    source: { type: String, default: null },
    html: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'posts' },
)
postSchema.index({ lang: 1, date: -1 })

const reviewSchema = new Schema(
  {
    name: { type: String, required: true },
    date: { type: String, default: '' },
    place: { type: String, default: 'Vietnam' },
    title: { type: String, required: true },
    img: { type: String, default: '/img/tour/ha-long.webp' },
    text: { type: String, required: true },
    rating: { type: Number, default: 5.0, min: 1, max: 5 },
    source: { type: String, default: 'tripadvisor', enum: ['tripadvisor', 'google', 'direct'] },
    externalId: { type: String, default: null },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'reviews' },
)
reviewSchema.index({ externalId: 1 }, { unique: true, partialFilterExpression: { externalId: { $type: 'string' } } })

const partnerProjectSchema = new Schema(
  {
    title: { type: String, default: null },
    img: { type: String, required: true, unique: true },
    summary: { type: String, default: null },
    isPending: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'partner_projects' },
)

const policySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, enum: ['terms', 'privacy', 'payment', 'cancellation'] },
    title: { type: String, required: true },
    html: { type: String, default: '' },
    modified: { type: String, default: null },
    source: { type: String, default: null },
    isPending: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'policies' },
)

export const SiteSetting = mongoose.model('SiteSetting', siteSettingSchema)
export const Destination = mongoose.model('Destination', destinationSchema)
export const Package = mongoose.model('Package', packageSchema)
export const Tour = mongoose.model('Tour', tourSchema)
export const Vehicle = mongoose.model('Vehicle', vehicleSchema)
export const CarCity = mongoose.model('CarCity', carCitySchema)
export const Airport = mongoose.model('Airport', airportSchema)
export const FastTrackPackage = mongoose.model('FastTrackPackage', fastTrackPackageSchema)
export const Experience = mongoose.model('Experience', experienceSchema)
export const Post = mongoose.model('Post', postSchema)
export const Review = mongoose.model('Review', reviewSchema)
export const PartnerProject = mongoose.model('PartnerProject', partnerProjectSchema)
export const Policy = mongoose.model('Policy', policySchema)
