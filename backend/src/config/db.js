import mongoose from 'mongoose'
import { env } from './env.js'

export async function connectDb(uri = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection
  }
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  })
  return mongoose.connection
}

export async function disconnectDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

export async function checkDbConnected() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return false
  }
  try {
    const res = await mongoose.connection.db.admin().ping()
    return res?.ok === 1
  } catch {
    return false
  }
}
