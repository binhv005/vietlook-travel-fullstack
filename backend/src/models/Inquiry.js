import mongoose from 'mongoose'

const { Schema } = mongoose

const inquirySchema = new Schema(
  {
    referenceCode: { type: String, required: true, unique: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['trip-plan', 'booking', 'car-quote', 'fast-track', 'partner'],
    },
    status: {
      type: String,
      required: true,
      default: 'new',
      enum: ['new', 'contacted', 'quoted', 'confirmed', 'cancelled'],
    },
    fullName: { type: String, default: null },
    email: { type: String, default: null, index: true },
    phone: { type: String, default: null },
    preferredContact: { type: String, default: null },
    uiLang: { type: String, default: 'en' },
    sourcePath: { type: String, default: null },
    telegramSent: { type: Boolean, default: false },
    details: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: 'inquiries' },
)

inquirySchema.index({ type: 1, status: 1 })
inquirySchema.index({ createdAt: -1 })

export const Inquiry = mongoose.model('Inquiry', inquirySchema)
