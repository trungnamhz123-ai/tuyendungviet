# Tài Liệu Tổng Quan Chức Năng & Luồng Hoạt Động — Tuyển Dụng Việt

> **Hệ thống Tìm Việc & Tuyển Dụng Đa Nền Tảng Ứng Dụng AI**  
> Kiến trúc gồm: **Web Application (Next.js 14 App Router + Tailwind CSS)**, **PWA (Progressive Web App)**, **Mobile App (`mobile_app/` - Flutter)** và **Cơ sở dữ liệu MongoDB Atlas**.

---

## 1. Kiến Trúc Tổng Quan & Nền Tảng

| Thành phần | Công nghệ / Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| **Web Portal (Ứng viên / NTD / Admin)** | `src/app/` (Next.js 14 App Router) | Giao diện người dùng đa vai trò, SSR/CSR, Dark & Light Mode (`ThemeToggle`) |
| **RESTful API Backend** | `src/app/api/**` | Xác thực, quản lý việc làm, ứng tuyển, AI Matching, Chatbox, Thanh toán & Quản trị |
| **Database & Fallback Store** | `src/lib/db/` (Mongoose + MongoDB) | Lưu trữ người dùng, công việc, ứng tuyển, hồ sơ, giao dịch VIP & cấu hình |
| **Mobile App** | `mobile_app/` (Flutter / Dart) | Ứng dụng di động đồng bộ hệ thống tìm việc & tuyển dụng |
| **PWA** | `public/manifest.json`, `PWAInstallPrompt.tsx` | Hỗ trợ cài đặt ứng dụng web trực tiếp lên thiết bị di động / desktop |

---

## 2. Phân Hệ Xác Thực, Phân Quyền (RBAC) & Bảo Mật Phiên

### Chức năng chính
- **Đăng nhập tách cổng (`/login`)**:
  - **Cổng Người Dùng**: dành cho Ứng viên (`Candidate`) và Nhà tuyển dụng (`Recruiter`). Chặn tài khoản `Admin` đăng nhập nhầm cổng.
  - **Cổng Quản Trị (Admin)**: chỉ cho phép tài khoản `Admin` (`evaluatePortalAccess` trong `src/lib/auth/rbac.ts`).
- **Đăng ký & Đăng nhập mạng xã hội**:
  - Đăng ký Ứng viên ngay tại `/login?tab=register` (`/api/auth/register`).
  - Đăng ký Nhà tuyển dụng riêng tại `/nha-tuyen-dung/dang-ky` (`/api/auth/register-recruiter`).
  - Đăng nhập nhanh bằng **Google** và **Facebook** (`/api/auth/oauth` và `/api/auth/oauth/[provider]`): tự động tạo tài khoản mới hoặc liên kết với tài khoản hiện có cùng Email; hỗ trợ cả OAuth 2.0 thực tế khi cấu hình `GOOGLE_CLIENT_ID` / `FACEBOOK_CLIENT_ID` lẫn chế độ liên kết nhanh khi chạy local.
  - Quên mật khẩu & xác thực OTP (`/api/auth/verify-otp`).
- **Tài khoản mẫu & Quy ước vai trò (`/api/auth/login`)**:
  - **Nhà tuyển dụng (`Recruiter`)**: `hr@techcorp.com` (mật khẩu mẫu: `123456`) — hoặc bất kỳ email nào chứa từ khóa `hr` / `recruiter` khi đăng nhập nhanh tại **Cổng Người Dùng**, hoặc đăng ký tài khoản doanh nghiệp mới tại `/nha-tuyen-dung/dang-ky`.
  - **Ứng viên (`Candidate`)**: `candidate@gmail.com` (mật khẩu mẫu: `123456`) — hoặc email cá nhân thông thường / đăng nhập qua Google, Facebook.
  - **Quản trị viên (`Admin`)**: email chứa từ khóa `admin` (ví dụ `admin@tuyendung.vn`, đăng nhập tại tab **Cổng Quản Trị (Admin)** trên `/login`).
- **Chế độ Ghi nhớ đăng nhập (Remember Me)**:
  - Khi **bật**: lưu session cookie (`maxAge: 7 ngày`) + `localStorage.auth_remember_me = '1'`.
  - Khi **tắt**: lưu dưới dạng *session cookie* (không đặt `maxAge`) kết hợp `sessionStorage.auth_tab_active`; khi đóng trình duyệt/tab và mở lại sẽ **tự động đăng xuất**.
- **Bộ đếm Retimer tự động đăng xuất (`SessionAutoLogoutMonitor.tsx`)**:
  - Tự động đọc cấu hình `sessionTimeoutMinutes` và `enableAutoLogout` từ `/api/admin/governance`.
  - Đếm ngược thời gian không thao tác (`mousedown`, `keydown`, `scroll`, `touchstart`).
  - Trong 60 giây cuối hiển thị cảnh báo góc dưới trái kèm nút **Gia hạn**; hết giờ tự động xóa toàn bộ cookie/storage, gọi `/api/auth/logout` và chuyển về `/login?notice=session_expired`.

### Luồng xác thực & bảo vệ tuyến đường (`src/middleware.ts`)
```mermaid
flowchart LR
    A["Người dùng truy cập /login"] --> B["POST /api/auth/login (Kiểm tra tài khoản & trạng thái khóa)"]
    B --> C["POST /api/auth/set-session (Ghi cookie theo vai trò + Remember Me)"]
    C --> D{"Phân quyền RBAC"}
    D -->|Candidate| E["/tim-viec"]
    D -->|Recruiter| F["/tuyen-dung"]
    D -->|Admin| G["/dashboard"]
    E & F & G --> H["SessionAutoLogoutMonitor (Đếm ngược rảnh / Đóng trình duyệt nếu tắt Ghi nhớ)"]
```

---

## 3. Phân Hệ Ứng Viên (Candidate Portal)

### Danh sách trang & chức năng
1. **Trang Chủ & Tìm Việc (`/`, `/tim-viec`)**:
   - Tìm kiếm theo từ khóa, vùng miền (Bắc/Trung/Nam/Remote), địa điểm, mức lương, hình thức làm việc, kinh nghiệm, lĩnh vực; sắp xếp mới nhất / lương cao / nhiều người ứng tuyển.
   - Đánh dấu yêu thích (lưu vào `jobStorage`), ứng tuyển nhanh, xem nhóm việc làm Tuyển gấp / Đi làm ngay.
2. **Chi Tiết Việc Làm (`/tim-viec/[id]`)**:
   - Xem mô tả, yêu cầu, quyền lợi, kỹ năng trích xuất tự động, thông tin công ty và việc làm tương tự.
   - Nút **Ứng tuyển ngay** (kiểm tra đăng nhập, cho phép chọn/tải CV mới và gửi `POST /api/applications`), nút **Yêu thích**, nút **Chia sẻ**.
   - **Đánh giá độ phù hợp AI Matching**: Bắt buộc **đã đăng nhập** và **đã tải CV lên** mới được chấm điểm thực tế qua `POST /api/ai/recommend-jobs`; nếu chưa đăng nhập hoặc chưa có CV sẽ hiển thị thông báo yêu cầu và nút tải CV ngay tại chỗ.
