# PHÂN TÍCH DỰ ÁN & KIẾN TRÚC ADMIN DASHBOARD - VIETLOOK TRAVEL

Tài liệu rà soát toàn bộ source code hiện tại (`frontend/` và `backend/`), đánh giá tình trạng từng module và đề xuất kiến trúc triển khai **Admin Dashboard** thực tế, tuân thủ `frontend/admin-prompt.md`.

---

## GIAI ĐOẠN 1: BÁO CÁO PHÂN TÍCH DỰ ÁN

### 1.1. Cấu trúc source code & công nghệ hiện có
- **Frontend (`frontend/`)**:
  - **Framework**: React `19.1.0`, React Router DOM `7.6.2`, Vite `6.3.5`, Tailwind CSS `4.1.11` (`@tailwindcss/vite`).
  - **Routing (`frontend/src/App.jsx`)**: 15 route công khai (`/`, `/tours`, `/tours/:id`, `/destinations`, `/private-car`, `/private-car/:city`, `/visa-fast-track`, `/partners`, `/travel-guide`, `/travel-guide/:slug`, `/about`, `/contact`, `/thank-you`, `/policies/:slug`, `*`). Các trang con dùng `React.lazy` + `Suspense`.
  - **Components dùng chung (`frontend/src/components/`)**: `Layout.jsx`, `Header.jsx`, `Footer.jsx`, `Hero.jsx`, `HomeA.jsx`, `HomeB.jsx`, `TourCards.jsx`, `RealTours.jsx`, `WpContent.jsx`, `CookieBanner.jsx`, `MobileBookBar.jsx`, `FormStatus.jsx`, `Icon.jsx`, `ui.jsx`.
  - **Quản lý State & API**:
    - `LangProvider` (`frontend/src/i18n.jsx`, `frontend/src/i18n-pages.js`, `frontend/src/loc.js`) cho song ngữ `en` / `zh`.
    - `CatalogProvider` (`frontend/src/context/CatalogContext.jsx`) đồng bộ dữ liệu cấu hình & danh mục từ Backend.
    - `frontend/src/services/api.js` (`apiFetch`, `useApiQuery`, `submitInquiry`) dùng `VITE_API_BASE_URL` (kèm proxy `/api` -> `http://localhost:4000` trong `vite.config.js`).
  - **Tracking bên thứ ba**: GTM / GA4 + Google Consent Mode v2 (`frontend/src/tracking.js`), Google Maps embed (`Footer.jsx`).
- **Backend (`backend/`)**:
  - **Runtime & Framework**: Node.js `v24.15.0` (ESM), Express `4.21.2`, Zod `3.24.2`, Helmet `8.1.0`, CORS, `express-rate-limit`.
  - **Database**: MongoDB (`mongoose ^8.13.2`), 16 collections (`backend/src/models/`), dữ liệu thực tế đã seed (`9` packages, `225` tours gồm `182` tours + `43` car routes, `261` posts, `6` vehicles, `7` car cities, `5` airports, `15` fast-track packages, `6` reviews, `3` partner projects, `4` policies, `12` destinations, `8` experiences).
  - **Phân tầng**: `config/`, `controllers/`, `services/`, `repositories/`, `validators/`, `middlewares/`, `routes/`, `utils/`.
  - **Xác thực hiện tại**: Mới chỉ có `X-Admin-Key` tĩnh trong `backend/src/middlewares/auth.js` cho 3 route `/api/admin/inquiries*` và `X-Webhook-Secret` cho `/api/webhooks/tripadvisor`. Chưa có hệ thống tài khoản Admin, đăng nhập, phân quyền, hay Admin UI.

---

### 1.2 & 1.3. Bảng tổng hợp các module, chức năng & đánh giá tình trạng

