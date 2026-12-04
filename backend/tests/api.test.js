import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'

process.env.NODE_ENV = 'test'
process.env.ADMIN_API_KEY = 'test-admin-secret-key'
process.env.TRIPADVISOR_WEBHOOK_SECRET = 'test-webhook-secret'
process.env.JWT_SECRET = 'test-jwt-secret-key-for-admin-tests-32chars'
process.env.ADMIN_SEED_EMAIL = 'super@vietlook.local'
process.env.ADMIN_SEED_PASSWORD = 'SuperSecretPassword123!'
process.env.ADMIN_SEED_NAME = 'Test Super Admin'

process.env.MONGODB_URI = `mongodb://127.0.0.1:27017/vietlook_travel_test_${Date.now()}`

const { connectDb, disconnectDb } = await import('../src/config/db.js')
const { seedDatabase } = await import('../database/seed.js')
const { createApp } = await import('../src/app.js')

let server
let baseUrl

before(async () => {
  await connectDb(process.env.MONGODB_URI)
  await seedDatabase()
  const app = createApp()
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      baseUrl = `http://127.0.0.1:${addr.port}/api`
      resolve()
    })
  })
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await mongoose.connection.dropDatabase()
  await disconnectDb()
})

async function request(method, pathname, { body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  })
  const json = await res.json()
  return { status: res.status, json }
}

describe('Catalog & Content APIs', () => {
  it('GET /api/health returns ok and connected db', async () => {
    const { status, json } = await request('GET', '/health')
    assert.equal(status, 200)
    assert.equal(json.success, true)
    assert.equal(json.data.database, 'connected')
  })

  it('GET /api/site-config returns contact, ratings, heroSlides, otherLocations', async () => {
    const { status, json } = await request('GET', '/site-config')
    assert.equal(status, 200)
    assert.equal(json.data.contact.email, 'infovietlooktravel@gmail.com')
    assert.ok(Array.isArray(json.data.ratings) && json.data.ratings.length === 2)
    assert.ok(Array.isArray(json.data.heroSlides) && json.data.heroSlides.length === 7)
  })

  it('GET /api/destinations returns 3 regions and otherLocations', async () => {
    const { status, json } = await request('GET', '/destinations')
    assert.equal(status, 200)
    assert.equal(json.data.regions.north.length, 4)
    assert.equal(json.data.regions.central.length, 4)
    assert.equal(json.data.regions.south.length, 4)
    assert.equal(json.data.otherLocations.count, 32)
  })

  it('GET /api/packages and GET /api/packages/:id return seeded packages', async () => {
    const list = await request('GET', '/packages')
    assert.equal(list.status, 200)
    assert.equal(list.json.data.length, 9)

    const detail = await request('GET', '/packages/classic-14')
    assert.equal(detail.status, 200)
    assert.equal(detail.json.data.package.days, 14)
    assert.ok(detail.json.data.stopInfo.Hanoi)

    const missing = await request('GET', '/packages/non-existent')
    assert.equal(missing.status, 404)
  })

  it('GET /api/tours supports filtering, search, facets, and pagination', async () => {
    const { status, json } = await request('GET', '/tours?kind=inbound&region=north&len=w1&page=1&limit=12')
    assert.equal(status, 200)
    assert.ok(json.data.length > 0 && json.data.length <= 12)
    assert.ok(json.meta.total > 0)
    assert.ok(json.meta.facets.destTree.north.length > 0)
    assert.ok(json.data.every((t) => t.region.includes('north') && t.days <= 7))
  })

  it('GET /api/tours/:id returns full tour details and 404 for unknown slug', async () => {
    const ok = await request('GET', '/tours/half-day-tour-conical-hat-making-cooking-class-and-cycling')
    assert.equal(ok.status, 200)
    assert.equal(ok.json.data.tour.code, 'MB11')
    assert.ok(ok.json.data.tour.html.length > 100)

    const missing = await request('GET', '/tours/does-not-exist')
    assert.equal(missing.status, 404)
  })

  it('GET /api/cars/overview filters car routes by city', async () => {
    const { status, json } = await request('GET', '/cars/overview?city=phu-quoc')
    assert.equal(status, 200)
    assert.equal(json.data.vehicles.length, 6)
    assert.equal(json.data.cities.length, 7)
    assert.ok(json.data.routes.length > 0)
    assert.ok(json.data.routes.every((r) => r.types.includes('Phu Quoc Private Cars')))
  })

  it('GET /api/fast-track returns 5 airports and 15 packages with matrix prices', async () => {
    const { status, json } = await request('GET', '/fast-track')
    assert.equal(status, 200)
    assert.equal(json.data.airports.length, 5)
    assert.equal(json.data.packages.length, 15)
    assert.equal(json.data.packages[0].prices.SGN, 15)
  })

  it('GET /api/posts & /api/posts/:slug return seeded articles and related data', async () => {
    const { status, json } = await request('GET', '/posts?topic=north&page=1&limit=12')
    assert.equal(status, 200)
    assert.equal(json.data.length, 12)
    assert.ok(json.meta.total > 12)

    const slug = json.data[0].slug
    const detail = await request('GET', `/posts/${slug}`)
    assert.equal(detail.status, 200)
    assert.equal(detail.json.data.post.slug, slug)
  })

  it('GET /api/policies/:slug handles real privacy policy, pending policies, and invalid slug', async () => {
    const priv = await request('GET', '/policies/privacy')
    assert.equal(priv.status, 200)
    assert.equal(priv.json.data.isPending, false)
    assert.ok(priv.json.data.html.length > 50)

    const cancel = await request('GET', '/policies/cancellation')
    assert.equal(cancel.status, 200)
    assert.equal(cancel.json.data.isPending, true)

    const bad = await request('GET', '/policies/unknown-policy')
    assert.equal(bad.status, 400)
  })
})

