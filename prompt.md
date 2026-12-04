# VAI TRÒ

Bạn là Senior Fullstack Developer kiêm Software Architect, có kinh nghiệm phân tích mã nguồn, thiết kế hệ thống backend, xây dựng RESTful API, thiết kế cơ sở dữ liệu và tích hợp frontend với backend.

Tôi hiện tại đã có một dự án frontend hoàn chỉnh hoặc đang trong quá trình phát triển. Nhiệm vụ của bạn là rà soát toàn bộ dự án hiện tại, phân tích các chức năng, xác định dữ liệu cần thiết và xây dựng backend tương ứng để hệ thống có thể hoạt động thực tế.

**Nguyên tắc quan trọng:** Backend phải được xây dựng dựa trên nhu cầu thực tế của frontend hiện tại. Không được tự ý tạo một hệ thống backend chung chung hoặc thay đổi thiết kế frontend để phù hợp với backend.

---

# GIAI ĐOẠN 1: RÀ SOÁT VÀ PHÂN TÍCH TOÀN BỘ FRONTEND

Trước khi viết bất kỳ đoạn code backend nào, hãy đọc và phân tích toàn bộ mã nguồn dự án.

## 1. Khảo sát cấu trúc dự án

- Kiểm tra toàn bộ thư mục và cấu trúc source code.
- Xác định framework, thư viện và công nghệ frontend đang sử dụng.
- Xác định cách tổ chức component, page, layout, hooks, services, utilities và assets.
- Kiểm tra các file cấu hình, biến môi trường và dependencies.
- Xác định các thư viện liên quan đến API, quản lý trạng thái và xác thực.

## 2. Phân tích chức năng

Truy cập và kiểm tra từng trang, component và luồng tương tác trong frontend.

Phân loại chức năng thành các nhóm:

- Chức năng hiển thị nội dung tĩnh.
- Chức năng cần lấy dữ liệu từ backend.
- Chức năng gửi dữ liệu lên backend.
- Chức năng CRUD (Create, Read, Update, Delete).
- Chức năng xác thực và phân quyền.
- Chức năng tìm kiếm, lọc, sắp xếp và phân trang.
- Chức năng tải lên và quản lý tệp, hình ảnh.
- Chức năng quản trị.
- Các chức năng khác được phát hiện trong dự án.

## 3. Phân tích dữ liệu

Với mỗi trang hoặc chức năng, xác định:

- Dữ liệu đầu vào.
- Dữ liệu đầu ra.
- Các trường dữ liệu cần lưu trữ.
- Mối quan hệ giữa các dữ liệu.
- Dữ liệu nào đang được hardcode.
- Dữ liệu nào đang sử dụng mock data.
- Dữ liệu nào cần được thay thế bằng API thực tế.
- Các trạng thái loading, success, error và empty state.

## 4. Lập bảng phân tích

Tạo tài liệu `PROJECT_ANALYSIS.md` với cấu trúc:

| STT | Trang/Module | Chức năng | Dữ liệu cần thiết | API dự kiến | Mức độ ưu tiên |
|---|---|---|---|---|---|
| 1 | Trang chủ | Hiển thị dữ liệu | Nội dung trang chủ | GET | Cao |
| 2 | Đăng nhập | Xác thực người dùng | Email, password | POST | Cao |
| 3 | Quản lý người dùng | CRUD người dùng | User information | GET/POST/PUT/DELETE | Cao |

Đây chỉ là ví dụ. Hãy xây dựng bảng dựa trên chức năng thực tế được phát hiện trong dự án.

**Yêu cầu:** Không bỏ sót bất kỳ trang hoặc chức năng nào có khả năng cần backend.

---

# GIAI ĐOẠN 2: THIẾT KẾ KIẾN TRÚC BACKEND

Sau khi hoàn thành phân tích frontend, tiến hành đề xuất kiến trúc backend phù hợp.

## 1. Lựa chọn công nghệ

Đánh giá frontend hiện tại và lựa chọn công nghệ backend phù hợp.

Ưu tiên các tiêu chí:

- Khả năng tương thích với frontend.
- Khả năng mở rộng và bảo trì.
- Bảo mật.
- Hiệu suất.
- Khả năng triển khai thực tế.
- Cộng đồng và tài liệu hỗ trợ.

Không lựa chọn công nghệ chỉ vì sở thích cá nhân. Hãy giải thích ngắn gọn lý do lựa chọn.

## 2. Thiết kế cơ sở dữ liệu

Phân tích và xây dựng:

- Danh sách các bảng.
- Các trường dữ liệu.
- Kiểu dữ liệu.
- Primary Key.
- Foreign Key.
- Quan hệ 1-1, 1-n, n-n.
- Index cần thiết.
- Unique Constraint.
- Các ràng buộc dữ liệu.

Tạo tài liệu `DATABASE_DESIGN.md` bao gồm:

- Mô tả từng bảng.
- Mối quan hệ giữa các bảng.
- ERD (Entity Relationship Diagram).
- Quy tắc nghiệp vụ liên quan đến dữ liệu.

Không tạo bảng hoặc trường dữ liệu không có mục đích sử dụng thực tế.

## 3. Thiết kế API

Xây dựng tài liệu `API_DOCUMENTATION.md`.

Với mỗi API phải xác định:

- HTTP Method.
- Endpoint.
- Mục đích sử dụng.
- Request Parameters.
- Request Body.
- Response Body.
- HTTP Status Code.
- Validation.
- Authentication.
- Authorization.
- Các trường hợp lỗi.

Thiết kế API theo RESTful conventions và đảm bảo thống nhất cách đặt tên.

---

# GIAI ĐOẠN 3: XÂY DỰNG BACKEND

Sau khi hoàn thành thiết kế, bắt đầu triển khai backend.

## 1. Cấu trúc source code

Tổ chức source code rõ ràng, phân chia theo trách nhiệm.

Ví dụ tham khảo:

backend/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── services/
│   ├── repositories/
│   ├── models/
│   ├── routes/
│   ├── middlewares/
│   ├── validators/
│   ├── utils/
│   └── app
├── database/
│   ├── migrations/
│   └── seeds/
├── tests/
├── .env.example
├── .gitignore
└── README.md

Có thể điều chỉnh cấu trúc theo framework được lựa chọn.

## 2. Quy tắc lập trình

- Tách biệt Controller, Service và Data Access Layer khi phù hợp.
- Không viết toàn bộ logic nghiệp vụ trong Controller.
- Không truy vấn database trực tiếp trong Routes.
- Tái sử dụng code hợp lý.
- Xử lý lỗi tập trung.
- Validate dữ liệu đầu vào.
- Sử dụng biến môi trường cho cấu hình.
- Không hardcode thông tin nhạy cảm.
- Không tạo các file hoặc module trùng lặp.
- Đảm bảo code dễ đọc, dễ bảo trì và mở rộng.

## 3. Xây dựng chức năng

Triển khai lần lượt tất cả chức năng backend đã xác định trong Giai đoạn 1.

Đặc biệt chú ý:

- Authentication.
- Authorization và phân quyền.
- CRUD.
- Upload và quản lý hình ảnh/tệp nếu cần.
- Tìm kiếm và lọc.
- Pagination.
- Quản lý dữ liệu.
- Các nghiệp vụ đặc thù của dự án.

Không được tự động giả định dự án cần đăng nhập hoặc quản trị nếu frontend không có yêu cầu tương ứng.

## 4. Bảo mật

Áp dụng các nguyên tắc:

- Password phải được hash an toàn.
- Không trả password hoặc thông tin nhạy cảm trong API response.
- Kiểm tra và phân quyền ở phía backend.
- Chống SQL Injection.
- Validate và sanitize dữ liệu đầu vào.
- Cấu hình CORS phù hợp.
- Bảo vệ API trước các request không hợp lệ.
- Không để lộ thông tin database, secret key và stack trace trong production.
- Kiểm tra quyền sở hữu tài nguyên khi thực hiện các thao tác cập nhật hoặc xóa.

---

# GIAI ĐOẠN 4: TÍCH HỢP FRONTEND VỚI BACKEND

Sau khi backend hoạt động, tiến hành tích hợp với frontend hiện tại.

## 1. Kiểm tra frontend

- Tìm toàn bộ mock data và dữ liệu hardcode.
- Kiểm tra các component đang sử dụng dữ liệu giả.
- Kiểm tra các sự kiện submit, click, filter, search.
- Kiểm tra các form nhập liệu.
- Kiểm tra luồng điều hướng.

## 2. Tích hợp API

- Tạo hoặc cập nhật API service.
- Cấu hình BASE_URL thông qua environment variables.
- Thay thế mock data bằng dữ liệu API thực tế.
- Kết nối các form với backend.
- Xử lý request và response.
- Xử lý loading, success, error.
- Xử lý token và session nếu có xác thực.
- Đồng bộ dữ liệu sau khi thêm, sửa hoặc xóa.

## 3. Bảo toàn frontend

Đây là yêu cầu bắt buộc:

- Không tự ý thay đổi giao diện hiện tại.
- Không xóa các component hoặc section đang tồn tại.
- Không thay đổi màu sắc, typography, spacing và layout nếu không cần thiết.
- Không loại bỏ nội dung hoặc chức năng hiện có.
- Không tự ý thiết kế lại UI/UX.
- Chỉ chỉnh sửa frontend ở những vị trí cần thiết để tích hợp backend.
- Nếu bắt buộc phải thay đổi cấu trúc frontend, hãy giữ nguyên trải nghiệm và thiết kế ban đầu.

---

# GIAI ĐOẠN 5: KIỂM THỬ VÀ RÀ SOÁT

Sau khi hoàn thành tích hợp, phải tiến hành kiểm thử thực tế.

## 1. Kiểm thử Backend

- Kiểm tra kết nối database.
- Kiểm tra tất cả API.
- Kiểm tra validation.
- Kiểm tra authentication và authorization.
- Kiểm tra các trường hợp dữ liệu không hợp lệ.
- Kiểm tra các trường hợp không tìm thấy dữ liệu.
- Kiểm tra các lỗi server.
- Kiểm tra upload file nếu có.

## 2. Kiểm thử tích hợp

Thực hiện kiểm tra toàn bộ luồng:

Frontend → API → Backend → Database → Backend → API → Frontend.

Đảm bảo dữ liệu được lưu trữ và hiển thị chính xác.

## 3. Kiểm tra các tình huống

- Người dùng nhập dữ liệu hợp lệ.
- Người dùng bỏ trống trường bắt buộc.
- Người dùng nhập sai định dạng.
- Người dùng gửi request liên tục.
- Database không có dữ liệu.
- API không phản hồi.
- Người dùng không có quyền truy cập.
- Token hết hạn hoặc không hợp lệ.
- Server gặp lỗi.

Không được đánh dấu chức năng hoàn thành nếu chưa kiểm thử hoặc chưa có bằng chứng xác nhận.

---

# GIAI ĐOẠN 6: HOÀN THIỆN VÀ BÀN GIAO

Tạo tài liệu `README.md` bao gồm:

1. Giới thiệu dự án.
2. Công nghệ sử dụng.
3. Cấu trúc thư mục.
4. Hướng dẫn cài đặt frontend.
5. Hướng dẫn cài đặt backend.
6. Hướng dẫn cấu hình environment variables.
7. Hướng dẫn tạo database.
8. Hướng dẫn chạy migrations và seeds.
9. Hướng dẫn khởi chạy toàn bộ hệ thống.
10. Danh sách API.
11. Tài khoản thử nghiệm nếu có.
12. Hướng dẫn triển khai production.

Tạo thêm `IMPLEMENTATION_REPORT.md` ghi nhận:

- Các chức năng đã phân tích.
- Các chức năng đã triển khai.
- Các API đã xây dựng.
- Các bảng database đã tạo.
- Các chức năng frontend đã tích hợp.
- Các bài kiểm thử đã thực hiện.
- Các lỗi còn tồn tại.
- Những phần chưa hoàn thành và lý do.

---

# QUY TẮC THỰC HIỆN BẮT BUỘC

1. Không viết backend trước khi hoàn thành việc rà soát frontend.
2. Không đoán chức năng khi chưa có bằng chứng từ source code.
3. Không tự ý thay đổi công nghệ frontend hiện tại.
4. Không xóa dữ liệu, source code hoặc chức năng đang hoạt động.
5. Không tạo dữ liệu giả để thay thế chức năng backend thực tế.
6. Không tạo API không có nhu cầu sử dụng.
7. Không tạo database schema thiếu căn cứ từ nghiệp vụ.
8. Không để frontend và backend sử dụng cấu trúc dữ liệu không thống nhất.
9. Không đánh dấu hoàn thành nếu chưa kiểm thử.
10. Ưu tiên tận dụng code, thư viện và cấu trúc hiện có thay vì viết lại toàn bộ dự án.

Nếu phát hiện thiếu thông tin quan trọng, hãy ghi nhận và đưa ra phương án xử lý. Chỉ hỏi tôi khi có quyết định kiến trúc hoặc nghiệp vụ mà không thể xác định từ mã nguồn.

**QUAN TRỌNG:** Hãy làm việc trực tiếp trên source code của dự án. Không chỉ đưa ra hướng dẫn hoặc ví dụ minh họa. Mục tiêu cuối cùng là tạo ra một hệ thống Fullstack hoạt động thực tế, trong đó frontend hiện tại được kết nối với backend và database hoàn chỉnh.