| Tên module | Chức năng | Frontend | Backend | Database | Trạng thái | Hướng xử lý |
|---|---|---|---|---|---|---|
| **1. Xác thực & Tài khoản Admin** | Đăng nhập/đăng xuất, đổi mật khẩu, phân quyền `super_admin` / `editor`, quản lý user Admin | Chưa có | Chỉ có `X-Admin-Key` tĩnh (`auth.js`) | Chưa có bảng `admin_users` | Chưa có / Thiếu kiểm soát phiên & RBAC | Tạo migration `admin_users`, JWT auth (`Bearer`), hash mật khẩu bằng `node:crypto.scrypt`, trang `/admin/login`, guard bảo vệ route & API theo role |
| **2. Dashboard Tổng quan** | Thống kê KPI thực tế (số tour, bài viết, đơn mới, tổng đơn, đánh giá), biểu đồ xu hướng 14 ngày, hoạt động gần đây | Chưa có | Chưa có API `/api/admin/stats` | Đọc tổng hợp từ các bảng hiện có | Chưa có | Xây dựng `GET /api/admin/stats` truy vấn SQL thực tế và trang tổng quan `/admin` |
| **3. Yêu cầu & Đặt dịch vụ (Inquiries)** | Xem danh sách, tìm kiếm, lọc theo loại (`trip-plan`, `booking`, `car-quote`, `fast-track`, `partner`) & trạng thái, xem chi tiết 1-1, đổi trạng thái, xóa | Khách gửi form đã hoạt động; Admin UI chưa có | Đã có `GET`, `PATCH status` | Đã có `inquiries` + 5 bảng chi tiết 1-1 | Đã có API nhưng chưa có Admin UI & thiếu tìm kiếm/xóa | Bổ sung tìm kiếm (`q`), xóa đơn (`DELETE`), xây dựng module `/admin/inquiries` kèm drawer chi tiết & xác nhận xóa |
| **4. Tour & Trải nghiệm (`tours`)** | Quản lý 225 tour (`tour`, `experience`, `car`): danh sách, tìm, lọc, thêm, sửa, xóa, vùng miền, loại tour, giá, lịch trình HTML | Hiển thị công khai đã tích hợp | Chỉ có `GET` công khai | Đã có `tours`, `tour_regions`, `tour_types` | Chưa có Admin CRUD | Bổ sung `POST/PUT/DELETE /api/admin/tours` (transaction cập nhật cả `tour_regions`, `tour_types`) & trang `/admin/tours` |
| **5. Gói Tour dài ngày (`packages`)** | Quản lý 9 gói tour nổi bật trang chủ: thêm, sửa, xóa, bật/tắt `featured`, sắp xếp `sort_order` | Hiển thị công khai đã tích hợp | Chỉ có `GET` công khai | Đã có `packages` | Chưa có Admin CRUD | Bổ sung `POST/PUT/DELETE /api/admin/packages` & trang `/admin/packages` |
| **6. Bài viết Travel Guide & News (`posts`)** | Quản lý 261 bài viết: tìm kiếm, lọc chuyên mục/topic, thêm, sửa, xóa, nội dung HTML, SEO excerpt/slug | Hiển thị công khai đã tích hợp | Chỉ có `GET` công khai | Đã có `posts`, `post_topics` | Chưa có Admin CRUD | Bổ sung `POST/PUT/DELETE /api/admin/posts` (cập nhật `post_topics`) & trang `/admin/posts` |
| **7. Điểm đến (`destinations`)** | Quản lý 12 điểm đến theo 3 miền (`north`, `central`, `south`) + cấu hình `other_locations` | Hiển thị công khai đã tích hợp | Chỉ có `GET` công khai | Đã có `destinations` | Chưa có Admin CRUD | Bổ sung `POST/PUT/DELETE /api/admin/destinations` & tab Điểm đến trong `/admin/services` |
| **8. Đội xe & Thành phố thuê xe (`vehicles`, `car_cities`)** | Quản lý 6 dòng xe (giá, số chỗ, model, ảnh) & 7 thành phố đón xe | Hiển thị công khai đã tích hợp | Chỉ có `GET` công khai | Đã có `vehicles`, `car_cities` | Chưa có Admin CRUD | Bổ sung `PUT/POST/DELETE /api/admin/vehicles` & `/api/admin/car-cities` trong `/admin/services` |
| **9. Visa & Fast-Track (`airports`, `fast_track_*`)** | Quản lý 15 gói dịch vụ & ma trận giá USD tại 5 sân bay (`SGN`, `HAN`, `DAD`, `CXR`, `PQC`) | Hiển thị công khai đã tích hợp | Chỉ có `GET` công khai | Đã có `airports`, `fast_track_packages`, `fast_track_prices` | Chưa có Admin chỉnh sửa ma trận giá | Bổ sung `PUT /api/admin/fast-track/:id` cập nhật thông tin gói + ma trận giá 5 sân bay |
| **10. Đánh giá khách hàng (`reviews`)** | Kiểm duyệt, ẩn/hiện (`is_published`), thêm/sửa/xóa review (TripAdvisor/Google/Direct) | Hiển thị công khai + Webhook có sẵn | Chỉ có `GET` & Webhook `POST` | Đã có `reviews` | Chưa có Admin CRUD & duyệt | Bổ sung `GET/POST/PUT/PATCH/DELETE /api/admin/reviews` & trang `/admin/reviews` |
| **11. Dự án hợp tác B2B & Experiences** | Quản lý `partner_projects` (bật/tắt `is_pending`, sửa tiêu đề/tóm tắt) & `experiences` (`culture`/`cruises`) | Hiển thị công khai đã tích hợp | Chỉ có `GET` công khai | Đã có `partner_projects`, `experiences` | Chưa có Admin CRUD | Bổ sung CRUD API & giao diện quản lý tại `/admin/reviews` hoặc `/admin/services` |
| **12. Chính sách pháp lý (`policies`)** | Cập nhật nội dung 4 chính sách (`terms`, `privacy`, `payment`, `cancellation`), chuyển trạng thái `is_pending` khi có nội dung thật | Hiển thị công khai đã tích hợp | Chỉ có `GET` công khai | Đã có `policies` | Chưa có Admin chỉnh sửa | Bổ sung `PUT /api/admin/policies/:slug` & tab Chính sách trong `/admin/settings` |
| **13. Cấu hình Website (`site_settings`)** | Cập nhật thông tin liên hệ, pháp nhân (ĐKKD, giấy phép lữ hành), điểm đánh giá tổng hợp (`ratings`), `hero_slides`, `other_locations` | Hiển thị công khai đã tích hợp | Chỉ có `GET` công khai | Đã có `site_settings` | Chưa có Admin cập nhật | Bổ sung `PUT /api/admin/site-settings/:key` & tab Cấu hình trong `/admin/settings` |
| **14. Quản lý Hình ảnh & Upload (`media_files`)** | Upload ảnh mới cho Tour, Bài viết, Xe, Dự án, Review; xem thư viện & xóa ảnh upload | Chưa có | Chưa có | Chưa có bảng `media_files` | Chưa có | Tạo bảng `media_files`, endpoint `POST/GET/DELETE /api/admin/media` dùng `multer`, phục vụ tĩnh `/uploads` qua Express + proxy Vite |

