# API DOCUMENTATION - VIETLOOK TRAVEL BACKEND

Base URL mặc định khi phát triển cục bộ: `http://localhost:4000/api`
Mọi response đều dùng định dạng JSON UTF-8.

---

## Quy ước chung

### Response thành công
```json
{
  "success": true,
  "data": { ... },
  "meta": { ... }
}
```

### Response lỗi
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error summary",
    "details": [
      { "field": "email", "message": "Invalid email address" }
    ]
  }
}
```

### HTTP Status Codes
- `200 OK`: Truy vấn/cập nhật thành công
- `201 Created`: Tạo mới tài nguyên/yêu cầu thành công
- `400 Bad Request`: Dữ liệu đầu vào không hợp lệ / vi phạm ràng buộc nghiệp vụ
- `401 Unauthorized`: Thiếu hoặc sai `X-Admin-Key` / `X-Webhook-Secret`
- `404 Not Found`: Không tìm thấy tài nguyên
- `429 Too Many Requests`: Vượt quá giới hạn tần suất gửi request (rate limit)
- `500 Internal Server Error`: Lỗi hệ thống nội bộ (không trả stack trace ở production)

---

## 1. Health & Site Config

### `GET /api/health`
- **Mục đích**: Kiểm tra trạng thái server và kết nối database.
- **Auth**: Public.
- **Response `200`**: `{ "success": true, "data": { "status": "ok", "database": "connected", "timestamp": "..." } }`

### `GET /api/site-config`
- **Mục đích**: Lấy thông tin `contact`, `ratings`, `heroSlides`, `otherLocations`, `stopInfo`.
- **Auth**: Public.
- **Response `200`**: Trả về object chứa đúng cấu trúc frontend đang sử dụng.

---

## 2. Destinations, Packages & Tours

### `GET /api/destinations`
- **Mục đích**: Lấy danh sách điểm đến chia theo `north`, `central`, `south` và `otherLocations`.
- **Auth**: Public.
- **Response `200`**: `{ "success": true, "data": { "regions": { "north": [...], "central": [...], "south": [...] }, "otherLocations": { "count": 32, "avatars": [...] } } }`

### `GET /api/packages`
- **Mục đích**: Lấy danh sách 9 gói tour dài ngày nổi bật (`PACKAGES`).
- **Query params**:
  - `region` (optional): `north | central | south`
  - `len` (optional): `w1 | w2 | w3`
- **Auth**: Public.
- **Response `200`**: `{ "success": true, "data": [ ... ] }`

### `GET /api/packages/:id`
- **Mục đích**: Lấy chi tiết 1 gói tour nổi bật theo `id` (kèm `stopInfo` cho các điểm dừng).
- **Auth**: Public.
- **Errors**: `404` nếu không tìm thấy.

### `GET /api/tours`
- **Mục đích**: Tìm kiếm, lọc đa chiều và phân trang danh sách tour / experience / tuyến xe từ database (225 bản ghi).
- **Query params**:
  - `q` (optional): từ khóa tìm theo `title`, `summary`, `types`, `code`
  - `kind` (optional): `tour | experience | car | inbound` (mặc định nếu không truyền trả tất cả; `inbound` = `tour` + `experience`)
  - `region` (optional): danh sách cách nhau bởi dấu phẩy (`north,central,south`)
  - `dest` (optional): danh sách nhãn điểm đến cách nhau bởi dấu phẩy (`Ha Noi Tour,Sapa Tour`)
  - `len` (optional): danh sách khoảng ngày cách nhau bởi dấu phẩy (`w1,w2,w3`)
  - `lang` (optional, default `en`): `en`
  - `page` (optional, default `1`): số trang (>= 1)
  - `limit` (optional, default `24`, max `300`): số phần tử mỗi trang (`all=true` hoặc `limit=300` khi cần facet tree)
- **Auth**: Public.
- **Response `200`**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "...",
        "wpId": 12654,
        "title": "...",
        "kind": "experience",
        "lang": "en",
        "types": ["Ha Noi Tour"],
        "region": ["north"],
        "days": 1,
        "nights": 0,
        "priceFrom": 335000,
        "currency": "VND",
        "img": "/vl/tours/...",
        "summary": "...",
        "modified": "2026-08-29",
        "source": "...",
        "code": "MB11"
      }
    ],
    "meta": {
      "total": 180,
      "page": 1,
      "limit": 24,
      "pages": 8,
      "facets": {
        "regions": { "north": 90, "central": 45, "south": 45 },
        "durations": { "w1": 150, "w2": 20, "w3": 10 },
        "destTree": { "north": [...], "central": [...], "south": [...] },
        "destCounts": { "Ha Noi Tour": 40 }
      }
    }
  }
  ```

