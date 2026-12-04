# Vietlook Travel – Fullstack System

## 1. Giới thiệu dự án

Hệ thống website Fullstack cho **Công ty TNHH Du lịch và Thương mại Vietlook (Vietlook Travel & DMC)** – đơn vị điều hành tour nội địa Việt Nam, thuê xe riêng có tài xế tiếng Anh/tiếng Trung, và dịch vụ Visa / Airport Fast-track tại 5 sân bay quốc tế (SGN, HAN, DAD, CXR, PQC), phục vụ cả khách lẻ (B2C) và đối tác đại lý du lịch (B2B).

Dự án gồm:
- **Frontend (`frontend/`)**: Ứng dụng React SPA song ngữ Anh – Trung (`EN` / `中文`), giữ nguyên toàn bộ giao diện và trải nghiệm ban đầu.
- **Backend (`backend/`)**: RESTful API Node.js + Express + MongoDB (Mongoose), quản lý toàn bộ danh mục 225 tour/trải nghiệm/tuyến xe, 261 bài viết cẩm nang du lịch, bảng giá Fast-track, điểm đến, đội xe, đánh giá, chính sách pháp lý, hệ thống Admin Dashboard (`/admin/*`) với JWT + RBAC và lưu trữ 5 luồng yêu cầu đặt dịch vụ/báo giá.

---

## 2. Công nghệ sử dụng

- **Frontend**: React 19.1, React Router 7.6, Vite 6.3, Tailwind CSS 4.1
- **Backend**: Node.js 24 LTS (ESM), Express 4.21, Zod 3.24, Helmet 8.1, CORS, Express Rate Limit, `jsonwebtoken`, `multer`
- **Database**: **MongoDB** + **Mongoose** (`mongoose ^8.13.2`), URI mặc định `mongodb://127.0.0.1:27017/vietlook_travel`
- **Kiểm thử**: `node:test` (integration test tự động), ESLint, Vite Production Build

---

## 3. Cấu trúc thư mục

```text
VietlookTravel3/
├── frontend/                       # Frontend React + Vite (Public + Admin)
│   ├── public/                     # Assets ảnh tĩnh
│   ├── src/
│   │   ├── admin/                  # Admin Dashboard (/admin/*)
│   │   ├── components/             # Header, Footer, Hero, HomeA/B, TourCards, FormStatus...
│   │   ├── context/CatalogContext.jsx
│   │   ├── pages/                  # Home, Tours, RealTour, ServicePages, CompanyPages, NotFound
│   │   ├── services/api.js         # API Client thống nhất & hook useApiQuery
│   │   ├── data.js                 # Cấu trúc fallback & dữ liệu tham chiếu
│   │   ├── hooks.js                # usePageTitle & useThankYouSubmit nối Backend
│   │   ├── i18n.jsx, i18n-pages.js, loc.js
│   │   └── main.jsx, App.jsx
│   ├── .env.example
│   └── vite.config.js              # Cấu hình Vite & proxy /api, /uploads -> http://localhost:4000
├── backend/                        # Backend Express + MongoDB (Mongoose)
│   ├── database/
│   │   ├── seed-data/              # Dữ liệu JSON gốc phục vụ seeder
│   │   └── seed.js                 # Seeder nạp toàn bộ dữ liệu thực tế vào MongoDB
│   ├── src/
│   │   ├── config/                 # env.js, db.js
│   │   ├── controllers/            # catalogController, inquiryController, adminController, webhookController
│   │   ├── middlewares/            # auth, validate, rateLimiter, upload, errorHandler
│   │   ├── models/                 # Mongoose schemas & models (16 collections)
│   │   ├── repositories/           # catalogRepository, inquiryRepository, adminRepository
│   │   ├── routes/                 # index, catalogRoutes, inquiryRoutes, adminRoutes, webhookRoutes
│   │   ├── services/               # catalogService, inquiryService, adminService, telegramService
│   │   ├── utils/                  # ApiError, asyncHandler, response, password
│   │   ├── validators/             # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/api.test.js           # Bộ test tích hợp API & DB (24 test cases)
│   ├── .env.example
│   └── package.json
├── PROJECT_ANALYSIS.md             # Tài liệu phân tích Frontend (Giai đoạn 1)
├── DATABASE_DESIGN.md              # Thiết kế CSDL & ERD (Giai đoạn 2)
├── API_DOCUMENTATION.md            # Đặc tả RESTful API (Giai đoạn 2)
├── IMPLEMENTATION_REPORT.md        # Báo cáo triển khai & kiểm thử (Giai đoạn 6)
├── PROGRESS.md                     # Nhật ký tiến độ các giai đoạn
└── README.md                       # Tài liệu hướng dẫn này
```