3. **Gợi Ý Việc Làm Bằng AI (`/goi-y-ai`)**:
   - Đọc nội dung CV thật (`cvStorage.getCv` / `cvStorage.syncFromDb`), gửi `POST /api/ai/recommend-jobs` để chấm điểm CV, trích xuất kỹ năng, gợi ý điểm mạnh/cần cải thiện và xếp hạng các công việc phù hợp theo ngưỡng Admin cấu hình.
4. **Tạo CV Online Chuẩn ATS (`/tao-cv`)**:
   - Trình soạn thảo CV trực quan nhiều mẫu, hỗ trợ **AI gợi ý viết lại** nội dung và xuất/in file PDF chuẩn ATS.
5. **Hồ Sơ Cá Nhân & Quản Lý (`/profile`)**:
   - Gồm 6 tab: **Quản lý CV** (`?tab=cv`), **Thông tin cá nhân** (`?tab=info`), **Đã ứng tuyển** (`?tab=applied`), **Việc đã lưu / Yêu thích** (`?tab=favorites`), **👑 Quản lý VIP** (`?tab=vip`), **Bảo mật & Mật khẩu** (`?tab=security`).
6. **Liên Hệ & Góp Ý (`/lien-he`)**:
   - Gửi phản hồi/hỗ trợ tới QTV qua `POST /api/contact`.
7. **Thanh điều hướng & Menu tài khoản dùng chung**:
   - `PublicNavLinks.tsx`: gồm `Trang Chủ`, `Việc Làm`, `Gợi Ý AI`, `Gói VIP` (tự chuyển thành `/goi-vip/kiem-tra` nếu đã mua gói còn hạn), `Yêu Thích` (chỉ hiện khi đã đăng nhập), `Liên Hệ`.
   - `UserAccountMenu.tsx`: đồng bộ menu tài khoản trên tất cả các trang công khai.

---

## 4. Phân Hệ Nhà Tuyển Dụng (Recruiter Hub)

### Danh sách trang & chức năng
1. **Bàn Làm Việc Nhà Tuyển Dụng (`/tuyen-dung`)**:
   - Thanh điều hướng riêng: `Tổng quan`, `Quản lý tin đăng`, `Đăng tin mới`, `Hồ sơ ứng viên`, `Thông tin Doanh nghiệp`, và `👑 Gói VIP` / `👑 Quản lý Gói VIP`.
   - Quản lý các tin tuyển dụng đã đăng, tạo tin mới, duyệt hồ sơ ứng viên nộp vào và cập nhật hồ sơ doanh nghiệp / xác thực eKYC - Mã số thuế.
2. **Các tuyến mở rộng cho NTD (`(recruiter)`)**:
   - `/jobs`, `/jobs/create`, `/applications`: quản lý tin tuyển dụng và danh sách ứng tuyển chi tiết kèm `RecruiterHeader.tsx`.
3. **Menu tài khoản Nhà tuyển dụng đồng bộ**:
   - Đồng nhất trên `/tuyen-dung`, `/goi-vip/doanh-nghiep`, `/goi-vip/kiem-tra`, `RecruiterHeader`, `UserAccountMenu`: gồm `🏢 Bàn làm việc NTD`, `📝 Đăng tin tuyển dụng mới`, `📋 Quản lý tin tuyển dụng`, `📑 Hồ sơ ứng tuyển đã nhận`, `🛡️ Hồ sơ Doanh nghiệp & eKYC`, `💼 Việc làm`, `👑 Kiểm tra gói VIP`, `🚪 Đăng xuất`.

---

## 5. Phân Hệ Gói VIP & Thanh Toán Đa Cổng

### Tách biệt vai trò nghiêm ngặt
- **Gói VIP Doanh Nghiệp (`/goi-vip/doanh-nghiep`)**: Chỉ hiển thị 4 gói Doanh nghiệp (`STD_TRIAL_7D`, `STD_MONTHLY_30D`, `VIP_TRIAL_7D`, `VIP_MONTHLY_30D`), dùng thanh điều hướng `Recruiter Hub` và tùy chọn khấu trừ 100% phí gói dùng thử 7 ngày. **Chặn tài khoản Ứng viên** truy cập.
- **Gói VIP Ứng Viên (`/goi-vip/ung-vien`)**: Chỉ hiển thị các gói hội viên Ứng viên + tùy chọn chu kỳ tháng/năm (`-25%`), dùng thanh điều hướng `Cổng Ứng Viên`. **Chặn tài khoản Nhà tuyển dụng** truy cập.
- `/goi-vip`: Tự động điều hướng hiển thị đúng gói theo vai trò đang đăng nhập.

### Cổng Thanh Toán An Toàn (`/thanh-toan`)
- **Bắt buộc đăng nhập**: Chặn truy cập thanh toán nếu chưa đăng nhập (tự chuyển hướng `/login`).
- **Đồng bộ cấu hình từ Admin (`/api/admin/governance`)**:
  - Tự động **ẩn/hiện từng phương thức thanh toán** theo cấu hình Admin: **Chuyển khoản QR (VietQR)**, **Ví điện tử** (**MoMo**, **ZaloPay**, **VNPAY Sandbox**), **Thẻ Quốc tế (Visa/Mastercard/JCB)**.
  - Tự động hiển thị thông tin ngân hàng VietQR (Mã NH, Tên NH, STK, Chủ TK) và thông báo bảo trì từ Admin.
  - Tự động **ẩn/hiện ô nhập Mã giảm giá / Voucher** và đối chiếu mã hợp lệ theo danh sách Admin quản lý.
  - Tự động **ẩn/hiện tùy chọn xuất hóa đơn VAT điện tử** theo cấu hình Admin.
- **Kiểm tra dữ liệu nhập trực tiếp**: Khi thiếu thông tin thẻ hoặc thông tin VAT, viền ô nhập tự chuyển đỏ và hiện thông báo lỗi nhỏ ngay bên dưới từng ô.
- **Cổng thanh toán Sandbox Demo**:
  - `/api/vnpay/create-payment` → `/thanh-toan/vnpay-demo` → `/api/vnpay/return` (chữ ký HMAC-SHA512).
  - `/api/payments/momo/create` & `/api/payments/zalopay/create` → `/thanh-toan/cong-demo` → `/api/payments/*/return` (chữ ký HMAC-SHA256).

