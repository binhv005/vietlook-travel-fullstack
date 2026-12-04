# PROJECT ANALYSIS - VIETLOOK TRAVEL FRONTEND

Tài liệu phân tích toàn bộ mã nguồn frontend tại `frontend/`, đối chiếu với tài liệu nghiệp vụ `docs.md` và yêu cầu trong `prompt.md`.

---

## 1. Khảo sát cấu trúc và công nghệ Frontend

### 1.1 Công nghệ sử dụng
- **Framework**: React `19.1.0` + React DOM `19.1.0`
- **Routing**: React Router DOM `7.6.2` (`BrowserRouter`, lazy-loading các route con)
- **Build tool**: Vite `6.3.5`
- **CSS**: Tailwind CSS `4.1.11` (`@tailwindcss/vite`) + custom stylesheet `frontend/src/styles.css`
- **Quản lý trạng thái & i18n**:
  - `LangProvider` (`frontend/src/i18n.jsx`, `frontend/src/i18n-pages.js`, `frontend/src/loc.js`): hỗ trợ song ngữ `en` (English) và `zh` (Tiếng Trung), lưu vào `localStorage` (`vl-lang`).
  - URL Query Parameters (`useSearchParams`) cho lọc và phân trang tại `/tours` và `/travel-guide`.
  - Custom hook `useJson(url)` (`frontend/src/useJson.js`) dùng `fetch()` kết hợp cache `Map` trong bộ nhớ.
- **Analytics & Consent**:
  - `frontend/src/tracking.js` & `frontend/src/components/CookieBanner.jsx`: Google Tag Manager (`VITE_GTM_ID`), GA4 (`VITE_GA4_ID`), Consent Mode v2 (`vl-consent`), sự kiện `page_view`, `form_submit`, `generate_lead`.
- **Xác thực**: Không có chức năng đăng nhập/đăng ký người dùng cuối trên frontend (phù hợp với website giới thiệu B2B DMC & đặt dịch vụ du lịch công khai).

### 1.2 Cấu trúc thư mục `frontend/`
- `frontend/src/App.jsx`: Định tuyến 15 route chính + fallback `*` (`NotFound`).
- `frontend/src/data.js`: Dữ liệu hardcode/demo (`CONTACT`, `RATINGS`, `HERO_SLIDES`, `PACKAGES`, `STYLES`, `REGIONS`, `OTHER_LOCATIONS`, `CAR_CITIES`, `VEHICLES`, `AIRPORTS`, `FAST_TRACK`, `REVIEWS`, `NEWS`, `EXPERIENCES`, `STOP_INFO`).
- `frontend/src/hooks.js`: `usePageTitle` (SEO meta/OG), `useThankYouSubmit` (mock submit form hiện tại — chưa gọi API).
- `frontend/src/components/`: `Header.jsx`, `Footer.jsx`, `Layout.jsx`, `Hero.jsx`, `HomeA.jsx`, `HomeB.jsx`, `TourCards.jsx`, `RealTours.jsx`, `WpContent.jsx`, `CookieBanner.jsx`, `MobileBookBar.jsx`, `Icon.jsx`, `ui.jsx`.
- `frontend/src/pages/`: `Home.jsx`, `HomeRest.jsx`, `Tours.jsx`, `RealTour.jsx`, `ServicePages.jsx`, `CompanyPages.jsx`, `NotFound.jsx`.
- `frontend/public/data/`:
  - `tours.json` (225 bản ghi gồm `tour`, `experience`, `car`) + `tours/<id>.json` (225 file chi tiết)
  - `posts.json` (261 bài viết Travel Guide & News) + `posts/<slug>.json` (261 file chi tiết)
  - `pages/privacy.json` (nội dung chính sách bảo mật)

---

## 2. Phân tích chức năng theo nhóm

### 2.1 Chức năng hiển thị nội dung tĩnh (UI/Branding/i18n)
- Topbar, Header Mega Menu, Footer (pháp nhân công ty, Google Map embed, logo phương thức thanh toán 9Pay/Visa/MC/JCB/Amex).
- Trang chủ: `ServicesL1`, `B2BL2`, `StylesL2`, `HeritageDrum`, `HowToBook`, `WhyL3`.
- Trang `About` (câu chuyện công ty), `ThankYou`, `NotFound`, `CookieBanner`.