### `GET /api/tours/:id`
- **Mục đích**: Lấy chi tiết đầy đủ của 1 tour (`html`, `prices`, `inclusions`, `exclusions`, `children`, `cancellation`, `outline`) kèm danh sách tour liên quan cùng vùng.
- **Auth**: Public.
- **Errors**: `404` nếu không tồn tại.

---

## 3. Private Car, Visa Fast-Track, Experiences, Reviews, Partners, Policies

### `GET /api/cars/overview`
- **Mục đích**: Lấy danh sách `vehicles` (6 loại xe), `cities` (7 thành phố `CAR_CITIES`), và tùy chọn các tuyến xe (`kind='car'`).
- **Query params**: `city` (optional slug thành phố để lọc tuyến xe).
- **Auth**: Public.

### `GET /api/fast-track`
- **Mục đích**: Lấy danh sách 5 sân bay (`airports`) và 15 gói dịch vụ (`packages`) kèm ma trận giá USD theo sân bay (`prices`).
- **Query params**: `group` (optional: `arrival | departure | extra`).
- **Auth**: Public.

### `GET /api/experiences`
- **Mục đích**: Lấy danh sách Culture & Cruises cho trang chủ.
- **Auth**: Public.

### `GET /api/reviews`
- **Mục đích**: Lấy danh sách đánh giá đã xuất bản (`reviews`) và điểm tổng hợp (`ratings`).
- **Auth**: Public.

### `GET /api/partner-projects`
- **Mục đích**: Lấy danh sách dự án hợp tác cho trang `/partners`.
- **Auth**: Public.

### `GET /api/policies/:slug`
- **Mục đích**: Lấy nội dung trang chính sách (`terms | privacy | payment | cancellation`).
- **Auth**: Public.
- **Errors**: `404` nếu `slug` không thuộc 4 giá trị hợp lệ.

---

## 4. Travel Guide / Posts

### `GET /api/posts`
- **Mục đích**: Lấy danh sách bài viết Travel Guide & News có lọc và phân trang.
- **Query params**:
  - `q` (optional): từ khóa tìm trong `title`, `excerpt`
  - `topic` (optional): `dest | north | central | south | seasons | food | tips`
  - `type` (optional): `news` (lọc bài không thuộc category `Blog` cho mục News trang chủ)
  - `lang` (optional, default `en`)
  - `page` (optional, default `1`)
  - `limit` (optional, default `12`, max `300`)
- **Auth**: Public.
- **Response `200`**: Trả mảng `data` và `meta` (`total`, `page`, `limit`, `pages`, `topicCounts`).

### `GET /api/posts/:slug`
- **Mục đích**: Lấy chi tiết bài viết (`html`, metadata) kèm bài viết liên quan và tour liên quan.
- **Auth**: Public.
- **Errors**: `404` nếu không tìm thấy.

---

## 5. Form Submissions (Tạo đơn / Yêu cầu báo giá)

Tất cả các API POST dưới đây đều có **Validation chặt chẽ** (Zod), **Rate Limiting** chống spam (mặc định tối đa 20 requests / 15 phút / IP), lưu transaction vào DB (`inquiries` + bảng chi tiết 1-1 tương ứng), gửi thông báo Telegram (nếu đã cấu hình env), và trả về `201 Created`:
```json
{
  "success": true,
  "data": {
    "referenceCode": "VL-20261201-A1B2",
    "type": "booking",
    "status": "new",
    "createdAt": "2026-12-01T03:30:00.000Z"
  }
}
```

### `POST /api/inquiries/trip-plan`
- **Nguồn frontend**: `PlanFormL3` (Trang chủ & `/contact`).
- **Request Body**:
  - `name` (string, required, 2–120 ký tự)
  - `email` (string, required, định dạng email hợp lệ)
  - `phone` (string, optional, max 40)
  - `month` (string, optional, định dạng `YYYY-MM` hoặc text ngắn)
  - `pax` (integer, optional, 1–500, default 2)
  - `length` (string, optional: `w1 | w2 | w3`)
  - `destinations` (string, optional, max 200)
  - `message` (string, optional, max 3000)
  - `agency` (boolean, optional, default false)
  - `lang` (string, optional: `en | zh`, default `en`)