### Quản Lý Gói VIP Đã Mua & Hủy Gói (`/goi-vip/kiem-tra` & `/profile?tab=vip`)
- Hiển thị trạng thái gói VIP hiện tại, **danh sách tất cả các gói đã mua còn hạn** (`activePackages` từ `GET /api/vip-transactions?email=...`) kèm số ngày còn lại và ngày hết hạn.
- Chức năng **✕ Hủy gói** (`PATCH /api/vip-transactions` với `action: 'cancel'`): chuyển trạng thái giao dịch sang `CANCELLED` và cập nhật lại giao diện ngay lập tức.
- Bảng lịch sử giao dịch, phương thức thanh toán mặc định, thông tin VAT và in hóa đơn PDF.

### Luồng mua & quản lý gói VIP
```mermaid
flowchart TD
    A["Người dùng chọn Gói VIP (/goi-vip/ung-vien hoặc /goi-vip/doanh-nghiep)"] --> B{"Đã đăng nhập?"}
    B -->|Chưa| C["Chuyển tới /login"]
    B -->|Rồi| D["/thanh-toan (Đồng bộ kênh thanh toán, Voucher, VAT từ Admin)"]
    D --> E{"Chọn kênh thanh toán"}
    E -->|VietQR / Thẻ| F["POST /api/vip-transactions (Lưu DB & Chấm điểm rủi ro)"]
    E -->|VNPAY / MoMo / ZaloPay| G["Cổng Sandbox (/thanh-toan/vnpay-demo hoặc /cong-demo)"]
    G --> H["Callback Return API -> Lưu giao dịch COMPLETED"]
    F & H --> I["/goi-vip/kiem-tra (Xem gói còn hạn, Hủy gói, Hóa đơn)"]
```

---

## 6. Phân Hệ Quản Trị Viên (Admin Portal)

Toàn bộ các trang Admin được bảo vệ bởi `AdminLayout` + `src/middleware.ts` và điều hướng qua `src/lib/navigation/admin.navigation.ts`:

| Nhóm Menu | Đường dẫn | Chức năng chính |
| :--- | :--- | :--- |
| **Thống kê hệ thống** | `/dashboard` | Tổng quan số lượng người dùng, doanh nghiệp, tin đăng, hồ sơ ứng tuyển (`/api/admin/stats`) |
| **Quản lý người dùng** | `/users` | Xem chi tiết, lọc theo vai trò (`Candidate`/`Recruiter`/`Admin`), khóa/mở khóa & phân quyền (`/api/admin/users/**`) |
| **Quản lý doanh nghiệp** | `/companies` | Danh sách doanh nghiệp, xác thực eKYC / trạng thái (`/api/admin/companies`) |
| **Quản lý bài tuyển dụng** | `/admin-jobs` | Duyệt, ẩn/hiện, quản lý toàn bộ tin tuyển dụng |
| **Quản lý Chatbox** | `/admin-chatbox` | Tiếp nhận các phiên chat được AI chuyển sang QTV (`PENDING_ADMIN`), trả lời trực tiếp cho người dùng |
| **Trung tâm Quản trị & Retimer** | `/admin-governance` | Cấu hình thuật toán AI, chỉnh gói NTD, **cài đặt thời gian tự động đăng xuất (Retimer) & Ghi nhớ đăng nhập**, **quản lý mã giảm giá**, xem Audit Log |
| **Quản lý Gói dịch vụ** | `/admin-packages` | Đóng/mở & sửa thông tin gói NTD/Ứng viên, **đóng/mở từng kênh thanh toán & cài đặt VietQR/VAT**, **tạo/sửa/ẩn-hiện mã giảm giá**, khôi phục gói mặc định |
| **Cấu hình AI & Guardrail** | `/admin-ai-config` | Điều chỉnh trọng số AI/VIP, ngưỡng khớp tối thiểu, nhiệt độ AI, guardrail & prompt hệ thống |
| **Thống kê nạp VIP** | `/admin-vip-stats` | Biểu đồ doanh thu, thống kê theo gói/kênh nạp, duyệt hoặc từ chối giao dịch thủ công |
| **Dự báo rủi ro nạp VIP** | `/admin-vip-risks` | Chấm điểm rủi ro giao dịch (`LOW` / `MEDIUM` / `HIGH`) và xử lý cảnh báo bất thường |
| **Nhật ký Bảo mật** | `/admin-audit-log` | Theo dõi toàn bộ lịch sử thay đổi cấu hình hệ thống của Admin |
| **Quản lý liên hệ & góp ý** | `/contacts` | Xem và xử lý phản hồi từ người dùng (`/api/contact`) |

---

## 7. Trợ Lý AI Chatbox, Thông Báo Thời Gian Thực (SSE) & Kiến Trúc Đa Nền Tảng

- **Trợ lý Tuyển Dụng AI (`AiChatbox.tsx` + `/api/ai/chat`)**:
  - Tự động nhận diện phiên đăng nhập của cả `Candidate`, `Recruiter` và `Admin`; khóa và xóa lịch sử khi chưa đăng nhập (`LOCKED_NO_AUTH`).
  - Hỗ trợ giải đáp theo chính sách hệ thống (`src/lib/chat/policyEngine.ts`), tự động chuyển tiếp cho Quản trị viên (`Admin Handoff`) khi người dùng yêu cầu hoặc gặp vấn đề thanh toán/bảo mật.
- **Thông báo thời gian thực (`NotificationBell.tsx`)**:
  - Kết nối Server-Sent Events (SSE) qua `/api/notifications/stream` và `/api/admin/notifications/stream` có cơ chế **tự động kết nối lại (exponential backoff)** khi rớt mạng và **tự động đóng kết nối (`beforeunload` / unmount / logout)** để tránh rò rỉ tài nguyên trên server.
- **Bảo mật API, Rate-limit & Audit Log bất biến**:
  - Toàn bộ API quản trị (`/api/admin/users`, `/api/admin/companies`, `/api/admin/governance`) đều kiểm tra quyền RBAC ở tầng server (`requireAdmin` / `isAdminRequest`) và tự động ghi nhận Audit Log (`appendAuditLog`) kèm tác nhân, thời điểm và giá trị thay đổi.
  - Các endpoint xác thực nhạy cảm (`/api/auth/login`, `/api/auth/verify-otp`) được áp dụng **Rate-limit** theo IP để chống dò mật khẩu và spam OTP.
- **Kiến trúc chia sẻ API & Auth giữa Web / PWA và Flutter Mobile (`mobile_app/`)**:
  - Web (Next.js App Router + PWA) và ứng dụng di động Flutter dùng chung lớp RESTful API `/api/*` (`/api/auth/login`, `/api/jobs`, `/api/applications`, `/api/profile`, `/api/ai/recommend-jobs`, `/api/ai/mock-interview`).
  - Phiên xác thực chuẩn hóa qua HTTP cookie/session token đồng bộ cùng cơ sở dữ liệu MongoDB Atlas, đảm bảo ứng viên nộp CV trên Mobile/Web đều đồng bộ trạng thái tức thì.

---