### 2.2 Chức năng cần lấy dữ liệu từ Backend
- **Danh sách gói tour nổi bật (Curated Packages)**: `PACKAGES` (9 tour dài ngày) trên Trang chủ (`PackagesL1`), Mega Menu (`Header`), và chi tiết `/tours/:id` (`TourDetail`).
- **Danh mục & Chi tiết Tour / Experience / Car Routes (225 bản ghi)**: `/tours`, `/tours/:id` (`RealTour`), `/private-car` (`CarRoutes`), `/private-car/:city`, `/travel-guide/:slug` (`relTours`).
- **Điểm đến theo vùng miền**: `REGIONS` & `OTHER_LOCATIONS` trên Trang chủ (`RegionsL3`), `/destinations`.
- **Đội xe & thành phố thuê xe**: `VEHICLES` (6 loại xe) & `CAR_CITIES` (7 thành phố) trên Trang chủ, `/private-car`, `/private-car/:city`.
- **Dịch vụ Visa & Airport Fast-track**: `AIRPORTS` (5 sân bay: SGN, HAN, DAD, CXR, PQC) & `FAST_TRACK` (15 gói: arrival/departure/extra) trên `/visa-fast-track`.
- **Bài viết Travel Guide & News (261 bài)**: `ReviewsNewsL3` (4 bài news mới nhất trên trang chủ), `/travel-guide` (danh sách + lọc), `/travel-guide/:slug` (chi tiết + bài liên quan).
- **Đánh giá khách hàng & Điểm xếp hạng**: `REVIEWS` (6 review) & `RATINGS` (Google, Tripadvisor) trên `Hero`, `ReviewSlider` (trang chủ, chi tiết tour, giới thiệu).
- **Dự án hợp tác B2B & Chính sách pháp lý**: `PROJECTS` tại `/partners`, 4 trang chính sách (`terms`, `privacy`, `payment`, `cancellation`) tại `/policies/:slug`.
- **Thông tin liên hệ & pháp nhân**: `CONTACT` (hotline, WhatsApp, email, địa chỉ, số ĐKKD/giấy phép).

### 2.3 Chức năng gửi dữ liệu lên Backend (Hiện đang mock bằng `useThankYouSubmit`)
1. **Form lập kế hoạch chuyến đi (`trip-plan`)** tại `PlanFormL3` (Trang chủ `#plan` & `/contact`):
   - Input: `name*`, `email*`, `phone`, `month`, `pax`, `length` (`w1`/`w2`/`w3`), `destinations`, `message`, `agency` (checkbox B2B).
2. **Form đặt tour / yêu cầu báo giá tour (`booking`)** tại `TourDetail` & `RealTour` (`#book`):
   - Input: `name*`, `email*`, `date`, `pax`, `tour` (id hoặc code).
3. **Form yêu cầu báo giá thuê xe (`car-quote`)**:
   - Biến thể 1 (`PrivateCar` `#car-form`): `name*`, `email*`, `pickup`, `dropoff`, `date`, `pax`, `vehicle`, `lang` (ngôn ngữ tài xế).
   - Biến thể 2 (`CarCity`): `city`, `service` (tab: Airport transfer / Day trip / Multi-day), `pickup`, `dropoff`, `date`, `pax`, `vehicle`, `contact*` (email hoặc WhatsApp).
4. **Form đặt dịch vụ Visa / Fast-track (`fast-track`)** tại `VisaPage` (`#visa-form`):
   - Input: `name*`, `email*`, `nationality*`, `pax`, `date`, `airport`, `flight`, `package` (1..15).
5. **Form đăng ký đối tác B2B (`partner`)** tại `Partners` (`#partner-form`):
   - Input: `company*`, `country`, `name*`, `email*`, `phone`, `volume` (`1–5`, `6–20`, `21–50`, `50+`), `message`.

### 2.4 Chức năng tìm kiếm, lọc, sắp xếp và phân trang
- **Trang chủ Hero Search**: tìm theo `q` (keyword), `where` (region), `len` (`w1`/`w2`/`w3`), `style` -> chuyển hướng `/tours?...`.
- **Trang `/tours`**: lọc đa điều kiện qua URL query (`q`, `region` multi-value, `dest` multi-value, `len` multi-value), đếm số lượng theo từng bộ lọc (faceted counts), phân trang `24` tour/trang (`?page=`).
- **Trang `/travel-guide`**: tìm theo `q`, lọc theo `topic` (`dest`, `north`, `central`, `south`, `seasons`, `food`, `tips`), đếm số bài theo chuyên mục, phân trang `12` bài/trang (`?page=`).

### 2.5 Chức năng xác thực, phân quyền và tính năng bổ sung
- **Frontend công khai**: Không yêu cầu đăng nhập khách hàng.
- **Bảo vệ dữ liệu nhạy cảm phía Backend**: Các API đọc/cập nhật danh sách đơn đặt/yêu cầu liên hệ chứa PII (email, SĐT, thông tin chuyến bay) phải yêu cầu xác thực nội bộ (`X-Admin-Key` / Bearer key cấu hình qua biến môi trường).
- **Thông báo đánh giá / lead (theo `docs.md` mục 8)**: Tích hợp sẵn module gửi thông báo qua Telegram Bot API khi cấu hình `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` trong `.env` (webhook TripAdvisor + thông báo khi có lead/booking mới).
- **Trạng thái UI**: Đảm bảo các màn hình hỗ trợ đầy đủ `loading` (skeleton/spinner), `success` (redirect `/thank-you` kèm mã tham chiếu), `error` (thông báo lỗi rõ ràng trên form không mất dữ liệu đang nhập), và `empty state` (khi không có kết quả tìm kiếm/lọc).

---

## 3. Bảng phân tích chức năng và API dự kiến

