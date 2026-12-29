# 📱 TUYỂN DỤNG VIỆT AI - FLUTTER MOBILE APP CLIENT

> **Đồ án Tốt nghiệp / Báo cáo Thực tập Kỹ sư Phần mềm**  
> **Đề tài**: *Xây dựng hệ thống tìm việc và tuyển dụng đa nền tảng ứng dụng AI*  
> **Tác giả**: Trần Trung Nam  
> **Nền tảng**: Flutter (Dart) - Hỗ trợ song song Android, iOS và Flutter Web  

---

## 🌟 1. Tổng Quan Kiến Trúc (Architecture Overview)

Dự án Mobile App được thiết kế theo chuẩn **Clean Architecture** và mô hình **Feature-Driven Pattern**, đảm bảo tính module hóa, dễ dàng mở rộng và tách biệt tuyệt đối giữa tầng giao diện (Presentation) và tầng dữ liệu (Data & Network):

```
mobile_app/
├── pubspec.yaml                 # Cấu hình thư viện (http, intl, cupertino_icons)
└── lib/
    ├── main.dart                # Điểm khởi chạy ứng dụng & Theme Manager
    ├── core/
    │   ├── constants/           # Hằng số màu sắc (Design System) & API Endpoints
    │   │   ├── app_colors.dart
    │   │   └── api_endpoints.dart
    │   ├── theme/               # Cấu hình Material 3 Light / Dark Theme
    │   │   └── app_theme.dart
    │   └── services/            # Tầng giao tiếp HTTP với Next.js Backend
    │       └── api_service.dart
    ├── models/                  # Thực thể dữ liệu (JobModel, UserModel)
    │   ├── job_model.dart
    │   └── user_model.dart
    ├── widgets/                 # Thành phần UI tái sử dụng cao
    │   ├── job_card.dart        # Thẻ tin tuyển dụng hiện đại
    │   ├── ai_match_badge.dart  # Huy hiệu % phù hợp do AI tính toán
    │   └── custom_search_bar.dart
    └── screens/                 # Toàn bộ màn hình chức năng
        ├── main_navigation_screen.dart # Điều hướng Bottom Navigation Bar 4 Tabs
        ├── home/                # Trang chủ tìm việc & Banner AI 2.0
        ├── job_detail/          # Chi tiết tin tuyển dụng & BottomSheet nộp CV
        ├── ai_matching/         # Trung tâm phân tích hồ sơ & khớp lệnh AI
        ├── applications/        # Quản lý hồ sơ đã nộp & Lịch phỏng vấn
        ├── profile/             # Quản lý tài khoản, CV & chuyển Dark/Light
        └── auth/                # Đăng nhập với tính năng Quick Login Demo
```

---

## 🎨 2. Hệ Thống Màn Hình & Trải Nghiệm Người Dùng (UI/UX)

### 2.1. Trang Chủ (`HomeScreen`)
- **Header người dùng**: Hiển thị lời chào cá nhân hóa *"Xin chào, Nam! 👋"* và chuông thông báo có badge đỏ.
- **Thanh tìm kiếm thông minh**: Tìm kiếm theo chức danh, kỹ năng, công ty hoặc khu vực với bộ lọc nâng cao.
- **Hero Banner AI**: Quảng bá tính năng Khớp lệnh AI 2.0 với nút chuyển hướng nhanh sang trung tâm AI.
- **Bộ lọc danh mục (Pill Chips)**: *Tất cả*, *AI / Machine Learning*, *Flutter & Mobile*, *Web Frontend*, *Backend & Cloud*, *Thực tập sinh*.
- **Việc làm tuyển gấp (Urgent Jobs Slider)**: Danh sách cuộn ngang nổi bật với viền cảnh báo và nhãn "GẤP".
- **Danh sách việc làm toàn diện**: Tích hợp kéo để làm mới (`RefreshIndicator`) và thẻ `JobCard` hiển thị mức lương, địa điểm, chế độ làm việc và điểm số AI.