### `POST /api/inquiries/booking`
- **Nguồn frontend**: `TourDetail` & `RealTour` (`#book`).
- **Request Body**:
  - `name` (string, required, 2–120 ký tự)
  - `email` (string, required, email hợp lệ)
  - `date` (string, optional, ngày khởi hành `YYYY-MM-DD`)
  - `pax` (integer, optional, 1–500, default 2)
  - `tour` (string, required, id hoặc code của tour/package)
  - `lang` (string, optional: `en | zh`)

### `POST /api/inquiries/car-quote`
- **Nguồn frontend**: `PrivateCar` (`#car-form`) và `CarCity` (`/private-car/:city`).
- **Request Body**:
  - `name` (string, optional nếu có `contact`, max 120)
  - `email` (string, optional nếu có `contact`, email hợp lệ)
  - `contact` (string, optional nếu có `name` + `email` — dùng cho form `CarCity`, nhận email hoặc WhatsApp/SĐT >= 5 ký tự)
  - `city` (string, optional)
  - `service` (string, optional: `Airport transfer | Day trip | Multi-day` hoặc bản dịch ZH)
  - `pickup` (string, optional, max 200)
  - `dropoff` (string, optional, max 200)
  - `date` (string, optional)
  - `pax` (integer, optional, 1–200, default 2)
  - `vehicle` (string, optional, tên hoặc key xe)
  - `driverLang` / `lang` (string, optional: `English | 中文 | Vietnamese` hoặc `en | zh`)
- **Validation đặc thù**: Bắt buộc có (`name` và `email`) HOẶC (`contact`). Nếu thiếu trả `400`.

### `POST /api/inquiries/fast-track`
- **Nguồn frontend**: `VisaPage` (`#visa-form`).
- **Request Body**:
  - `name` (string, required, 2–120 ký tự)
  - `email` (string, required, email hợp lệ)
  - `nationality` (string, required, 2–80 ký tự)
  - `pax` (integer, optional, 1–100, default 1)
  - `date` (string, optional)
  - `airport` (string, required — nhận mã `SGN`, `HAN`, `DAD`, `CXR`, `PQC` hoặc chuỗi `"SGN – Tan Son Nhat"`)
  - `flight` (string, optional, max 30)
  - `package` (integer, required, `1..15`)
- **Validation nghiệp vụ**: Kiểm tra bảng giá `fast_track_prices` cho cặp `(package, airport)`. Nếu gói không hỗ trợ tại sân bay đã chọn, trả `400` với thông báo rõ ràng.

### `POST /api/inquiries/partner`
- **Nguồn frontend**: `Partners` (`#partner-form`).
- **Request Body**:
  - `company` (string, required, 2–160 ký tự)
  - `country` (string, optional, max 100)
  - `name` (string, required, 2–120 ký tự)
  - `email` (string, required, email hợp lệ)
  - `phone` (string, optional, max 40)
  - `volume` (string, optional: `1–5 | 6–20 | 21–50 | 50+`)
  - `message` (string, optional, max 3000)

---

## 6. Endpoint Quản trị nội bộ & Webhook (Bảo vệ bằng Secret Key)

### `GET /api/admin/inquiries`
- **Mục đích**: Tra cứu danh sách yêu cầu/đơn đặt đã lưu (chỉ dành cho nhân viên/hệ thống nội bộ).
- **Auth**: Bắt buộc header `X-Admin-Key: <ADMIN_API_KEY>` (trả `401` nếu thiếu/sai; `503` nếu chưa cấu hình `ADMIN_API_KEY`).
- **Query params**: `type`, `status`, `page`, `limit`.

### `GET /api/admin/inquiries/:referenceCode`
- **Mục đích**: Xem chi tiết 1 đơn theo mã tham chiếu kèm dữ liệu bảng con 1-1.
- **Auth**: Bắt buộc `X-Admin-Key`.

### `PATCH /api/admin/inquiries/:referenceCode/status`
- **Mục đích**: Cập nhật trạng thái xử lý đơn (`new | contacted | quoted | confirmed | cancelled`).
- **Auth**: Bắt buộc `X-Admin-Key`.

### `POST /api/webhooks/tripadvisor`
- **Mục đích**: Tiếp nhận đánh giá mới từ dịch vụ trung gian TripAdvisor (theo `docs.md` mục 8), lưu vào bảng `reviews` (chống trùng theo `externalId`), và gửi thông báo tới Telegram của Vietlook nếu cấu hình `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID`.
- **Auth**: Bắt buộc header `X-Webhook-Secret: <TRIPADVISOR_WEBHOOK_SECRET>`.