## 8. Bổ Sung Chương 2 — Thiết Kế Cơ Sở Dữ Liệu MongoDB (Schema, Ràng Buộc & ERD)

> Thống nhất tên collection theo quy ước tự động số nhiều chữ thường của Mongoose trên MongoDB Atlas (`src/lib/db/models/*.ts`).

### 8.1. Sơ đồ quan hệ thực thể (ERD)
```mermaid
erDiagram
    users ||--o{ jobs : "creates (Recruiter)"
    users ||--o{ applications : "submits (Candidate)"
    jobs ||--o{ applications : "receives"
    users ||--o{ viptransactions : "pays"
    vippackages ||--o{ viptransactions : "referenced_by"
    users ||--o{ chattickets : "opens"
    users ||--o{ notifications : "receives"

    users {
        ObjectId _id PK
        string email UK "unique, lowercase, trim"
        string passwordHash
        string role "Admin | Recruiter | Candidate"
        string status "Active | Inactive | Banned"
        boolean isVerified
        object cv "embedded CV & base64/text"
        object aiEvaluation "embedded AI score & skills"
    }
    jobs {
        ObjectId _id PK
        string title
        string companyName
        string location
        number salary
        string status "Open | Closed"
        number applicationsCount
    }
    applications {
        ObjectId _id PK
        string jobId FK
        string jobTitle
        string candidateName
        string candidateEmail FK
        string cvUrl
        string status "Pending | Reviewed | Approved | Rejected"
    }
    vippackages {
        ObjectId _id PK
        string packageId UK
        string name
        number priceVnd
        boolean isPaymentEnabled
    }
    viptransactions {
        ObjectId _id PK
        string transactionCode UK
        string userEmail FK
        string packageId FK
        number finalPrice
        string paymentMethod "vnpay | momo | zalopay | vietqr | atm | card"
        string status "COMPLETED | FAILED | REJECTED | PENDING | CANCELLED"
        number riskScore
        string riskLevel "LOW | MEDIUM | HIGH"
    }
    chattickets {
        ObjectId _id PK
        string ticketId UK
        string userEmail FK
        string status "AI_HANDLING | PENDING_ADMIN | ADMIN_ACTIVE | CLOSED"
        array messages
    }
    notifications {
        ObjectId _id PK
        string notificationId UK
        string targetEmail FK
        string type "job | application | ai | cv | contact | system"
        boolean isRead
    }
```

### 8.2. Bảng thống nhất Collection, Kiểu dữ liệu & Ràng buộc toàn vẹn

| Tên Collection | Model (`src/lib/db/models/`) | Trường khóa & Chỉ mục (`index`/`unique`) | Ràng buộc Enum / Required / Default chính |
| :--- | :--- | :--- | :--- |
| `users` | `UserModel` (`User.ts`) | `_id` (ObjectId), `email` (`unique, required, lowercase, trim`) | `role`: `['Admin', 'Recruiter', 'Candidate']` (`Candidate`); `status`: `['Active', 'Inactive', 'Banned']` (`Active`); nhúng `cv`, `aiEvaluation`, `linkedProviders`, `permissionAuditLogs` |
| `jobs` | `JobModel` (`Job.ts`) | `_id` (ObjectId) | `title`, `location`, `employmentType`, `salary`, `description`, `requirements` đều `required`; `status`: `['Open', 'Closed']` (`Open`); `applicationsCount` (`0`) |
| `applications` | `ApplicationModel` (`Application.ts`) | `_id` (ObjectId) | `jobId`, `jobTitle`, `candidateName`, `candidateEmail`, `cvUrl` đều `required`; `status`: `['Pending', 'Reviewed', 'Approved', 'Rejected']` (`Pending`) |
| `chattickets` | `ChatTicketModel` (`ChatTicket.ts`) | `ticketId` (`unique, index`), `userEmail` (`index`) | `role`: `['CANDIDATE', 'RECRUITER']`; `status`: `['AI_HANDLING', 'PENDING_ADMIN', 'ADMIN_ACTIVE', 'CLOSED', 'CLOSED_BY_LOGOUT']`; `priority`: `['LOW', 'NORMAL', 'HIGH', 'URGENT']` |
| `contacts` | `ContactModel` (`Contact.ts`) | `ticketId` (`unique`) | `fullName`, `email`, `subject`, `message` `required`; `status`: `['pending', 'in_progress', 'resolved', 'closed']` (`pending`) |
| `notifications` | `NotificationModel` (`Notification.ts`) | `notificationId` (`unique, index`) | `title`, `message` `required`; `type`: `['job', 'application', 'ai', 'cv', 'contact', 'system']`; `isRead` (`false`) |
| `vippackages` | `VipPackageModel` (`VipPackage.ts`) | `packageId` (`unique`) | `priceVnd`, `name` `required`; `isPaymentEnabled` (`true`), `requiresVerifiedBusiness` (`false`), `highlights` (`[String]`) |
| `paymentgatewayconfigs` | `PaymentGatewayConfigModel` (`VipPackage.ts`) | `configKey` (`unique`, default `'MAIN_GATEWAY'`) | Cờ `enableVnpay`, `enableMomo`, `enableZalopay`, `enableVietqr`, `enableAtm`, `enableCard`, `allowVatInvoice` (`Boolean`) |
| `viptransactions` | `VipTransactionModel` (`VipTransaction.ts`) | `transactionCode` (`unique, index`), `userEmail` (`index`) | `paymentMethod`: `['vnpay', 'momo', 'zalopay', 'vietqr', 'atm', 'card']`; `status`: `['COMPLETED', 'FAILED', 'REJECTED', 'PENDING', 'CANCELLED']`; `riskLevel`: `['LOW', 'MEDIUM', 'HIGH']` |
| `governanceconfigs` | `GovernanceConfigModel` (`GovernanceConfig.ts`) | `configKey` (`unique`, default `'AI_GOVERNANCE_MAIN'`) | `aiScoreWeight` (`0.7`), `priorityWeightFactor` (`0.3`), `minMatchThreshold`, `aiTemperature`, `enableStrictGuardrail` |

---

## 9. Thiết Kế Kiến Trúc AI, Prompt, Xử Lý JSON Lỗi & Bảo Mật Dữ Liệu CV (PII)

### 9.1. Danh sách Model & Xác nhận cấu hình AI thực tế
- **Xác nhận cấu hình môi trường (`.env.local`):** Hệ thống hiện chỉ cấu hình `GEMINI_API_KEY` và **chưa cấu hình `OPENAI_API_KEY`**. Do đó ở chế độ **`Tự động (auto)`**, luồng chạy thực tế sử dụng **Google Gemini** làm nhà cung cấp chính; nhánh OpenAI (`gpt-4o-mini`) đã được lập trình sẵn trong `callOpenAI()` nhưng không kích hoạt khi thiếu key, nên hệ thống sẽ chuyển thẳng sang **`runSmartFallback()` cục bộ** khi Gemini lỗi hoặc chạm giới hạn RPM.

