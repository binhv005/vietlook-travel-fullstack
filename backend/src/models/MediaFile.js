import mongoose from 'mongoose'

const { Schema } = mongoose

const mediaFileSchema = new Schema(
  {
    filename: { type: String, required: true, unique: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    url: { type: String, required: true },
    publicId: { type: String, default: null },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  },
  { timestamps: true, collection: 'media_files' },
)

mediaFileSchema.index({ createdAt: -1 })

export const MediaFile = mongoose.model('MediaFile', mediaFileSchema)