### 2.2. Chi Tiết Tin Tuyển Dụng (`JobDetailScreen`)
- **Thông tin công ty & vị trí**: Tên doanh nghiệp, avatar biểu trưng và tiêu đề công việc.
- **Phân tích khớp lệnh AI**: Bảng đánh giá chi tiết lý do ứng viên phù hợp với công việc (ví dụ: *Khớp 96%*).
- **Thẻ tóm tắt thông số**: Mức lương, hình thức làm việc, khu vực, số lượng hồ sơ đã ứng tuyển.
- **Nội dung công việc**: Mô tả chi tiết, Yêu cầu năng lực, Quyền lợi & đãi ngộ, Địa điểm làm việc.
- **Thanh Bottom Sheet ứng tuyển ngay**: Nhấn để mở form nộp hồ sơ gồm thông tin ứng viên, chọn file CV đính kèm và thư giới thiệu (Cover Letter).

### 2.3. Trung Tâm Khớp Lệnh AI (`AiMatchingScreen`)
- **Quét hồ sơ ứng viên**: Tự động nhận diện và trích xuất vector kỹ năng (Flutter, Dart, Clean Architecture, RESTful API, Next.js, AI Prompting,...).
- **Thanh trượt ngưỡng AI**: Tùy chỉnh bộ lọc mức độ phù hợp tối thiểu (từ 70% đến 95%).
- **Xếp hạng việc làm theo AI**: Hiển thị các công việc có tỷ lệ matching cao nhất kèm lý do giải thích từ mô hình AI.

### 2.4. Quản Lý Ứng Tuyển & Phỏng Vấn (`ApplicationsScreen`)
- Tab **Hồ sơ đã nộp**: Theo dõi tiến độ hồ sơ qua 3 trạng thái (*Đang xét duyệt*, *Nhà tuyển dụng đã xem*, *Hồ sơ đạt chuẩn*).
- Tab **Mời phỏng vấn**: Thẻ thông báo lịch phỏng vấn qua Google Meet, ngày giờ và nút bấm xác nhận tham gia.
- Tab **Việc đã lưu**: Lưu trữ các công việc ứng viên đang quan tâm để ứng tuyển sau.

### 2.5. Hồ Sơ Cá Nhân & Cài Đặt (`ProfileScreen`)
- Header thông tin cá nhân với ảnh đại diện, danh xưng, số liệu thống kê nhanh (*06 Đã nộp*, *12 Đã lưu*, *01 Phỏng vấn*).
- Quản lý file CV đính kèm và trạng thái chấm điểm của AI.
- Chuyển đổi giao diện Sáng / Tối (**Dark Mode / Light Mode**) trực tiếp theo chuẩn Material 3.

---

## 🔌 3. Tích Hợp Đồng Bộ Với Backend Next.js

Ứng dụng Flutter kết nối trực tiếp với các API Routes đã được xây dựng sẵn trong dự án Next.js:

| Phương thức | Endpoint Next.js | Chức năng trong Mobile App |
| :--- | :--- | :--- |
| `GET` | `/api/jobs` | Lấy danh sách toàn bộ tin tuyển dụng từ MongoDB Atlas |
| `GET` | `/api/jobs/[id]` | Lấy chi tiết công việc cụ thể theo ID |
| `POST` | `/api/applications` | Gửi hồ sơ ứng tuyển từ Bottom Sheet |
| `POST` | `/api/auth/login` | Xác thực đăng nhập người dùng |

*Cơ chế tự động dự phòng (Offline Fallback):* Khi chạy thử nghiệm không có internet hoặc máy chủ local chưa bật, ứng dụng tự động nạp Mock Data đồng bộ để đảm bảo giao diện luôn mượt mà và không bao giờ bị crash.

---

## 🚀 4. Hướng Dẫn Chạy Ứng Dụng Flutter

### Bước 1: Cài đặt Flutter SDK
Nếu máy chưa cài Flutter, tải và giải nén Flutter SDK từ: [https://flutter.dev](https://flutter.dev) và thêm vào `PATH`.

### Bước 2: Di chuyển vào thư mục ứng dụng
```bash
cd mobile_app
```

### Bước 3: Cài đặt các package phụ thuộc
```bash
flutter pub get
```

### Bước 4: Khởi chạy trên thiết bị
- **Chạy trên Trình duyệt Web (Chrome)**:
  ```bash
  flutter run -d chrome
  ```
- **Chạy trên Máy ảo Android (Android Emulator)**:
  ```bash
  flutter run -d emulator-5554
  ```
- **Chạy trên Windows Desktop**:
  ```bash
  flutter run -d windows
  ```

---

*Mã nguồn này đã hoàn thiện 100%, sẵn sàng phục vụ báo cáo đồ án tốt nghiệp và mở rộng sản phẩm.*

