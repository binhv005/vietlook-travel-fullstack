# Vietlook Travel — Fullstack Web & Admin Platform

Nền tảng web Full-Stack cho **Công ty TNHH Du lịch và Thương mại Vietlook (Vietlook Travel & DMC)** — đơn vị điều hành tour du lịch nội địa Việt Nam (B2C & B2B DMC), thuê xe riêng kèm tài xế tiếng Anh/tiếng Trung và dịch vụ Visa / Airport Fast-Track tại 5 sân bay quốc tế (`SGN`, `HAN`, `DAD`, `CXR`, `PQC`).

---

## Mục lục

- [1. Tính năng chính](#1-tính-năng-chính)
- [2. Công nghệ sử dụng](#2-công-nghệ-sử-dụng)
- [3. Cấu trúc thư mục](#3-cấu-trúc-thư-mục)
- [4. Yêu cầu hệ thống & Cài đặt](#4-yêu-cầu-hệ-thống--cài-đặt)
- [5. Biến môi trường (Environment Variables)](#5-biến-môi-trường-environment-variables)
- [6. Khởi tạo Database & Chạy phát triển Local](#6-khởi-tạo-database--chạy-phát-triển-local)
- [7. Kiểm thử & Chất lượng mã nguồn](#7-kiểm-thử--chất-lượng-mã-nguồn)
- [8. Tổng quan API & Phân quyền](#8-tổng-quan-api--phân-quyền)
- [9. Bảo mật & Triển khai Production](#9-bảo-mật--triển-khai-production)

---

## 1. Tính năng chính

### Website Công khai (Public Portal)
- **Song ngữ Anh – Trung (`EN` / `中文`)**: Chuyển đổi ngôn ngữ tức thì (`localStorage`), tự động cập nhật thẻ SEO/meta theo từng trang.
- **Danh mục & Tìm kiếm nâng cao (`/tours`, `/tours/:id`)**: 9 gói tour dài ngày nổi bật và 225 tour / tuyến xe / trải nghiệm với bộ lọc đa điều kiện (vùng miền Bắc–Trung–Nam, điểm đến, thời lượng, phong cách du lịch `style`, từ khóa) và phân trang từ API.
- **Thuê xe riêng & Tuyến theo thành phố (`/private-car`, `/private-car/:city`)**: 6 dòng xe (4–45 chỗ) và 7 thành phố trọng điểm kèm tab chuyển loại hình (`Airport transfer`, `Day trip`, `Multi-day`).
- **Visa & Airport Fast-Track (`/visa-fast-track`)**: Ma trận giá tự động theo 15 gói dịch vụ × 5 sân bay, khóa các tổ hợp không khả dụng ngay trên form và ước tính chi phí tức thời theo số khách.
- **Travel Guide & Tin tức (`/travel-guide`, `/travel-guide/:slug`)**: 260 bài viết phân theo chủ đề, mục lục tự động và thư viện ảnh tối ưu trên Cloudinary CDN.
- **5 Luồng tiếp nhận yêu cầu & Tracking**: `trip-plan`, `booking`, `car-quote`, `fast-track`, `partner` với validate 2 lớp (Client + Zod), chống bấm gửi lặp, mã tham chiếu `VL-YYYYMMDD-XXXXXX`, GTM/GA4 conversion tracking và thông báo Telegram Bot (tùy chọn).

### Cổng Quản trị CMS (`/admin/*`)
- **Xác thực & Phân quyền RBAC**:
  - `super_admin`: Toàn quyền Dashboard (KPI + biểu đồ 14 ngày + nút tạo/xóa dữ liệu mẫu `VL-DEMO-*`), quản lý đơn hàng khách hàng (PII), cấu hình liên hệ/pháp nhân/Hero Slides, chính sách pháp lý, tài khoản Admin và toàn bộ danh mục.
  - `editor`: Quản lý nội dung (Tours, Packages, Travel Guide Posts, Destinations, Vehicles, Car Cities, Fast-Track pricing, Experiences, Reviews, Partner Projects) và Thư viện Media; bị giới hạn truy cập PII đơn hàng, cài đặt hệ thống, chính sách và quản lý người dùng.
- **Thư viện Media**: Upload ảnh JPEG/PNG/WebP/GIF (tối đa 5MB) trực tiếp lên **Cloudinary** khi cấu hình biến môi trường hoặc lưu đĩa cục bộ `/uploads` ở chế độ phát triển.

---

## 2. Công nghệ sử dụng

| Tầng | Công nghệ |
|---|---|
| **Frontend** | React `19.1`, React Router `7.6`, Vite `6.3`, Tailwind CSS `4.1`, `lucide-react`, `dompurify` |
| **Backend** | Node.js `>= 24.0.0` (ESM), Express `4.21`, Zod `3.24`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `multer`, `cloudinary`, `sanitize-html` |
| **Database** | MongoDB + Mongoose `8.13` (16 collections) |
| **Testing & Lint** | Node built-in test runner (`node --test`), ESLint `9` |
| **Deployment** | Vercel (Frontend SPA + rewrites), Render (Backend API), MongoDB Atlas, Cloudinary CDN |

---

## 3. Cấu trúc thư mục

```text
vietlook-travel-fullstack/
├── backend/
│   ├── database/
│   │   ├── demoInquiries.js          # Seeder/Cleaner 14 đơn mẫu cho Dashboard
│   │   ├── seed-data/                # Dữ liệu JSON gốc (tours, posts, privacy)
│   │   └── seed.js                   # Script khởi tạo & nạp dữ liệu MongoDB idempotent
│   ├── src/
│   │   ├── config/                   # env.js, db.js
│   │   ├── controllers/              # catalog, inquiry, admin, webhook controllers
│   │   ├── middlewares/              # auth, validate, rateLimiter, upload, errorHandler
│   │   ├── models/                   # AdminUser, Inquiry, MediaFile, CatalogModels (13 models)
│   │   ├── repositories/             # Truy vấn & thao tác Mongoose
│   │   ├── routes/                   # /api/* routing
│   │   ├── services/                 # Nghiệp vụ, Cloudinary, Telegram
│   │   ├── utils/                    # ApiError, asyncHandler, password (scrypt), sanitizeHtml, response
│   │   ├── validators/               # Zod schemas cho public, inquiry và admin
│   │   ├── app.js                    # Khởi tạo Express app
│   │   └── server.js                 # Entrypoint server & auto-seed lần đầu
│   ├── tests/api.test.js             # 28 integration tests (Catalog, Inquiries, RBAC, Security)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/                       # Manifest/asset dự phòng
│   ├── src/
│   │   ├── admin/                    # AdminAuthContext, adminApi, AdminLayout, AdminRoutes, pages/*
│   │   ├── components/               # Header, Footer, Hero, HomeA/B, WpContent, Icon (lucide-react)...
│   │   ├── context/CatalogContext.jsx
│   │   ├── pages/                    # Home, Tours, RealTour, ServicePages, CompanyPages, NotFound
│   │   ├── services/api.js           # apiFetch, useApiQuery, submitInquiry
│   │   ├── data.js                   # Dữ liệu fallback & tham chiếu
│   │   ├── hooks.js                  # usePageTitle, useThankYouSubmit
│   │   ├── i18n.jsx, i18n-pages.js, loc.js
│   │   ├── img.js                    # Bộ phân giải URL ảnh Cloudinary CDN / local
│   │   └── App.jsx, main.jsx, styles.css
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── .gitignore
└── README.md
```

---

## 4. Yêu cầu hệ thống & Cài đặt

- **Node.js**: `>= 24.0.0` và **npm**
- **MongoDB**: MongoDB Community Server cục bộ (`127.0.0.1:27017`) hoặc MongoDB Atlas URI

Cài đặt dependencies cho cả Backend và Frontend:

```bash
cd backend
npm install

cd ../frontend
npm install
```

---

## 5. Biến môi trường (Environment Variables)

### Backend (`backend/.env`)
Tạo `backend/.env` từ `backend/.env.example`:

```env
NODE_ENV=development
PORT=4000

MONGODB_URI=mongodb://127.0.0.1:27017/vietlook_travel
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173

JWT_SECRET=replace-with-strong-random-jwt-secret-min-32-chars
JWT_EXPIRES_IN=8h

ADMIN_SEED_EMAIL=admin@vietlooktravel.com
ADMIN_SEED_PASSWORD=ChangeMeNow123!
ADMIN_SEED_NAME=Vietlook Super Admin

ADMIN_API_KEY=change-me-local-admin-key
TRIPADVISOR_WEBHOOK_SECRET=change-me-webhook-secret

# Tùy chọn thông báo Telegram (bỏ trống nếu chưa dùng)
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=

# Rate limiting (tách riêng bucket inquiry và admin login)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=30
RATE_LIMIT_LOGIN_MAX=10

# Cloudinary (bỏ trống khi chạy dev để lưu ảnh upload vào backend/uploads/)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=vietlook-travel
```

### Frontend (`frontend/.env`)
Tạo `frontend/.env` từ `frontend/.env.example`:

```env
# Khi chạy local với Vite proxy (/api -> http://localhost:4000) hoặc Nginx cùng domain:
VITE_API_BASE_URL=/api

# Khi deploy tách domain Frontend (Vercel) và Backend (Render):
# VITE_API_BASE_URL=https://<your-backend-domain>/api

VITE_CLOUDINARY_BASE=https://res.cloudinary.com/ai1z2oaj/image/upload/f_auto,q_auto/vietlook-travel/public
VITE_GTM_ID=
VITE_GA4_ID=
```

---

## 6. Khởi tạo Database & Chạy phát triển Local

1. **Nạp dữ liệu mẫu & tài khoản Super Admin đầu tiên**:

```bash
cd backend
npm run db:setup
```

> Lệnh `seed.js` sử dụng `bulkWrite` upsert nên an toàn khi chạy lại nhiều lần. Ngoài môi trường `test`, nếu collection `inquiries` đang trống sẽ tự động tạo sẵn 14 đơn mẫu cho Dashboard.

2. **Khởi chạy 2 tiến trình dev (2 terminal)**:

```bash
# Terminal 1 — Backend API (http://localhost:4000)
cd backend
npm run dev

# Terminal 2 — Frontend Vite (http://localhost:5173)
cd frontend
npm run dev
```

Truy cập:
- Website công khai: `http://localhost:5173`
- Trang quản trị: `http://localhost:5173/admin` (đăng nhập bằng `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD`)

---

## 7. Kiểm thử & Chất lượng mã nguồn

### Backend Integration Tests
Bộ test tự tạo database tạm `vietlook_travel_test_<timestamp>` và tự xóa sạch sau khi chạy xong:

```bash
cd backend
npm test
```

Bao gồm **28 test cases** trong 3 suite:
- `Catalog & Content APIs` (`10` tests)
- `Form Submissions, Validation, Auth & Webhook` (`8` tests)
- `Admin Auth, RBAC, Stats, Media Upload & Full CRUD Sync` (`10` tests, gồm hồi quy bảo mật P0/P1/P2–P3)

### Frontend Lint & Production Build

```bash
cd frontend
npm run lint
npm run build
```

---

## 8. Tổng quan API & Phân quyền

Tất cả endpoint có tiền tố `/api` (trả về `{ success: true, data, meta? }` hoặc `{ success: false, error: { code, message, details? } }`):

- **Public Catalog (`GET`)**: `/health`, `/site-config`, `/destinations`, `/packages`, `/packages/:id`, `/tours`, `/tours/:id`, `/cars/overview`, `/fast-track`, `/experiences`, `/reviews`, `/partner-projects`, `/policies/:slug`, `/posts`, `/posts/:slug`.
- **Public Inquiries (`POST`, rate-limited)**: `/inquiries/trip-plan`, `/inquiries/booking`, `/inquiries/car-quote`, `/inquiries/fast-track`, `/inquiries/partner`.
- **Webhook (`POST`, header `X-Webhook-Secret`)**: `/webhooks/tripadvisor`.
- **Admin Auth**: `POST /admin/auth/login` (dùng `loginRateLimiter`), `GET /admin/auth/me`, `POST /admin/auth/change-password`.
- **Admin Content (`editor` & `super_admin`)**: `GET /admin/stats` (ẩn PII đơn hàng với `editor`), CRUD `/admin/tours`, `/admin/packages`, `/admin/posts`, `/admin/destinations`, `/admin/vehicles`, `/admin/car-cities`, `/admin/fast-track/:id`, `/admin/experiences`, `/admin/reviews`, `/admin/partner-projects`, `/admin/media`.
- **Admin Privileged (`super_admin` only)**: `/admin/users*`, `/admin/inquiries*`, `/admin/demo-data`, `/admin/policies*`, `/admin/site-settings*`.

---

## 9. Bảo mật & Triển khai Production

### Cơ chế bảo mật tích hợp
- **Chống Stored XSS**: Làm sạch HTML bằng `sanitize-html` ở Backend khi lưu `Tour`/`Post`/`Policy` và `DOMPurify` ở Frontend trước khi render.
- **Upload an toàn**: Chỉ cho phép JPEG/PNG/WebP/GIF tối đa 5MB, từ chối `.svg`, kiểm tra **magic bytes** thực tế trước khi lưu đĩa/Cloudinary, và gắn `X-Content-Type-Options: nosniff` + `Content-Security-Policy: default-src 'none'; sandbox` cho `/uploads`.
- **Xác thực & Phiên**: Mật khẩu băm `scrypt` + salt ngẫu nhiên 16 bytes, JWT ký `HS256` kèm `tokenVersion` tự động vô hiệu hóa mọi token cũ khi đổi mật khẩu, đổi vai trò hoặc khóa tài khoản.
- **Chống DoS & Injection**: Zod validate mọi input (chặn NoSQL operator injection), tách riêng `loginRateLimiter` khỏi `inquiryRateLimiter`, cấu hình `helmet` và CORS whitelist/wildcard.

### Lưu ý khi Deploy (Vercel + Render + MongoDB Atlas)
1. Đặt `NODE_ENV=production`, `JWT_SECRET` (ngẫu nhiên >= 32 ký tự), `ADMIN_API_KEY`, `TRIPADVISOR_WEBHOOK_SECRET`, `MONGODB_URI`, và `CORS_ORIGIN` (ví dụ domain Vercel chính và preview pattern) trên Render.
2. Cấu hình `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` trên Render để ảnh upload từ Admin không bị mất khi container Render khởi động lại.
3. Trên Vercel, thiết lập `Root Directory = frontend`, `VITE_API_BASE_URL=https://<backend-render-domain>/api` và `VITE_CLOUDINARY_BASE`. File [frontend/vercel.json](frontend/vercel.json) đã cấu hình rewrite SPA về `/index.html`.