---

## 4. Hướng dẫn cài đặt Frontend

Yêu cầu: **Node.js >= 24.0.0** và **npm**.

```bash
cd frontend
npm install
```

---

## 5. Hướng dẫn cài đặt Backend

```bash
cd backend
npm install
```

---

## 6. Hướng dẫn cấu hình Environment Variables

### Backend (`backend/.env`)
Sao chép `backend/.env.example` thành `backend/.env`:

```env
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/vietlook_travel
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
JWT_SECRET=thay-bang-chuoi-bi-mat-jwt-it-nhat-32-ky-tu
JWT_EXPIRES_IN=8h
ADMIN_SEED_EMAIL=admin@vietlooktravel.com
ADMIN_SEED_PASSWORD=thay-bang-mat-khau-manh
ADMIN_SEED_NAME=Vietlook Super Admin
ADMIN_API_KEY=thay-bang-chuoi-bi-mat-manh
TRIPADVISOR_WEBHOOK_SECRET=thay-bang-chuoi-bi-mat-webhook
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=30
```

> Lưu ý: Không đưa file `.env` hoặc secret key thật lên Git. Để bật thông báo Telegram tự động khi có đơn mới hoặc đánh giá TripAdvisor mới, điền `TELEGRAM_BOT_TOKEN` và `TELEGRAM_CHAT_ID`.

### Frontend (`frontend/.env`)
Sao chép `frontend/.env.example` thành `frontend/.env` nếu cần tùy chỉnh:

```env
VITE_API_BASE_URL=/api
VITE_GTM_ID=
VITE_GA4_ID=
```

- Khi chạy local dev (`npm run dev`), Vite đã cấu hình proxy `/api` trỏ tới `http://localhost:4000`.
- Khi deploy tách biệt domain frontend/backend, đặt `VITE_API_BASE_URL=https://api.vietlooktravel.com/api` và cập nhật `CORS_ORIGIN` ở backend.

---

## 7. Hướng dẫn tạo Database

Cài đặt và chạy dịch vụ **MongoDB** (ví dụ MongoDB Community Server lắng nghe mặc định tại `mongodb://127.0.0.1:27017`). Database (`vietlook_travel`) cùng toàn bộ 16 collections và indexes Mongoose được tự động khởi tạo khi chạy `db:setup` hoặc khi khởi động server.

---

## 8. Hướng dẫn chạy Seed

```bash
cd backend
npm run seed        # Nạp toàn bộ dữ liệu tour, bài viết, xe, fast-track, đánh giá, chính sách, admin seed
# Hoặc:
npm run db:setup
```

`seed` có tính idempotent (sử dụng `bulkWrite` upsert an toàn khi chạy lại nhiều lần). Khi khởi động `npm start`, nếu collection `tours` chưa có dữ liệu, server cũng tự động seed lần đầu.

---

## 9. Hướng dẫn khởi chạy toàn bộ hệ thống

Mở 2 terminal:

**Terminal 1 – Backend:**
```bash
cd backend
npm run dev
# Backend lắng nghe tại http://localhost:4000
```

**Terminal 2 – Frontend:**
```bash
cd frontend
npm run dev
# Frontend chạy tại http://localhost:5173
```

Chạy kiểm thử tự động & kiểm tra build:
```bash
# Backend integration tests
cd backend && npm test

# Frontend lint & production build
cd frontend && npm run lint && npm run build
```

---

## 10. Danh sách API

