import mongoose from 'mongoose'

const { Schema } = mongoose

const adminUserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true, default: 'editor', enum: ['super_admin', 'editor'] },
    isActive: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'admin_users' },
)

export const AdminUser = mongoose.model('AdminUser', adminUserSchema)