---

## GIAI ĐOẠN 2: KIẾN TRÚC TRIỂN KHAI ADMIN DASHBOARD

### 2.1. Kiến trúc Frontend Admin (`frontend/src/admin/`)
- Tách chunk riêng bằng `React.lazy` tại `App.jsx` dưới prefix `/admin/*` để không làm tăng dung lượng bundle trang công khai và giữ nguyên 100% UI/UX hiện có.
- Các route quản trị:
  - `/admin/login` — Trang đăng nhập Admin (email + password, hiện lỗi rõ ràng, lưu JWT an toàn).
  - `/admin` (`AdminDashboard`) — Tổng quan KPI thực tế, biểu đồ cột xu hướng yêu cầu 14 ngày, phân bổ theo loại dịch vụ, danh sách đơn mới nhất.
  - `/admin/inquiries` — Quản lý 5 luồng đơn đặt & liên hệ (tìm kiếm, lọc `type`/`status`, modal chi tiết bảng con 1-1, cập nhật trạng thái, xóa).
  - `/admin/tours` — Quản lý 225 tour/trải nghiệm/tuyến xe (tìm, lọc `kind`/`region`, phân trang, modal/drawer tạo & sửa đầy đủ trường, chọn vùng miền/loại, upload ảnh).
  - `/admin/packages` — Quản lý 9 gói tour nổi bật (CRUD, bật `featured`, thứ tự hiển thị).
  - `/admin/posts` — Quản lý 261 bài viết Travel Guide & News (tìm, lọc `topic`, phân trang, CRUD nội dung HTML & excerpt SEO, upload ảnh).
  - `/admin/services` — Quản lý tập trung dịch vụ: Tabs cho **Điểm đến**, **Đội xe & Thành phố**, **Bảng giá Visa Fast-Track (15×5)**, **Culture & Cruises**.
  - `/admin/reviews` — Tabs quản lý **Đánh giá khách hàng** (duyệt ẩn/hiện, CRUD) và **Dự án hợp tác B2B**.
  - `/admin/settings` — Tabs quản lý **Thông tin công ty & Pháp nhân**, **Hero Slides & Ratings**, **Chính sách pháp lý (4 trang)**, **Thư viện Media Upload**.
  - `/admin/users` — Quản lý tài khoản Admin (`super_admin` mới được truy cập: tạo tài khoản `editor`/`super_admin`, khóa/mở khóa, đặt lại mật khẩu).
