# DATABASE DESIGN - VIETLOOK TRAVEL (MONGODB)

Tài liệu thiết kế cơ sở dữ liệu NoSQL (MongoDB + Mongoose ODM) cho hệ thống Vietlook Travel, được xây dựng dựa trên dữ liệu và nghiệp vụ thực tế của frontend (`frontend/src/data.js`, `frontend/public/data/`, các biểu mẫu đặt dịch vụ), hệ thống Admin Dashboard (`/admin/*`) và `docs.md`.

---

## 1. Hệ quản trị cơ sở dữ liệu & Nguyên tắc thiết kế

- **DBMS / ODM**: **MongoDB** kết nối qua **Mongoose** (`mongoose ^8.13.2`), URI mặc định `mongodb://127.0.0.1:27017/vietlook_travel`.
- **Kiến trúc Document (16 Collections)**:
  - Chuyển đổi từ mô hình 22 bảng SQLite quan hệ sang **16 MongoDB collections** tinh gọn, loại bỏ hoàn toàn các bảng nối N-N (`tour_regions`, `tour_types`, `post_topics`), bảng ma trận phụ (`fast_track_prices`), bảng `schema_migrations`, và 5 bảng chi tiết đơn 1-1 bằng cách **nhúng (embed)** trực tiếp vào document cha (`tours.region[]`, `tours.types[]`, `posts.topics[]`, `fast_track_packages.prices{}`, `inquiries.details{}`).
  - Toàn bộ khóa chính sử dụng `_id` (`ObjectId`), riêng các thực thể có slug/mã nghiệp vụ công khai (`tours.id`, `packages.id`, `posts.slug`, `policies.slug`, `vehicles.key`, `car_cities.slug`, `airports.code`, `fast_track_packages.n`, `inquiries.referenceCode`, `site_settings.key`) duy trì **unique index** để tương thích 100% với REST API và Frontend URL.
  - Ở tầng repository (`backend/src/repositories/`), các `_id` nội bộ được ánh xạ sang chuỗi `id: String(doc._id)` khi trả JSON để đồng bộ hoàn toàn với Admin UI.

---

## 2. Sơ đồ cấu trúc Collections

```mermaid
erDiagram
    site_settings {
        ObjectId _id PK
        String key UK
        Mixed value
        Date createdAt
        Date updatedAt
    }

    destinations {
        ObjectId _id PK
        String region
        String name
        String img
        Array tags
        Number more
        String desc
        Number sortOrder
    }

    packages {
        ObjectId _id PK
        String id UK
        String title
        String desc
        String route
        Number days
        Number nights
        Number price
        Number oldPrice
        String img
        Boolean featured
        Array regions
        Array highlights
        Number sortOrder
    }

    tours {
        ObjectId _id PK
        String id UK
        Number wpId UK
        String code
        String title
        String kind
        String lang
        Array types
        Array region
        Number days
        Number nights
        Number priceFrom
        String currency
        String img
        String imgRemote
        String summary
        String modified
        String source
        Array prices
        Array inclusions
        Array exclusions
        Array children
        Array cancellation
        Array outline
        String html
        Number sortOrder
    }

    vehicles {
        ObjectId _id PK
        String key UK
        String name
        Number seats
        String models
        String img
        Boolean studio
        Array thumbs
        Number price
        Number sortOrder
    }

    car_cities {
        ObjectId _id PK
        String slug UK
        String name
        String type
        String airport
        String img
        String tile
        Number sortOrder
    }

    airports {
        ObjectId _id PK
        String code UK
        String name
        String city
        Number sortOrder
    }

    fast_track_packages {
        ObjectId _id PK
        Number n UK
        String group
        String en
        String zh
        Object desc
        Object prices
        Number sortOrder
    }

    experiences {
        ObjectId _id PK
        String category
        String title
        String img
        Number price
        Number sortOrder
    }

    posts {
        ObjectId _id PK
        String slug UK
        String title
        String date
        String lang
        Array categories
        Array topics
        String img
        String imgRemote
        String excerpt
        String source
        String html
        Number sortOrder
    }

    reviews {
        ObjectId _id PK
        String name
        String date
        String place
        String title
        String img
        String text
        Number rating
        String source
        String externalId UK
        Boolean isPublished
        Date createdAt
        Date updatedAt
    }

    partner_projects {
        ObjectId _id PK
        String title
        String img UK
        String summary
        Boolean isPending
        Number sortOrder
    }

    policies {
        ObjectId _id PK
        String slug UK
        String title
        String html
        String modified
        String source
        Boolean isPending
        Date createdAt
        Date updatedAt
    }

    inquiries {
        ObjectId _id PK
        String referenceCode UK
        String type
        String status
        String fullName
        String email
        String phone
        String preferredContact
        String uiLang
        String sourcePath
        Boolean telegramSent
        Mixed details
        Date createdAt
        Date updatedAt
    }

    admin_users {
        ObjectId _id PK
        String email UK
        String name
        String passwordHash
        String role
        Boolean isActive
        Date lastLoginAt
        Date createdAt
        Date updatedAt
    }

    media_files {
        ObjectId _id PK
        String filename UK
        String originalName
        String mimeType
        Number sizeBytes
        String url
        ObjectId uploadedBy FK
        Date createdAt
        Date updatedAt
    }

    admin_users ||--o{ media_files : "uploads"
```

---

## 3. Chi tiết các Collection & Indexes

### A. Cấu hình & Danh mục Du lịch (`backend/src/models/CatalogModels.js`)