Xem chi tiết request/response/validation tại [API_DOCUMENTATION.md](file:///d:/TaiLieu/Code/Intern/VietlookTravel3/API_DOCUMENTATION.md).

### Public Read APIs
- `GET /api/health` – Kiểm tra trạng thái server & DB
- `GET /api/site-config` – Thông tin liên hệ, pháp nhân, điểm đánh giá, hero slides, stop info
- `GET /api/destinations` – Điểm đến theo 3 miền & Other locations
- `GET /api/packages` & `GET /api/packages/:id` – 9 gói tour dài ngày nổi bật
- `GET /api/tours` & `GET /api/tours/:id` – Tìm kiếm, lọc (`q`, `kind`, `region`, `dest`, `len`), phân trang, facets & chi tiết 225 tour/trải nghiệm/tuyến xe
- `GET /api/cars/overview` – Đội xe (6 loại), thành phố (7) & tuyến xe theo thành phố
- `GET /api/fast-track` – 5 sân bay & 15 gói Fast-track kèm ma trận giá USD
- `GET /api/experiences` – Culture & Cruises
- `GET /api/reviews` – Đánh giá khách hàng & điểm tổng hợp
- `GET /api/partner-projects` – Dự án hợp tác B2B
- `GET /api/policies/:slug` – Chính sách (`terms`, `privacy`, `payment`, `cancellation`)
- `GET /api/posts` & `GET /api/posts/:slug` – 261 bài viết Travel Guide & News (lọc, tìm kiếm, phân trang)

### Public Submission APIs (Rate-limited + Zod Validated)
- `POST /api/inquiries/trip-plan` – Gửi yêu cầu lập kế hoạch chuyến đi (`Home`, `Contact`)
- `POST /api/inquiries/booking` – Gửi đặt tour (`TourDetail`, `RealTour`)
- `POST /api/inquiries/car-quote` – Gửi yêu cầu báo giá thuê xe (`PrivateCar`, `CarCity`)
- `POST /api/inquiries/fast-track` – Gửi đặt dịch vụ Visa / Fast-track (`VisaPage`)
- `POST /api/inquiries/partner` – Gửi đăng ký đối tác B2B (`Partners`)

### Internal / Protected APIs
- `GET /api/admin/inquiries` (Header `X-Admin-Key`) – Tra cứu danh sách đơn/liên hệ
- `GET /api/admin/inquiries/:referenceCode` (Header `X-Admin-Key`) – Chi tiết đơn
- `PATCH /api/admin/inquiries/:referenceCode/status` (Header `X-Admin-Key`) – Cập nhật trạng thái đơn
- `POST /api/webhooks/tripadvisor` (Header `X-Webhook-Secret`) – Webhook nhận đánh giá mới từ TripAdvisor và thông báo Telegram

---

## 11. Tài khoản / Khóa thử nghiệm

Website frontend công khai không yêu cầu tài khoản đăng nhập cho khách hàng.
Đối với API quản trị nội bộ (`/api/admin/inquiries/*`) và webhook (`/api/webhooks/tripadvisor`), dùng header tương ứng cấu hình trong `backend/.env`:
- Header `X-Admin-Key`: khớp với giá trị `ADMIN_API_KEY` trong `.env` (mặc định trong `.env.example`: `change-me-local-admin-key`, cần thay đổi trước khi đưa lên production).
- Header `X-Webhook-Secret`: khớp với `TRIPADVISOR_WEBHOOK_SECRET` trong `.env`.

---

## 12. Hướng dẫn triển khai Production

1. **Chuẩn bị máy chủ**: Cài đặt Node.js >= 24 LTS, cấu hình reverse proxy (Nginx hoặc Caddy) hỗ trợ HTTPS.
2. **Backend**:
   - Đặt `NODE_ENV=production` trong `backend/.env`.
   - Sinh khóa ngẫu nhiên mạnh cho `ADMIN_API_KEY` và `TRIPADVISOR_WEBHOOK_SECRET`.
   - Cấu hình `CORS_ORIGIN` đúng domain production (ví dụ `https://vietlooktravel.com`).
   - Cấu hình `MONGODB_URI` trỏ tới MongoDB cluster/replica set production có bật xác thực và sao lưu định kỳ (`mongodump`).
   - Chạy `npm ci --omit=dev`, `npm run db:setup`, và khởi chạy bằng process manager (`pm2` hoặc `systemd`).
3. **Frontend**:
   - Đặt `VITE_API_BASE_URL=https://<domain-api>/api` (hoặc `/api` nếu Nginx proxy `/api` cùng domain sang backend port `4000`).
   - Chạy `npm ci && npm run build` để sinh thư mục `frontend/dist/`.
   - Serve `frontend/dist/` bằng Nginx với fallback `try_files $uri $uri/ /index.html` cho SPA routes (và cấu hình SSR/prerender riêng nếu cần chuẩn SEO Google Ads theo `docs.md` mục 3).