| Phân hệ AI | Endpoint | Chuỗi Model & Thứ tự Fallback | Tham số cấu hình |
| :--- | :--- | :--- | :--- |
| **Gợi ý việc làm & Chấm điểm CV** | `POST /api/ai/recommend-jobs` | 1. Google Gemini: `gemini-3.8-flash` → `gemini-3.5-flash-lite` → `gemini-flash-latest`<br>2. OpenAI: `gpt-4o-mini` *(chỉ chạy khi có `OPENAI_API_KEY`)*<br>3. Cục bộ: `runSmartFallback` (`AI Smart Match`) | `temperature: 0.2`, `responseMimeType: 'application/json'`, Timeout `22.000 ms` mỗi model Gemini |
| **Phỏng vấn thử AI (Mock Interview)** | `POST /api/ai/mock-interview` | 1. Google Gemini: `gemini-2.5-flash`<br>2. Cục bộ: `buildFallbackQuestions` / `buildFallbackEvaluation` (STAR) | `temperature: 0.4`, `responseMimeType: 'application/json'`, tách trạng thái `unanswered` (`score: null`) |

### 9.2. Prompt thực tế (`SYSTEM_PROMPT`) & JSON Schema trả về (`/api/ai/recommend-jobs`)
```text
Bạn là Chuyên gia Tuyển dụng & Cố vấn Nghề nghiệp AI cấp cao (AI Job Recommendation Engine).
NGUYÊN TẮC BẮT BUỘC (STRICT GROUNDING):
- Tuyệt đối CHỈ trích xuất và đánh giá dựa trên dữ liệu thực tế có trong CV gốc (tệp PDF/ảnh hoặc văn bản trích xuất) và hồ sơ ứng viên.
- KHÔNG tự suy diễn, bịa đặt kỹ năng, số năm kinh nghiệm, bằng cấp hoặc chứng chỉ không xuất hiện trong CV.
Nhiệm vụ gồm 2 phần bắt buộc:
1. ĐỌC VÀ ĐÁNH GIÁ CV:
   - Đọc kỹ toàn bộ nội dung CV.
   - Chấm điểm chất lượng CV (cvScore: 0-100) theo rubric: Cấu trúc rõ ràng (20đ) + Kỹ năng chuyên môn (30đ) + Kinh nghiệm/Dự án có kết quả cụ thể (35đ) + Học vấn/Chứng chỉ (15đ).
   - Xác định cấp độ thực tế (cvLevel): "Intern", "Fresher", "Junior", "Middle", "Senior", hoặc "Lead".
   - Chỉ ra 2-4 điểm mạnh thực tế từ nội dung CV (cvStrengths) và 2-4 góp ý cụ thể để ứng viên nâng cấp CV (cvImprovements).
2. GỢI Ý VIỆC LÀM CHÍNH XÁC THEO CV:
   - Đối chiếu từng công việc trong danh sách với kỹ năng, kinh nghiệm và định hướng trong CV của ứng viên.
   - Chấm điểm phân hóa rõ ràng (10-99):
     * 90-99: Khớp mạnh kỹ năng cốt lõi, đúng chuyên môn & cấp độ.
     * 75-89: Khớp khá tốt, cùng nhóm ngành, đáp ứng phần lớn yêu cầu.
     * 40-74: Khớp một phần kỹ năng, cần bổ sung thêm kinh nghiệm.
     * < 40: Trái ngành hoặc thiếu hầu hết kỹ năng yêu cầu (sẽ bị hệ thống lọc bỏ).
   - Nêu lý do ngắn gọn, cụ thể bằng tiếng Việt (tối đa 16 từ), chỉ rõ kỹ năng khớp từ CV.
Luôn trả về JSON thuần túy hợp lệ, không markdown.
```
- **Cấu trúc JSON đầu ra bắt buộc:**
```json
{
  "cvScore": 82,
  "cvLevel": "Middle",
  "cvSummary": "Tóm tắt 1-2 câu về năng lực cốt lõi, kinh nghiệm nổi bật và định hướng từ CV",
  "cvStrengths": ["Điểm mạnh cụ thể 1", "Điểm mạnh cụ thể 2"],
  "cvImprovements": ["Gợi ý cải thiện CV cụ thể 1", "Gợi ý cải thiện CV cụ thể 2"],
  "detectedSkills": ["React", "TypeScript", "Next.js"],
  "recommendations": [
    {
      "jobId": "6ae4622a851fd74b48b25205",
      "score": 93,
      "reason": "Khớp React, TypeScript và kinh nghiệm Frontend trong CV"
    }
  ]
}
```

### 9.3. Cơ chế xử lý JSON lỗi & Luồng Fallback nhiều tầng
```mermaid
flowchart TD
    A["POST /api/ai/recommend-jobs"] --> B{"Đã đăng nhập & có CV?"}
    B -->|Chưa| C["Trả về 401 LOCKED_LOGIN / LOCKED_NO_CV"]
    B -->|Rồi| D["Gọi tuần tự Gemini Models (timeout 22s/model)"]
    D --> E{"HTTP 200 & JSON.parse hợp lệ?"}
    E -->|Có| F["normalizeParsedResponse(): ép kiểu số, chặn biên 30..100 & 30..99, fallback field rỗng"]
    E -->|Lỗi mạng / 429 / JSON lỗi| G{"Có OPENAI_API_KEY?"}
    G -->|Có| H["Gọi OpenAI gpt-4o-mini (json_object)"]
    H --> E2{"JSON.parse hợp lệ?"}
    E2 -->|Có| F
    E2 -->|Lỗi| I["Chuyển sang runSmartFallback() cục bộ"]
    G -->|Không| I
    F & I --> J["Lọc theo minMatchThreshold (40%) & tính Final_Score"]
```
- **Xử lý JSON lỗi:**
  - Trong `recommend-jobs`, ép LLM trả JSON thuần (`responseMimeType: 'application/json'`), `JSON.parse` nằm trong khối `try/catch` có `AbortController` timeout 22s; mọi giá trị trả về đều đi qua `normalizeParsedResponse()` để kiểm tra kiểu mảng/chuỗi và chặn biên (`cvScore` trong `30–100`, `score` trong `30–99`). Nếu model hiện tại lỗi hoặc trả rỗng, vòng lặp tự động chuyển sang model kế tiếp hoặc fallback cục bộ.
  - Trong `mock-interview`, chuỗi trả về được làm sạch markdown fence (`/^```json\s*|\s*```$/g`) trước khi `JSON.parse`.

### 9.4. Nguồn dữ liệu, Quyền sử dụng & Bảo mật dữ liệu cá nhân (PII) của CV
- **Nguồn & quyền sử dụng dữ liệu thử nghiệm:**
  - **5 JD thử nghiệm:** Trích từ tập tin tuyển dụng mẫu đang lưu trong MongoDB Atlas của dự án (`/api/jobs`).
  - **5 CV thử nghiệm:** Dữ liệu **tạo mẫu (synthetic CV)** do tác giả biên soạn đại diện cho 5 nhóm ngành CNTT, hoàn toàn **không sử dụng CV hay dữ liệu cá nhân thật** của người dùng ngoài đời.