| Collection | Mục đích | Unique / Compound Indexes |
|---|---|---|
| `site_settings` | Lưu cấu hình động (`contact`, `ratings`, `hero_slides`, `other_locations`) | `{ key: 1 }` (`unique`) |
| `destinations` | 12 điểm đến nổi bật theo 3 miền (`north`, `central`, `south`) | `{ region: 1, name: 1 }` (`unique`), `{ region: 1, sortOrder: 1 }` |
| `packages` | 9 gói tour đa ngày trang chủ (hỗ trợ `featured`, `sortOrder`) | `{ id: 1 }` (`unique`) |
| `tours` | 225 mục (`kind`: `tour` \| `experience` \| `car`), nhúng `region[]`, `types[]`, `prices[]`, `inclusions[]`, `exclusions[]`, `children[]`, `cancellation[]`, `outline[]` | `{ id: 1 }` (`unique`), `{ wpId: 1 }` (`unique`, partial `{ wpId: { $type: 'number' } }`), `{ kind: 1, lang: 1 }`, index trên `code`, `types`, `region`, `days` |
| `vehicles` | 6 dòng xe riêng (`4-seat`..`45-seat`, `vip-van`) | `{ key: 1 }` (`unique`) |
| `car_cities` | 7 thành phố đón/tiễn sân bay (`hanoi`, `ho-chi-minh`, `da-nang`, ...) | `{ slug: 1 }` (`unique`) |
| `airports` | 5 sân bay quốc tế hỗ trợ Fast-Track (`SGN`, `HAN`, `DAD`, `CXR`, `PQC`) | `{ code: 1 }` (`unique`) |
| `fast_track_packages` | 15 gói Fast-Track (`group`: `arrival` \| `departure` \| `extra`), nhúng `desc: { en, zh }` và `prices: { SGN, HAN, ... }` | `{ n: 1 }` (`unique`) |
| `experiences` | Trải nghiệm Culture & Cruises (`category`: `culture` \| `cruises`) | `{ category: 1, title: 1 }` (`unique`) |
| `posts` | 261 bài viết Travel Guide & News, nhúng `categories[]`, `topics[]` | `{ slug: 1 }` (`unique`), `{ lang: 1, date: -1 }`, index trên `topics` |
| `reviews` | Đánh giá khách hàng (`source`: `tripadvisor` \| `google` \| `direct`) | `{ externalId: 1 }` (`unique`, partial `{ externalId: { $type: 'string' } }`), index `isPublished` |
| `partner_projects` | Dự án hợp tác B2B | `{ img: 1 }` (`unique`) |
| `policies` | 4 trang chính sách (`terms`, `privacy`, `payment`, `cancellation`), hỗ trợ cờ `isPending` | `{ slug: 1 }` (`unique`) |

### B. Đơn yêu cầu khách hàng (`backend/src/models/Inquiry.js`)

- **Collection**: `inquiries`
- **Các trường chính**: `referenceCode` (`VL-YYYYMMDD-XXXXXX`, unique), `type` (`trip-plan` | `booking` | `car-quote` | `fast-track` | `partner`), `status` (`new` | `contacted` | `quoted` | `confirmed` | `cancelled`), `fullName`, `email`, `phone`, `preferredContact`, `uiLang`, `sourcePath`, `telegramSent`, `details` (`Mixed`), `createdAt`, `updatedAt`.
- **Indexes**: `{ referenceCode: 1 }` (`unique`), `{ email: 1 }`, `{ type: 1, status: 1 }`, `{ createdAt: -1 }`.
- **Cấu trúc `details` theo từng `type`**:
  - `trip-plan`: `{ travel_month, pax, trip_length, destinations, message, is_agency }`
  - `booking`: `{ package_id, tour_id, tour_title, travel_date, pax, hotel_standard, flight_arrival, nationality, notes }`
  - `car-quote`: `{ pickup_point, dropoff_point, travel_date, vehicle_key, city_slug, flight_code, pax, notes }`
  - `fast-track`: `{ airport_code, fast_track_package_id, flight_code, travel_date, pax, unit_price_usd, estimated_price_usd, notes }`
  - `partner`: `{ company, country, volume_band, partnership_type, message }`

### C. Quản trị & Media (`backend/src/models/AdminUser.js`, `MediaFile.js`)

- **`admin_users`**:
  - `email` (`unique`, lowercase), `name`, `passwordHash` (`scrypt` + salt 16-byte ngẫu nhiên), `role` (`super_admin` | `editor`), `isActive` (`Boolean`), `lastLoginAt` (`Date`), `createdAt`, `updatedAt`.
- **`media_files`**:
  - `filename` (`unique`), `originalName`, `mimeType`, `sizeBytes`, `url` (`/uploads/...`), `uploadedBy` (`ObjectId` ref `AdminUser`), `createdAt`, `updatedAt`.
  - Index `{ createdAt: -1 }`.

---

## 4. Khởi tạo & Seed Idempotent (`backend/database/seed.js`)

- Mongoose tự động đảm bảo các indexes định nghĩa trong schema khi kết nối.
- `npm run db:setup` (chạy `node database/seed.js`) thực hiện `bulkWrite` (`updateOne` với `upsert: true`) an toàn để nạp lại dữ liệu gốc từ `frontend/src/data.js` và `backend/database/seed-data/` (`tours.json`, `posts.json`, `policies.json`) mà không ghi đè dữ liệu vận hành (`inquiries`, `media_files`, tài khoản `admin_users` đã tồn tại).
- Khi khởi động server (`npm start`), nếu collection `tours` đang trống (`countDocuments() === 0`), server tự động gọi `seedDatabase()`.