describe('Form Submissions, Validation, Auth & Webhook', () => {
  let savedBookingRef

  it('POST /api/inquiries/trip-plan persists valid trip plan and rejects invalid email', async () => {
    const bad = await request('POST', '/inquiries/trip-plan', {
      body: { name: 'Alice', email: 'not-an-email' },
    })
    assert.equal(bad.status, 400)
    assert.equal(bad.json.error.code, 'VALIDATION_ERROR')

    const ok = await request('POST', '/inquiries/trip-plan', {
      body: {
        name: 'Alice Nguyen',
        email: 'alice@example.com',
        phone: '+84901234567',
        month: '2026-12',
        pax: 4,
        length: 'w2',
        destinations: 'North Vietnam',
        message: 'Interested in Ha Long and Ninh Binh',
        agency: true,
      },
    })
    assert.equal(ok.status, 201)
    assert.match(ok.json.data.referenceCode, /^VL-\d{8}-[A-F0-9]{6}$/)
  })

  it('POST /api/inquiries/booking persists tour booking and resolves package FK', async () => {
    const ok = await request('POST', '/inquiries/booking', {
      body: {
        name: 'Bob Tran',
        email: 'bob@example.com',
        date: '2026-12-20',
        pax: 2,
        tour: 'classic-14',
      },
    })
    assert.equal(ok.status, 201)
    savedBookingRef = ok.json.data.referenceCode
    assert.equal(ok.json.data.type, 'booking')
    assert.ok(ok.json.data.tourTitle.includes('Classic Vietnam'))
  })

  it('POST /api/inquiries/car-quote accepts both PrivateCar and CarCity payloads', async () => {
    const car1 = await request('POST', '/inquiries/car-quote', {
      body: {
        name: 'Carol',
        email: 'carol@example.com',
        pickup: 'Noi Bai Airport',
        dropoff: 'Hanoi Old Quarter',
        pax: 3,
        vehicle: 'Sedan',
        lang: 'English',
      },
    })
    assert.equal(car1.status, 201)

    const car2 = await request('POST', '/inquiries/car-quote', {
      body: {
        city: 'Da Nang',
        service: 'Airport transfer',
        pickup: 'Da Nang International Airport (DAD)',
        dropoff: 'Hoi An',
        pax: 4,
        vehicle: 'SUV',
        contact: '+84987654321',
      },
    })
    assert.equal(car2.status, 201)

    const bad = await request('POST', '/inquiries/car-quote', { body: { pickup: 'A', dropoff: 'B' } })
    assert.equal(bad.status, 400)
  })

  it('POST /api/inquiries/fast-track validates airport/package matrix and computes estimate', async () => {
    const badCombo = await request('POST', '/inquiries/fast-track', {
      body: {
        name: 'Dave',
        email: 'dave@example.com',
        nationality: 'Singapore',
        pax: 2,
        airport: 'HAN – Noi Bai',
        package: 7, // Express visa only: SGN only (null at HAN)
      },
    })
    assert.equal(badCombo.status, 400)

    const ok = await request('POST', '/inquiries/fast-track', {
      body: {
        name: 'Dave',
        email: 'dave@example.com',
        nationality: 'Singapore',
        pax: 2,
        date: '2026-12-25',
        airport: 'SGN – Tan Son Nhat',
        flight: 'VN123',
        package: 1,
      },
    })
    assert.equal(ok.status, 201)
    assert.equal(ok.json.data.estimatedPriceUsd, 30) // 15 * 2
  })

  it('POST /api/inquiries/partner persists B2B partner inquiry', async () => {
    const ok = await request('POST', '/inquiries/partner', {
      body: {
        company: 'Global Tours Ltd',
        country: 'Malaysia',
        name: 'Mei Ling',
        email: 'meiling@globaltours.example',
        volume: '21–50',
      },
    })
    assert.equal(ok.status, 201)
    assert.equal(ok.json.data.type, 'partner')
  })

  it('Admin endpoints require valid X-Admin-Key and return persisted records', async () => {
    const unauth = await request('GET', '/admin/inquiries')
    assert.equal(unauth.status, 401)

    const wrong = await request('GET', '/admin/inquiries', { headers: { 'X-Admin-Key': 'wrong' } })
    assert.equal(wrong.status, 401)

    const list = await request('GET', '/admin/inquiries', { headers: { 'X-Admin-Key': process.env.ADMIN_API_KEY } })
    assert.equal(list.status, 200)
    assert.equal(list.json.meta.total, 6)

    const detail = await request('GET', `/admin/inquiries/${savedBookingRef}`, {
      headers: { 'X-Admin-Key': process.env.ADMIN_API_KEY },
    })
    assert.equal(detail.status, 200)
    assert.equal(detail.json.data.details.package_id, 'classic-14')

    const patch = await request('PATCH', `/admin/inquiries/${savedBookingRef}/status`, {
      headers: { 'X-Admin-Key': process.env.ADMIN_API_KEY },
      body: { status: 'contacted' },
    })
    assert.equal(patch.status, 200)
    assert.equal(patch.json.data.status, 'contacted')
  })

  it('Webhook requires X-Webhook-Secret, deduplicates externalId, and publishes review', async () => {
    const unauth = await request('POST', '/webhooks/tripadvisor', {
      body: { reviewerName: 'John', title: 'Great', content: 'Loved Vietnam' },
    })
    assert.equal(unauth.status, 401)

    const payload = {
      externalId: 'ta-999',
      reviewerName: 'Elena',
      reviewDate: '12/2026',
      place: 'Hoi An',
      title: 'Unforgettable lanterns',
      content: 'Smooth service from start to finish.',
      rating: 5,
    }
    const created = await request('POST', '/webhooks/tripadvisor', {
      headers: { 'X-Webhook-Secret': process.env.TRIPADVISOR_WEBHOOK_SECRET },
      body: payload,
    })
    assert.equal(created.status, 201)
    assert.equal(created.json.data.duplicate, false)

    const dup = await request('POST', '/webhooks/tripadvisor', {
      headers: { 'X-Webhook-Secret': process.env.TRIPADVISOR_WEBHOOK_SECRET },
      body: payload,
    })
    assert.equal(dup.status, 200)
    assert.equal(dup.json.data.duplicate, true)

    const reviews = await request('GET', '/reviews')
    assert.equal(reviews.status, 200)
    assert.ok(reviews.json.data.reviews.some((r) => r.name === 'Elena'))
  })

  it('Handles malformed JSON gracefully without leaking stack traces', async () => {
    const bad = await request('POST', '/inquiries/trip-plan', { body: '{invalid-json' })
    assert.equal(bad.status, 400)
    assert.equal(bad.json.error.code, 'INVALID_JSON')
    assert.equal(bad.json.error.stack, undefined)
  })
})