- **Cơ chế đồng thuận gửi dữ liệu tới AI (Consent):** Hiện tại, người dùng chủ động tải CV lên và bấm nút *"Quét & Gợi Ý Việc Làm Ngay"* trên `/goi-y-ai` để kích hoạt phân tích. Tuy nhiên, giao diện **chưa có hộp thoại checkbox đồng thuận tường minh** (*"Tôi đồng ý gửi nội dung CV tới dịch vụ AI bên thứ ba"*) trước khi gửi; đây là điểm hạn chế về tuân thủ quyền riêng tư cần bổ sung ở phiên bản hoàn thiện tiếp theo.
- **Nguyên tắc tối thiểu hóa dữ liệu (Data Minimization):** Hệ thống **không gửi** thông tin xác thực nhạy cảm (`passwordHash`, `otpCode`, cookie phiên, lịch sử giao dịch VIP) sang dịch vụ LLM bên ngoài. Chỉ gửi tên file CV, các trường chuyên môn (`title`, `location`, `skills`, `experience`, `education`), văn bản trích xuất giới hạn tối đa `6.000` ký tự (`cvText.slice(0, 6000)`) hoặc file PDF có dung lượng kiểm soát (`MAX_BASE64_BYTES = 3.5 MB` trong `cvStorage.ts`).
- **Ẩn danh trước Nhà tuyển dụng & Hướng tăng cường PII Redaction:** Trên giao diện `/goi-y-ai`, hồ sơ mặc định ẩn danh trước Nhà tuyển dụng cho tới khi ứng viên bấm ứng tuyển. Ở giai đoạn mở rộng, cần bổ sung lớp lọc Regex trước `buildPromptText()` để tự động che email, số điện thoại, số CCCD thành `[REDACTED]` trước khi gửi qua API Gemini/OpenAI.

---

## 10. Bổ Sung Chương 4.2 — Kết Quả Kiểm Thử Chức Năng Toàn Diện (18 Ca Kiểm Thử)

> Thực nghiệm chạy trực tiếp trên bản build production (`http://localhost:3099`) bằng bộ script kiểm thử tự động API & Playwright E2E (`run-functional-tests.js`). Ở lần chạy đầu, hệ thống ghi nhận **`16/18 PASS, 2 FAIL`** (`TC-09` do cổng MoMo đang bị tắt trong cấu hình Admin DB trả `403`; `TC-17` do trang `/tuyen-dung` chỉ lọc 1 đơn khớp tin NTD thay vì hiển thị cả 6 hồ sơ). Sau khi mở lại cấu hình cổng MoMo qua Admin Governance và cập nhật logic hiển thị hồ sơ cho Nhà tuyển dụng trong `src/app/tuyen-dung/page.tsx`, kết quả chạy lại thực tế đạt **`18/18 PASS (0 FAIL)`**.

| Mã TC | Phân hệ | Tên ca kiểm thử | Kết quả mong đợi | Kết quả thực tế (Lần chạy xác minh cuối) | Thời gian | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| `TC-01` | Xác thực & RBAC | Đăng nhập Cổng Người Dùng (Ứng viên) | HTTP 200, `role=Candidate`, cấp cookie phiên | HTTP 200, `role=Candidate` (cấp cookie qua `/api/auth/set-session`) | 369 ms | **PASS** |
| `TC-02` | Xác thực & RBAC | Chặn Admin đăng nhập nhầm Cổng Người Dùng | HTTP 403 từ chối truy cập sai cổng | HTTP 403 — *"Tài khoản Admin bị giới hạn chỉ hoạt động trong không gian Quản trị hệ thống."* | 68 ms | **PASS** |
| `TC-03` | Bảo mật API | Rate-limit endpoint xác thực OTP | Từ chối sau `>10` lần thử/phút bằng HTTP 429 | Kích hoạt HTTP 429 ở lần thử thứ 11 | 639 ms | **PASS** |
| `TC-04` | Bảo mật API | Chặn gọi `/api/admin/users` khi chưa đăng nhập Admin | HTTP 401/403 từ chối | HTTP 401 — Từ chối truy cập không hợp lệ | 27 ms | **PASS** |
| `TC-05` | Xác thực & RBAC | Đăng nhập Admin & đọc danh sách người dùng | Admin login OK, `GET /api/admin/users` trả HTTP 200 | Admin login OK, trả về **10 tài khoản** từ MongoDB | 263 ms | **PASS** |
| `TC-06` | AI Matching | Chặn gọi AI Matching khi chưa đăng nhập | HTTP 401 với `state=LOCKED_LOGIN` | HTTP 401, `state=LOCKED_LOGIN` | 21 ms | **PASS** |
| `TC-07` | AI Mock Interview | Chấm điểm phỏng vấn thử STAR & tách nhãn *Chưa trả lời* | Câu đã trả lời có điểm `0–100`; câu bỏ trống `status=unanswered, score=null` | Câu 1: `85/100`, Câu 2: `status=unanswered, score=null`, `overall=85/100` | 256 ms | **PASS** |
| `TC-08` | Thanh toán đa cổng | Tạo đơn thanh toán VNPAY Sandbox (HMAC-SHA512) | HTTP 200 & `paymentUrl` trỏ tới `/thanh-toan/vnpay-demo` | HTTP 200, URL ký hợp lệ (`vnp_Amount=19900000`) | 23 ms | **PASS** |
| `TC-09` | Thanh toán đa cổng | Tạo đơn thanh toán ví MoMo & ZaloPay Demo | Cả 2 endpoint trả HTTP 200 | MoMo HTTP 200 & ZaloPay HTTP 200 đều tạo phiên thanh toán thành công *(Lần 1 FAIL 403 do tắt MoMo trong DB; đã mở lại & PASS)* | 40 ms | **PASS** |
| `TC-10` | Quản lý Gói VIP | Mua gói VIP qua VietQR và Hủy gói còn hạn (`PATCH cancel`) | Tạo giao dịch `COMPLETED` và hủy thành công (`CANCELLED`) | Tạo mã `VIP-081696-8Z2` (`COMPLETED`) → Hủy gói thành công (`CANCELLED`) | 333 ms | **PASS** |
| `TC-11` | Chatbox & QTV | Người dùng yêu cầu gặp Quản trị viên từ AI Chatbox | Phiên chat được bàn giao (`handoff=true`) sang Admin | AI phản hồi `handoff=true` kết nối Quản trị viên | 425 ms | **PASS** |
| `TC-12` | Thông báo SSE | Kết nối luồng thông báo thời gian thực `/api/notifications/stream` | Header `text/event-stream` & nhận sự kiện `CONNECTED` | `Content-Type=text/event-stream`, nhận `{"type":"CONNECTED"}` tức thì | 35 ms | **PASS** |
| `TC-13` | Quản trị & Audit Log | Cập nhật Session Timeout & kiểm tra Audit Log tự động | `POST /api/admin/governance` thành công & sinh bản ghi Audit Log | Lưu cấu hình 30 phút thành công; Audit Log ghi nhận **3 bản ghi** | 17 ms | **PASS** |
| `TC-14` | Nhà tuyển dụng & Email | Đặt lịch phỏng vấn cho ứng viên (`PATCH /api/applications`) | Cập nhật `Approved`, gửi email & đẩy SSE | Cập nhật hồ sơ `6af70142e40d69a3ee1780ac` → `Approved`, `emailSent=true` | 3496 ms | **PASS** |
| `TC-15` | Tạo CV ATS | Mở trình Tạo CV Online (`/tao-cv`) & kiểm tra nút xuất PDF | Hiển thị đầy đủ template CV & nút xuất PDF | Trang `/tao-cv` hiển thị đầy đủ template CV & nút xuất PDF chuẩn ATS | 4127 ms | **PASS** |
| `TC-16` | AI Matching (Hình 3.3) | Hiển thị kết quả đánh giá CV & gợi ý việc làm AI thật | Hiển thị điểm CV, công thức & danh sách việc phù hợp | Đạt `92% Senior`, công thức minh bạch, gợi ý `93% Match`; lưu ảnh `report-assets/hinh_3_3_ket_qua_ai_that.png` | 38667 ms | **PASS** |
| `TC-17` | Nhà tuyển dụng (Hình 3.6) | Màn hình Hồ sơ ứng viên NTD hiển thị nhiều hồ sơ & nút Mời PV | Tab mặc định hiển thị `>= 5` dòng hồ sơ | Hiển thị **6/6 hồ sơ ứng viên** cùng nút Xem CV & 📅 Mời PV; lưu ảnh `report-assets/hinh_3_6_nha_tuyen_dung_ung_vien.png` *(Lần 1 FAIL 1 dòng; đã sửa luồng & PASS)* | 9229 ms | **PASS** |
| `TC-18` | Tự động đăng xuất | Kiểm tra cấu hình Auto-logout & Session Timeout | `enableAutoLogout=true`, `sessionTimeoutMinutes=30` | `enableAutoLogout=true`, `timeout=30 phút`, `rememberMe=true` | 230 ms | **PASS** |

