import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectDb, disconnectDb } from '../src/config/db.js'
import { env } from '../src/config/env.js'
import { mapSeedMedia, toCdnUrl } from '../src/utils/cdn.js'
import { hashPassword } from '../src/utils/password.js'
import {
  AdminUser,
  Airport,
  CarCity,
  Destination,
  Experience,
  FastTrackPackage,
  Inquiry,
  Package,
  PartnerProject,
  Policy,
  Post,
  Review,
  SiteSetting,
  Tour,
  Vehicle,
} from '../src/models/index.js'
import { seedDemoInquiries } from './demoInquiries.js'
import * as feData from '../../frontend/src/data.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, 'seed-data')

const readJson = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf8'))

export async function seedDatabase() {
  // 1. Site settings
  const settingPairs = [
    ['contact', feData.CONTACT],
    ['ratings', feData.RATINGS],
    ['hero_slides', feData.HERO_SLIDES],
    ['other_locations', feData.OTHER_LOCATIONS],
    ['stop_info', feData.STOP_INFO],
  ]
  await SiteSetting.bulkWrite(
    settingPairs.map(([key, value]) => ({
      updateOne: { filter: { key }, update: { $set: { key, value: mapSeedMedia(value) } }, upsert: true },
    })),
  )

  // 2. Destinations
  const destOps = []
  for (const region of ['north', 'central', 'south']) {
    ;(feData.REGIONS[region] || []).forEach((d, idx) => {
      destOps.push({
        updateOne: {
          filter: { region, name: d.name },
          update: {
            $set: {
              region,
              name: d.name,
              img: toCdnUrl(d.img),
              tags: d.tags || [],
              more: d.more || 0,
              desc: d.desc || '',
              sortOrder: idx + 1,
            },
          },
          upsert: true,
        },
      })
    })
  }
  if (destOps.length) await Destination.bulkWrite(destOps)

  // 3. Packages
  await Package.bulkWrite(
    feData.PACKAGES.map((p, idx) => ({
      updateOne: {
        filter: { id: p.id },
        update: {
          $set: {
            id: p.id,
            title: p.title,
            desc: p.desc || '',
            route: p.route,
            days: p.days,
            nights: p.nights,
            price: p.price,
            oldPrice: p.oldPrice ?? null,
            img: toCdnUrl(p.img),
            featured: Boolean(p.featured),
            regions: p.regions || [],
            highlights: p.highlights || [],
            sortOrder: idx + 1,
          },
        },
        upsert: true,
      },
    })),
  )

  // 4. Vehicles & Car cities
  await Vehicle.bulkWrite(
    feData.VEHICLES.map((v, idx) => ({
      updateOne: {
        filter: { key: v.key },
        update: {
          $set: {
            key: v.key,
            name: v.name,
            seats: v.seats,
            models: v.models,
            img: toCdnUrl(v.img),
            studio: Boolean(v.studio),
            thumbs: (v.thumbs || []).map(toCdnUrl),
            price: v.price ?? null,
            sortOrder: idx + 1,
          },
        },
        upsert: true,
      },
    })),
  )

  await CarCity.bulkWrite(
    feData.CAR_CITIES.map((c, idx) => ({
      updateOne: {
        filter: { slug: c.slug },
        update: {
          $set: {
            slug: c.slug,
            name: c.name,
            type: c.type,
            airport: c.airport,
            img: toCdnUrl(c.img),
            tile: toCdnUrl(c.tile),
            sortOrder: idx + 1,
          },
        },
        upsert: true,
      },
    })),
  )

  // 5. Airports & Fast-track
  await Airport.bulkWrite(
    feData.AIRPORTS.map((a, idx) => ({
      updateOne: {
        filter: { code: a.code },
        update: { $set: { code: a.code, name: a.name, city: a.city, sortOrder: idx + 1 } },
        upsert: true,
      },
    })),
  )

  await FastTrackPackage.bulkWrite(
    feData.FAST_TRACK.map((f, idx) => ({
      updateOne: {
        filter: { n: f.n },
        update: {
          $set: {
            n: f.n,
            group: f.group,
            en: f.en,
            zh: f.zh,
            desc: f.desc,
            prices: f.prices,
            sortOrder: idx + 1,
          },
        },
        upsert: true,
      },
    })),
  )

  // 6. Experiences
  const expOps = []
  for (const cat of ['culture', 'cruises']) {
    ;(feData.EXPERIENCES[cat] || []).forEach((item, idx) => {
      expOps.push({
        updateOne: {
          filter: { category: cat, title: item.title },
          update: {
            $set: {
              category: cat,
              title: item.title,
              img: toCdnUrl(item.img),
              price: item.price ?? null,
              sortOrder: idx + 1,
            },
          },
          upsert: true,
        },
      })
    })
  }
  if (expOps.length) await Experience.bulkWrite(expOps)

  // 7. Reviews
  await Review.bulkWrite(
    feData.REVIEWS.map((r, idx) => ({
      updateOne: {
        filter: { externalId: `seed-ta-${idx + 1}` },
        update: {
          $setOnInsert: { isPublished: true, rating: 5.0, source: 'tripadvisor' },
          $set: {
            name: r.name,
            date: r.date,
            place: r.place,
            title: r.title,
            img: toCdnUrl(r.img),
            text: r.text,
            externalId: `seed-ta-${idx + 1}`,
          },
        },
        upsert: true,
      },
    })),
  )

  // 8. Partner projects
  const rawProjectImgs = [
    '/img/tour/tourdulichphuquoc4ngay3demtet1.webp',
    '/img/tour/emperor-cruises.webp',
    '/img/tour/welcome-vietlook.webp',
  ]
  const projectImgs = rawProjectImgs.map(toCdnUrl)
  if (env.cloudinary.cloudName) {
    await PartnerProject.deleteMany({ img: { $in: rawProjectImgs } })
  }
  await PartnerProject.bulkWrite(
    projectImgs.map((img, idx) => ({
      updateOne: {
        filter: { img },
        update: {
          $setOnInsert: { title: null, summary: null, isPending: true },
          $set: { img, sortOrder: idx + 1 },
        },
        upsert: true,
      },
    })),
  )

  // 9. Policies
  const privacyPath = path.join(DATA_DIR, 'pages/privacy.json')
  const privacyDoc = fs.existsSync(privacyPath) ? readJson(privacyPath) : null
  const policyEntries = [
    privacyDoc
      ? {
          slug: 'privacy',
          title: privacyDoc.title || 'Privacy Policy',
          html: privacyDoc.html || '',
          modified: privacyDoc.modified || null,
          source: privacyDoc.source || null,
          isPending: false,
        }
      : { slug: 'privacy', title: 'Privacy Policy', html: '', modified: null, source: null, isPending: true },
    { slug: 'terms', title: 'Terms of Use', html: '', modified: null, source: null, isPending: true },
    { slug: 'payment', title: 'Payment & Refund Policy', html: '', modified: null, source: null, isPending: true },
    { slug: 'cancellation', title: 'Cancellation & Change Policy', html: '', modified: null, source: null, isPending: true },
  ]
  await Policy.bulkWrite(
    policyEntries.map((pol) => ({
      updateOne: { filter: { slug: pol.slug }, update: { $set: pol }, upsert: true },
    })),
  )

  // 10. Tours (225 records from backend/database/seed-data/tours.json + detail JSONs)
  const toursList = readJson(path.join(DATA_DIR, 'tours.json'))
  await Tour.bulkWrite(
    toursList.map((t, idx) => {
      const detailFile = path.join(DATA_DIR, 'tours', `${t.id}.json`)
      const d = fs.existsSync(detailFile) ? readJson(detailFile) : t
      return {
        updateOne: {
          filter: { id: d.id },
          update: {
            $set: {
              id: d.id,
              wpId: d.wpId ?? null,
              code: d.code ?? null,
              title: d.title,
              kind: d.kind,
              lang: d.lang || 'en',
              types: d.types || [],
              region: (d.region || []).filter((r) => ['north', 'central', 'south'].includes(r)),
              days: d.days ?? null,
              nights: d.nights ?? null,
              priceFrom: d.priceFrom ?? null,
              currency: d.currency ?? null,
              img: toCdnUrl(d.img ?? null),
              imgRemote: d.imgRemote ?? null,
              summary: d.summary ?? null,
              modified: d.modified ?? null,
              source: d.source ?? null,
              prices: d.prices || [],
              inclusions: d.inclusions || [],
              exclusions: d.exclusions || [],
              children: d.children || [],
              cancellation: d.cancellation || [],
              outline: d.outline || [],
              html: d.html || '',
              sortOrder: idx + 1,
            },
          },
          upsert: true,
        },
      }
    }),
  )

  // 11. Posts (260 clean records from backend/database/seed-data/posts.json + detail JSONs)
  await Post.deleteOne({ slug: 'best-online-casinos-australia-top-aussie-gambling-sites-2024' })
  const postsList = readJson(path.join(DATA_DIR, 'posts.json'))
  await Post.bulkWrite(
    postsList.map((p, idx) => {
      const detailFile = path.join(DATA_DIR, 'posts', `${p.slug}.json`)
      const d = fs.existsSync(detailFile) ? readJson(detailFile) : p
      return {
        updateOne: {
          filter: { slug: d.slug },
          update: {
            $set: {
              slug: d.slug,
              title: d.title,
              date: d.date ?? null,
              lang: d.lang || 'en',
              categories: d.categories || [],
              topics: d.topics || [],
              img: toCdnUrl(d.img ?? null),
              imgRemote: d.imgRemote ?? null,
              excerpt: d.excerpt ?? null,
              source: d.source ?? null,
              html: d.html || '',
              sortOrder: idx + 1,
            },
          },
          upsert: true,
        },
      }
    }),
  )

  // 12. Initial Super Admin bootstrap from environment variables
  const adminCount = await AdminUser.countDocuments()
  if (adminCount === 0 && env.adminSeedEmail && env.adminSeedPassword) {
    await AdminUser.create({
      email: env.adminSeedEmail.toLowerCase(),
      name: env.adminSeedName,
      passwordHash: hashPassword(env.adminSeedPassword),
      role: 'super_admin',
      isActive: true,
    })
  }

  if (env.nodeEnv !== 'test' && (await Inquiry.countDocuments()) === 0) {
    await seedDemoInquiries()
  }

  return {
    packages: feData.PACKAGES.length,
    tours: toursList.length,
    posts: postsList.length,
    vehicles: feData.VEHICLES.length,
    carCities: feData.CAR_CITIES.length,
    fastTrackPackages: feData.FAST_TRACK.length,
    reviews: feData.REVIEWS.length,
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  try {
    await connectDb()
    const summary = await seedDatabase()
    console.log('MongoDB seed complete:', summary)
  } finally {
    await disconnectDb()
  }
}