describe('Admin Auth, RBAC, Stats, Media Upload & Full CRUD Sync', () => {
  let superToken
  let editorToken

  it('POST /api/admin/auth/login issues JWT for valid credentials and rejects wrong password', async () => {
    const bad = await request('POST', '/admin/auth/login', {
      body: { email: 'super@vietlook.local', password: 'WrongPassword!' },
    })
    assert.equal(bad.status, 401)

    const ok = await request('POST', '/admin/auth/login', {
      body: { email: 'super@vietlook.local', password: 'SuperSecretPassword123!' },
    })
    assert.equal(ok.status, 200)
    assert.ok(ok.json.data.token)
    assert.equal(ok.json.data.user.role, 'super_admin')
    superToken = ok.json.data.token

    const me = await request('GET', '/admin/auth/me', {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(me.status, 200)
    assert.equal(me.json.data.email, 'super@vietlook.local')

    const badJwt = await request('GET', '/admin/auth/me', {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    })
    assert.equal(badJwt.status, 401)
  })

  it('Enforces RBAC: super_admin can create editor, editor gets 403 on /admin/users', async () => {
    const createEditor = await request('POST', '/admin/users', {
      headers: { Authorization: `Bearer ${superToken}` },
      body: {
        email: 'editor@vietlook.local',
        name: 'Content Editor',
        password: 'EditorPassword123!',
        role: 'editor',
        isActive: true,
      },
    })
    assert.equal(createEditor.status, 201)
    const editorId = createEditor.json.data.id

    const loginEditor = await request('POST', '/admin/auth/login', {
      body: { email: 'editor@vietlook.local', password: 'EditorPassword123!' },
    })
    assert.equal(loginEditor.status, 200)
    editorToken = loginEditor.json.data.token

    const forbiddenUsers = await request('GET', '/admin/users', {
      headers: { Authorization: `Bearer ${editorToken}` },
    })
    assert.equal(forbiddenUsers.status, 403)

    const allowedStats = await request('GET', '/admin/stats', {
      headers: { Authorization: `Bearer ${editorToken}` },
    })
    assert.equal(allowedStats.status, 200)
    assert.equal(allowedStats.json.data.counts.packages, 9)
    assert.ok(allowedStats.json.data.dailyTrend.length === 14)

    const delEditor = await request('DELETE', `/admin/users/${editorId}`, {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(delEditor.status, 200)
  })

  it('CRUD Tours syncs immediately with public GET /api/tours and /api/tours/:id', async () => {
    const create = await request('POST', '/admin/tours', {
      headers: { Authorization: `Bearer ${superToken}` },
      body: {
        id: 'admin-created-hanoi-tour',
        code: 'ADM01',
        title: 'Admin Created Hanoi Walking Tour',
        kind: 'tour',
        days: 1,
        nights: 0,
        priceFrom: 45,
        currency: 'USD',
        img: '/img/tour/ha-long.webp',
        summary: 'Test tour summary',
        regions: ['north'],
        types: ['Ha Noi Tour'],
        inclusions: ['Local guide'],
        exclusions: ['Tips'],
        outline: ['Day 1: Old Quarter'],
        html: '<p>Full details</p>',
      },
    })
    assert.equal(create.status, 201)

    const pubGet = await request('GET', '/tours/admin-created-hanoi-tour')
    assert.equal(pubGet.status, 200)
    assert.equal(pubGet.json.data.tour.title, 'Admin Created Hanoi Walking Tour')

    const upd = await request('PUT', '/admin/tours/admin-created-hanoi-tour', {
      headers: { Authorization: `Bearer ${superToken}` },
      body: {
        id: 'admin-created-hanoi-tour',
        code: 'ADM01',
        title: 'Admin Updated Hanoi Tour',
        kind: 'tour',
        days: 2,
        nights: 1,
        priceFrom: 99,
        currency: 'USD',
        regions: ['north', 'central'],
        types: ['Ha Noi Tour'],
        html: '<p>Updated</p>',
      },
    })
    assert.equal(upd.status, 200)

    const pubGetUpdated = await request('GET', '/tours/admin-created-hanoi-tour')
    assert.equal(pubGetUpdated.json.data.tour.title, 'Admin Updated Hanoi Tour')
    assert.equal(pubGetUpdated.json.data.tour.priceFrom, 99)

    const del = await request('DELETE', '/admin/tours/admin-created-hanoi-tour', {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(del.status, 200)

    const afterDel = await request('GET', '/tours/admin-created-hanoi-tour')
    assert.equal(afterDel.status, 404)
  })

  it('CRUD Posts, Packages, Reviews, Policies & Site Settings sync with public APIs', async () => {
    // Post CRUD
    const postRes = await request('POST', '/admin/posts', {
      headers: { Authorization: `Bearer ${superToken}` },
      body: {
        slug: 'admin-test-post',
        title: 'Admin Test Travel Guide',
        date: '2026-12-01',
        categories: ['News'],
        topics: ['north', 'tips'],
        excerpt: 'Short excerpt',
        html: '<p>Body content</p>',
      },
    })
    assert.equal(postRes.status, 201)
    assert.equal((await request('GET', '/posts/admin-test-post')).status, 200)
    assert.equal((await request('DELETE', '/admin/posts/admin-test-post', { headers: { Authorization: `Bearer ${superToken}` } })).status, 200)
    assert.equal((await request('GET', '/posts/admin-test-post')).status, 404)

    // Review moderation sync
    const revCreate = await request('POST', '/admin/reviews', {
      headers: { Authorization: `Bearer ${superToken}` },
      body: {
        name: 'Hidden Reviewer',
        place: 'Hue',
        title: 'Private draft review',
        text: 'Draft text here',
        rating: 5,
        source: 'direct',
        isPublished: false,
      },
    })
    assert.equal(revCreate.status, 201)
    const revId = revCreate.json.data.id
    const pubRevs = await request('GET', '/reviews')
    assert.ok(!pubRevs.json.data.reviews.some((r) => r.id === revId))

    // Policy update sync
    const polUpdate = await request('PUT', '/admin/policies/cancellation', {
      headers: { Authorization: `Bearer ${superToken}` },
      body: { title: 'Cancellation & Change Policy', html: '<p>Official policy published</p>', modified: '2026-12-01', isPending: false },
    })
    assert.equal(polUpdate.status, 200)
    const polPub = await request('GET', '/policies/cancellation')
    assert.equal(polPub.json.data.isPending, false)
    assert.ok(polPub.json.data.html.includes('Official policy published'))

    // Site setting sync
    const cfgRes = await request('PUT', '/admin/site-settings/other_locations', {
      headers: { Authorization: `Bearer ${superToken}` },
      body: { value: { count: 35, avatars: ['/img/tour/cao-bang.webp'] } },
    })
    assert.equal(cfgRes.status, 200)
    const pubCfg = await request('GET', '/site-config')
    assert.equal(pubCfg.json.data.otherLocations.count, 35)
  })

  it('Media upload saves file, serves statically over /uploads, and deletes cleanly', async () => {
    const png1x1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    )
    const form = new FormData()
    form.append('file', new Blob([png1x1], { type: 'image/png' }), 'pixel.png')

    const uploadRes = await fetch(`${baseUrl}/admin/media`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}` },
      body: form,
    })
    assert.equal(uploadRes.status, 201)
    const uploaded = (await uploadRes.json()).data
    assert.match(uploaded.url, /^\/uploads\/.+\.png$/)

    const staticOrigin = baseUrl.replace(/\/api$/, '')
    const imgRes = await fetch(`${staticOrigin}${uploaded.url}`)
    assert.equal(imgRes.status, 200)

    const delRes = await request('DELETE', `/admin/media/${uploaded.id}`, {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(delRes.status, 200)
  })

  it('Admin can search and delete inquiries', async () => {
    const search = await request('GET', '/admin/inquiries?q=Alice', {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(search.status, 200)
    assert.ok(search.json.data.length >= 1)
    const ref = search.json.data[0].referenceCode

    const del = await request('DELETE', `/admin/inquiries/${ref}`, {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(del.status, 200)

    const missing = await request('GET', `/admin/inquiries/${ref}`, {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(missing.status, 404)
  })

  it('Admin can seed and clear demo inquiries on dashboard', async () => {
    const seedRes = await request('POST', '/admin/demo-data', {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(seedRes.status, 200)
    assert.equal(seedRes.json.data.inserted, 14)
    assert.equal(seedRes.json.data.totalDemo, 14)

    const statsAfterSeed = await request('GET', '/admin/stats', {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(statsAfterSeed.status, 200)
    assert.equal(statsAfterSeed.json.data.counts.demoInquiries, 14)

    const clearRes = await request('DELETE', '/admin/demo-data', {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(clearRes.status, 200)
    assert.equal(clearRes.json.data.deleted, 14)

    const statsAfterClear = await request('GET', '/admin/stats', {
      headers: { Authorization: `Bearer ${superToken}` },
    })
    assert.equal(statsAfterClear.status, 200)
    assert.equal(statsAfterClear.json.data.counts.demoInquiries, 0)
  })
})