- **Tổng kết Chương 4.2:** **`18/18 PASS` (`100%`)** ở lần kiểm thử xác minh cuối sau khi khắc phục cấu hình MoMo (`TC-09`) và luồng hiển thị 6 hồ sơ cho Nhà tuyển dụng (`TC-17`).

---

## 11. Bổ Sung Chương 4.3 — Đánh Giá Định Lượng AI Trên 25 Cặp CV – JD

- **Thiết lập:** **5 hồ sơ CV tạo mẫu** (`CV1`: AI/LLM, `CV2`: Frontend React/Next.js, `CV3`: Backend Node.js/NestJS, `CV4`: Mobile Flutter/RN, `CV5`: DevSecOps/QA) × **5 JD thực tế** từ MongoDB (`JD1`: Lead AI Engineer, `JD2`: Senior Angular & TypeScript, `JD3`: Big Data Engineer, `JD4`: React Native, `JD5`: DevSecOps) = **25 cặp CV – JD**.
- **Người chấm thủ công & xử lý bất đồng:** Việc gán điểm đối chứng (`Manual Score`) do **01 người thực hiện** (tác giả Trần Trung Nam) chấm theo rubric định lượng cố định 4 thành phần: **Kỹ năng (45%) + Kinh nghiệm/Lĩnh vực (25%) + Địa điểm (15%) + Lương (15%)**, phân thành 4 mức: *Rất phù hợp* (`≥80`), *Phù hợp* (`65–79`), *Trung bình* (`50–64`), *Chưa phù hợp* (`<50`). Do chỉ có 01 người chấm theo công thức rubric, báo cáo ghi nhận rõ đây là giới hạn chưa có hội đồng nhiều người chấm độc lập (inter-rater); ở giai đoạn mở rộng sẽ mời tối thiểu 2–3 chuyên gia nhân sự chấm độc lập và xử lý bất đồng bằng cách họp đối soát / lấy trung vị đối với các cặp lệch `> 15` điểm.
- **Quy ước ô điểm `35*`:** Trong cột `Điểm AI`, toàn bộ **18 ô gắn dấu `35*`** là các cặp bị bộ lọc `minMatchScore = 40%` của API loại bỏ khỏi danh sách trả về (không xuất hiện trong `recommendations`) nên được script thực nghiệm gán giá trị quy ước `35`; **7 ô không có dấu `*`** (`50, 60, 54, 55, 88, 41, 88`) là điểm trả về trực tiếp từ API.

| STT | CV | JD | Điểm Thủ Công | Điểm AI | Trạng thái trả về | `\|AI - TC\|` | Mức Thủ Công | Mức AI | Cùng mức | Nguồn xử lý |
| :---: | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- | :---: | :--- |
| 1 | `CV1` | `JD1` | 96 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 61 | Rất phù hợp | Chưa phù hợp | ✗ | `smart-fallback` |
| 2 | `CV1` | `JD2` | 53 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 18 | Trung bình | Chưa phù hợp | ✗ | `smart-fallback` |
| 3 | `CV1` | `JD3` | 34 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 4 | `CV1` | `JD4` | 34 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 5 | `CV1` | `JD5` | 34 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 6 | `CV2` | `JD1` | 78 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 43 | Phù hợp | Chưa phù hợp | ✗ | `gemini` |
| 7 | `CV2` | `JD2` | 78 | `50` | Trả về trực tiếp | 28 | Phù hợp | Trung bình | ✗ | `gemini` |
| 8 | `CV2` | `JD3` | 34 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `gemini` |
| 9 | `CV2` | `JD4` | 57 | `60` | Trả về trực tiếp | 3 | Trung bình | Trung bình | ✓ | `gemini` |
| 10 | `CV2` | `JD5` | 34 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `gemini` |
| 11 | `CV3` | `JD1` | 34 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 12 | `CV3` | `JD2` | 39 | `54` | Trả về trực tiếp | 15 | Chưa phù hợp | Trung bình | ✗ | `smart-fallback` |
| 13 | `CV3` | `JD3` | 74 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 39 | Phù hợp | Chưa phù hợp | ✗ | `smart-fallback` |
| 14 | `CV3` | `JD4` | 44 | `55` | Trả về trực tiếp | 11 | Chưa phù hợp | Trung bình | ✗ | `smart-fallback` |
| 15 | `CV3` | `JD5` | 40 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 5 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 16 | `CV4` | `JD1` | 48 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 13 | Chưa phù hợp | Chưa phù hợp | ✓ | `gemini` |
| 17 | `CV4` | `JD2` | 53 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 18 | Trung bình | Chưa phù hợp | ✗ | `gemini` |
| 18 | `CV4` | `JD3` | 40 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 5 | Chưa phù hợp | Chưa phù hợp | ✓ | `gemini` |
| 19 | `CV4` | `JD4` | 83 | `88` | Trả về trực tiếp | 5 | Rất phù hợp | Rất phù hợp | ✓ | `gemini` |
| 20 | `CV4` | `JD5` | 40 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 5 | Chưa phù hợp | Chưa phù hợp | ✓ | `gemini` |
| 21 | `CV5` | `JD1` | 44 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 9 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 22 | `CV5` | `JD2` | 40 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 5 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 23 | `CV5` | `JD3` | 39 | `41` | Trả về trực tiếp | 2 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 24 | `CV5` | `JD4` | 34 | `35*` | Bị lọc `<40%` (quy ước `35*`) | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 25 | `CV5` | `JD5` | 77 | `88` | Trả về trực tiếp | 11 | Phù hợp | Rất phù hợp | ✗ | `smart-fallback` |