| STT | Trang / Module | Chức năng | Dữ liệu cần thiết | API dự kiến | Mức độ ưu tiên |
|---|---|---|---|---|---|
| 1 | Cấu hình chung (`Header`, `Footer`, `Contact`) | Lấy thông tin liên hệ, pháp nhân, đánh giá tổng hợp | `CONTACT`, `RATINGS`, `OTHER_LOCATIONS` | `GET /api/site-config` | Cao |
| 2 | Trang chủ (`Hero`, `RegionsL3`, `Destinations`) | Hiển thị điểm đến theo 3 miền & slide hero | `HERO_SLIDES`, `REGIONS`, `OTHER_LOCATIONS` | `GET /api/destinations`, `GET /api/hero-slides` | Trung bình |
| 3 | Trang chủ & Chi tiết gói tour (`PackagesL1`, `TourDetail`) | Hiển thị 9 gói tour dài ngày chọn lọc & lịch trình điểm dừng | `PACKAGES`, `STOP_INFO` | `GET /api/packages`, `GET /api/packages/:id` | Cao |
| 4 | Trang `/tours` & `/tours/:id` (`Tours`, `RealTour`) | Tìm kiếm, lọc đa chiều, phân trang 24/trang & chi tiết 225 tour/experience | `tours` (id, code, title, kind, region, types, days, nights, priceFrom, currency, html, inclusions, exclusions, children, cancellation, prices, outline) | `GET /api/tours`, `GET /api/tours/:id` | Cao |
| 5 | Trang chủ & `/private-car`, `/private-car/:city` | Hiển thị đội xe, thành phố & các tuyến xe riêng | `VEHICLES`, `CAR_CITIES`, `tours` (`kind='car'`) | `GET /api/cars/overview`, `GET /api/tours?kind=car` | Cao |
| 6 | Trang `/visa-fast-track` | Hiển thị 5 sân bay & bảng giá 15 gói fast-track | `AIRPORTS`, `FAST_TRACK` | `GET /api/fast-track` | Cao |
| 7 | Trang chủ & `/about`, `/tours/:id` (`ReviewSlider`) | Hiển thị đánh giá khách hàng & điểm TripAdvisor/Google | `REVIEWS`, `RATINGS` | `GET /api/reviews` | Trung bình |
| 8 | Trang chủ (`CultureL3`) | Hiển thị trải nghiệm văn hóa & du thuyền | `EXPERIENCES` (`culture`, `cruises`) | `GET /api/experiences` | Trung bình |
| 9 | Trang `/travel-guide`, `/travel-guide/:slug`, Trang chủ (`ReviewsNewsL3`) | Danh sách 261 bài viết, tìm kiếm, lọc topic, phân trang 12/trang & chi tiết bài | `posts` (slug, title, date, categories, topics, img, excerpt, html) | `GET /api/posts`, `GET /api/posts/:slug` | Cao |
| 10 | Trang `/partners` | Hiển thị dự án hợp tác B2B | `partner_projects` | `GET /api/partner-projects` | Trung bình |
| 11 | Trang `/policies/:slug` | Hiển thị chính sách pháp lý (`terms`, `privacy`, `payment`, `cancellation`) | `policies` (slug, title, html, modified, is_pending) | `GET /api/policies/:slug` | Cao |
| 12 | Form Lập kế hoạch chuyến đi (`PlanFormL3`) | Gửi & lưu yêu cầu thiết kế tour miễn phí (B2C/B2B) | `name`, `email`, `phone`, `month`, `pax`, `length`, `destinations`, `message`, `agency` | `POST /api/inquiries/trip-plan` | Cao |
| 13 | Form Đặt tour (`TourDetail`, `RealTour`) | Gửi & lưu yêu cầu đặt tour theo `tourId`/`tourCode` | `name`, `email`, `date`, `pax`, `tour` | `POST /api/inquiries/booking` | Cao |
| 14 | Form Báo giá thuê xe (`PrivateCar`, `CarCity`) | Gửi & lưu yêu cầu báo giá xe (hỗ trợ cả form chung & form theo thành phố) | `name`/`contact`, `email`, `city`, `service`, `pickup`, `dropoff`, `date`, `pax`, `vehicle`, `lang` | `POST /api/inquiries/car-quote` | Cao |
| 15 | Form Đặt Visa / Fast-track (`VisaPage`) | Gửi & lưu yêu cầu đặt gói fast-track theo sân bay & chuyến bay | `name`, `email`, `nationality`, `pax`, `date`, `airport`, `flight`, `package` | `POST /api/inquiries/fast-track` | Cao |
| 16 | Form Đăng ký đối tác B2B (`Partners`) | Gửi & lưu hồ sơ đại lý/đối tác du lịch | `company`, `country`, `name`, `email`, `phone`, `volume`, `message` | `POST /api/inquiries/partner` | Cao |
| 17 | Quản trị/Nội bộ (Protected) & Webhook | Tra cứu & cập nhật trạng thái đơn yêu cầu (bảo vệ `X-Admin-Key`), nhận webhook TripAdvisor -> Telegram | `inquiries`, `reviews`, Telegram env | `GET /api/admin/inquiries`, `PATCH /api/admin/inquiries/:id`, `POST /api/webhooks/tripadvisor` | Trung bình |