- **Layout Admin (`AdminLayout.jsx`)**:
  - Sidebar có thể thu gọn trên desktop, drawer trên mobile, nhóm điều hướng rõ ràng.
  - Header chứa nút thu gọn sidebar, breadcrumb động, badge vai trò + tên tài khoản Admin đang đăng nhập, nút "Xem Website" (mở `/`) và nút Đăng xuất.
  - Bảng màu đồng nhất với hệ thống thiết kế Vietlook (`#0b2c4d` brand-dark, `#0f5ea8` brand, `#f29111` accent, `#f3f7fb` mist, `#e3e7ec` line).
  - Modal xác nhận cho mọi thao tác xóa/khóa tài khoản; Toast thông báo kết quả thao tác; hỗ trợ đầy đủ Loading, Empty, Error và Success state.

### 2.2. Kiến trúc Backend & Bảo mật (`backend/`)
- **Mongoose Collections mới (`admin_users`, `media_files`)**:
  - Collection `admin_users` (`email` UNIQUE, `name`, `passwordHash`, `role` enum `['super_admin', 'editor']`, `isActive`, `lastLoginAt`, `createdAt`, `updatedAt`).
  - Collection `media_files` (`filename` UNIQUE, `originalName`, `mimeType`, `sizeBytes`, `url`, `uploadedBy` ObjectId ref `AdminUser`, `createdAt`, `updatedAt`).
- **Authentication & Authorization**:
  - Hash mật khẩu bằng `node:crypto.scrypt` kèm salt ngẫu nhiên 16 byte (không lưu plaintext, không trả `password_hash` trong API).
  - JWT ký `HS256` (`jsonwebtoken`) với `JWT_SECRET` từ biến môi trường (`backend/.env`), thời hạn `JWT_EXPIRES_IN` (mặc định `8h`), trả về `401` khi hết hạn/không hợp lệ.
  - Middleware `requireAdminAuth`: xác thực Bearer JWT (hoặc `X-Admin-Key` cho tích hợp máy-máy khi cấu hình), kiểm tra user còn `is_active = 1` trong DB.
  - Middleware `requireRole('super_admin')`: chặn tài khoản `editor` truy cập API quản lý user hoặc xóa cấu hình nhạy cảm (`403 Forbidden`).
  - Khởi tạo tài khoản `super_admin` ban đầu hoàn toàn qua biến môi trường `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`, `ADMIN_SEED_NAME` (không hardcode mật khẩu trong source code).
- **Thống kê & CRUD APIs**:
  - `GET /api/admin/stats` — Số liệu tổng hợp thực tế từ MongoDB + chuỗi thời gian 14 ngày.
  - `POST /api/admin/auth/login`, `GET /api/admin/auth/me`, `POST /api/admin/auth/change-password`.
  - CRUD đầy đủ & validation Zod cho `/api/admin/users`, `/api/admin/inquiries`, `/api/admin/tours`, `/api/admin/packages`, `/api/admin/posts`, `/api/admin/destinations`, `/api/admin/vehicles`, `/api/admin/car-cities`, `/api/admin/fast-track`, `/api/admin/experiences`, `/api/admin/reviews`, `/api/admin/partner-projects`, `/api/admin/policies`, `/api/admin/site-settings`, `/api/admin/media`.
  - Tự động cập nhật `CatalogContext` trên frontend công khai (invalidate/refresh khi người dùng quay lại hoặc không cache cứng gây lệch dữ liệu sau khi Admin sửa).