- **Chỉ số tổng hợp:** `MAE = 12.12` | `RMSE = 19.38` | `Pearson r = 0.4651` | `Tỷ lệ cùng mức = 64.0% (16/25)` | `Độ trễ TB = 27.75s` *(cao do cơ chế timeout `22s/model` khi Gemini chạm giới hạn RPM và fallback tuần tự)*.

### 11.1. Dữ liệu kiểm tra độ ổn định khi chạy lặp lại 3 lần (`CV1 × 5 JD`)
> Khi không nằm trong `recommendations` (bị lọc `<40%`), giá trị ghi nhận là `0`. Chuỗi `JD4` (`55, 0, 0`) tạo độ lệch chuẩn riêng `25.93`, làm trung bình cộng 5 JD bằng `(0 + 0 + 0 + 25.93 + 0) / 5 = 5.19`.

| Vị trí JD | Điểm Lần 1 | Điểm Lần 2 | Điểm Lần 3 | Trung bình (`Mean`) | Độ lệch chuẩn (`StdDev`) | Biên độ (`Spread`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `JD1` — Lead AI Engineer | 0 | 0 | 0 | 0.00 | 0.00 | 0 |
| `JD2` — Senior Angular & TS | 0 | 0 | 0 | 0.00 | 0.00 | 0 |
| `JD3` — Kỹ sư Dữ liệu Lớn | 0 | 0 | 0 | 0.00 | 0.00 | 0 |
| `JD4` — React Native | 55 | 0 | 0 | 18.33 | **25.93** | 55 |
| `JD5` — DevSecOps | 0 | 0 | 0 | 0.00 | 0.00 | 0 |
| **Trung bình toàn bảng** | — | — | — | — | **5.19** | — |

---

## 12. Rà Soát Hình Thức, Bảng So Sánh Đa Nền Tảng & Tệp Ảnh Minh Họa

### 12.1. Bảng so sánh kiến trúc đa nền tảng (Web / PWA / Mobile Flutter)
| Tiêu chí | Web Application (`src/app/`) | Progressive Web App (PWA) | Mobile App (`mobile_app/`) |
| :--- | :--- | :--- | :--- |
| **Công nghệ lõi** | Next.js 14 (App Router), React 18, Tailwind CSS | Web App + `public/manifest.json` + `PWAInstallPrompt.tsx` | Flutter / Dart (`pubspec.yaml`, `lib/screens/**`) |
| **Đối tượng sử dụng** | Ứng viên, Nhà tuyển dụng, Quản trị viên (đủ 3 cổng) | Ứng viên & NTD cài đặt nhanh trên Desktop/Mobile Browser | Ứng viên & NTD trên Android / iOS |
| **Giao tiếp dữ liệu** | RESTful API (`/api/*`) + SSE (`/api/notifications/stream`) | Dùng chung `/api/*` và bộ nhớ đệm trình duyệt | Dùng chung lớp RESTful API `/api/*` qua `lib/core/services` |
| **Xác thực & Phiên** | Cookie HTTP + `localStorage` + `SessionAutoLogoutMonitor` | Kế thừa trực tiếp phiên Web & Cookie | Đồng bộ tài khoản & token qua `/api/auth/login` |
| **Tính năng AI** | Đầy đủ AI Matching, Tạo CV ATS, Mock Interview STAR, Chatbox | Đầy đủ như Web | Màn hình `ai_matching` (`lib/screens/ai_matching/`) gọi `/api/ai/recommend-jobs` |

### 12.2. Tệp ảnh minh họa thật thay thế Hình 3.3 & Hình 3.6
Hai tệp ảnh PNG chụp thực tế từ trình duyệt đã được lưu trực tiếp trong thư mục `report-assets/` của dự án để chèn thẳng vào tài liệu Word:
- **Hình 3.3 — Kết quả đánh giá CV & gợi ý việc làm bằng AI** (`report-assets/hinh_3_3_ket_qua_ai_that.png`, `165.5 KB`):
  ![Hình 3.3: Kết quả đánh giá CV và gợi ý việc làm AI thật](report-assets/hinh_3_3_ket_qua_ai_that.png)
- **Hình 3.6 — Màn hình Quản lý hồ sơ ứng viên & Talent Pool của Nhà tuyển dụng** (`report-assets/hinh_3_6_nha_tuyen_dung_ung_vien.png`, đủ 6/6 hồ sơ):
  ![Hình 3.6: Màn hình Nhà tuyển dụng hiển thị 6 hồ sơ ứng viên](report-assets/hinh_3_6_nha_tuyen_dung_ung_vien.png)
- **Quy chuẩn hình thức:** Đánh số trang liên tục ở lề dưới phải, đặt tên hình/sơ đồ ở phía dưới (`Hình X.Y: ...`) và tên bảng ở phía trên (`Bảng X.Y: ...`), căn đều hai bên (`Justify`) cho văn bản và thống nhất font `Times New Roman` cỡ `13pt` (giãn dòng `1.5`) trong file Word báo cáo.
- **Tài liệu tham khảo & Trích dẫn chuẩn:**
  1. Vercel, *Next.js 14 App Router Documentation*, https://nextjs.org/docs
  2. MongoDB Inc., *Mongoose ODM & MongoDB Atlas Schema Design*, https://mongoosejs.com/docs/
  3. Google AI for Developers, *Gemini API — Structured JSON Outputs & GenerateContent*, https://ai.google.dev/gemini-api/docs
  4. Flutter Team, *Flutter Cross-Platform Application Architecture*, https://docs.flutter.dev/
  5. VNPAY / MoMo / ZaloPay Developer Portals, *Hướng dẫn tích hợp cổng thanh toán Sandbox & chữ ký HMAC*.
