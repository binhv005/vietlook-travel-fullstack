import { env } from './config/env.js'
import { connectDb, disconnectDb } from './config/db.js'
import { Tour } from './models/index.js'
import { seedDatabase } from '../database/seed.js'
import { createApp } from './app.js'

await connectDb()

// Auto-seed if catalog collection is empty on fresh boot
const tourCount = await Tour.countDocuments()
if (tourCount === 0) {
  await seedDatabase()
}

const app = createApp()
const server = app.listen(env.port, () => {
  console.log(`Vietlook Travel backend listening on http://localhost:${env.port} (${env.nodeEnv})`)
})

const shutdown = () => {
  server.close(async () => {
    await disconnectDb()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
