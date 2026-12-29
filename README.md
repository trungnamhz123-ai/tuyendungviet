# 🚀 Hệ Thống Tìm Việc và Tuyển Dụng Đa Nền Tảng Ứng Dụng AI (Web Frontend)

> **Đồ án Tốt nghiệp Đại học / Kỹ sư Phần mềm**
> Kiến trúc Web Frontend chuyên nghiệp xây dựng trên nền tảng **Next.js (App Router)**, **TypeScript (Strict Mode)** và **Tailwind CSS**.

---

## 🛠️ Công Nghệ Sử Dụng

- **Framework**: Next.js 14+ (App Router, Server Components & Client Components)
- **Language**: TypeScript (Strict Mode 100%)
- **Styling**: Tailwind CSS (Modern Light Mode Design System)
- **Architecture**: Enterprise Clean Architecture & Feature-First Directory Structure
- **State & Data Handling**: Custom React Hooks & Singleton Service Pattern

---

## 📁 Cấu Trúc Thư Mục Dự Án

```
src/
├── app/                      # Next.js App Router (Pages, Layouts, Route Groups)
│   ├── (auth)/               # Auth Group (Trang Đăng Nhập)
│   ├── (recruiter)/          # Recruiter Portal Group (Tin tuyển dụng, Ứng viên)
│   ├── (admin)/              # Admin Portal Group (Dashboard, Người dùng)
│   ├── error.tsx             # Global Error Boundary
│   ├── loading.tsx           # Skeleton Loader
│   ├── not-found.tsx         # Custom 404 Page
│   └── layout.tsx            # Root Layout
├── components/               # React UI Components
│   ├── common/               # Shared Primitive Components (Button, Modal, Table, Input...)
│   └── layout/               # Dedicated Layouts & Sidebars (Recruiter & Admin)
├── core/                     # Core Business Infra
│   ├── auth/                 # Auth Services & useAuth Hook
│   └── storage/              # Window-guarded LocalStorage Wrappers (Token, User Info)
├── features/                 # Modular Domain Features
│   ├── jobs/                 # Tin tuyển dụng (Services, Hooks, Components, Mock Data)
│   ├── applications/         # Hồ sơ ứng tuyển (Services, Hooks, Components, Mock Data)
│   └── admin/                # Quản trị hệ thống (Services, Hooks, Components, Mock Data)
├── lib/                      # Core Utilities & Constants
│   ├── api/                  # HttpClient Fetch Wrapper (Bearer Token, Auto Timeout)
│   ├── config/               # APP_CONFIG & Env Storage Keys
│   ├── constants/            # Job Status, User Status, Employment Types
│   ├── navigation/           # Menu Configs cho Recruiter & Admin
│   └── validators/           # Form Validators (Job, Auth)
└── types/                    # Enterprise Type Definitions
    ├── api.ts                # ApiResponse, PaginatedResponse, PaginationMeta
    └── common.ts             # User, RecruiterProfile, BaseEntity, Role
```

---

## 🚀 Hướng Dẫn Cài Đặt và Khởi Chạy

### 1. Cài đặt các gói phụ thuộc
```bash
npm install
```

### 2. Cấu hình biến môi trường
Tạo file `.env.local` từ file mẫu `.env.example`:
```bash
cp .env.example .env.local
```

### 3. Chạy Server Thử Nghiệm (Development Mode)
```bash
npm run dev
```
Truy cập địa chỉ: `http://localhost:3000`

### 4. Biên dịch Production Bundle
```bash
npm run build
npm run start
```

---

## 🔐 Tài Khoản Thử Nghiệm Tích Hợp Sẵn

Trên giao diện Đăng nhập (`/login`), bạn có thể nhấp vào các nút đăng nhập nhanh:

| Vai trò (Role) | Email | Mật khẩu | Chuyển hướng sau đăng nhập |
| :--- | :--- | :--- | :--- |
| **Nhà Tuyển Dụng (Recruiter)** | `hr@techcorp.com` | `password123` | `/jobs` (Recruiter Portal) |
| **Quản Trị Viên (Admin)** | `admin@tuyendung.com` | `password123` | `/dashboard` (Admin Portal) |

---

## 📄 Bản Quyền & Thuyết Minh Kỹ Thuật
Xem tài liệu báo cáo thuyết minh chi tiết phục vụ Đồ án tốt nghiệp tại file [THESIS_DOCS.md](./THESIS_DOCS.md).
