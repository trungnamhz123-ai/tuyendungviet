# 📘 TÀI LIỆU KỸ THUẬT & KIẾN TRÚC PHẦN MỀM (THESIS DOCUMENTATION)

**Đồ án Tốt nghiệp**: *Hệ thống Tìm việc và Tuyển dụng Đa nền tảng ứng dụng AI*  
**Học phần**: Khóa luận tốt nghiệp Đại học / Kỹ sư Phần mềm  
**Tác giả**: Trần Trung Nam  

---

## 1. TỔNG QUAN KIẾN TRÚC PHẦN MỀM FRONTEND (ENTERPRISE ARCHITECTURE)

Hệ thống Web Frontend được xây dựng theo mô hình **Clean Architecture & Feature-First Pattern**, đảm bảo tính mở rộng (Scalability), khả năng bảo trì (Maintainability) và dễ dàng kiểm thử (Testability).

### 1.1 Diagram Phân Tầng Phụ Thuộc (Layer Dependency Diagram)

```
[Presentation Layer] -> App Router Pages & Components
         │
         ▼
[Application Layer]  -> Custom React Hooks (useJobs, useApplications, useAdmin)
         │
         ▼
[Domain & Core Layer]-> Business Services (Singleton Pattern) & Storage Wrappers
         │
         ▼
[Infrastructure]    -> HttpClient Wrapper (Native Fetch, Bearer Auth, Timeout)
         │
         ▼
[Foundation Layer]  -> Shared Types (api.ts, common.ts) & Constants
```

---

## 2. LUỒNG XỬ LÝ DỮ LIỆU 1 CHIỀU (UNIDIRECTIONAL DATA FLOW)

Mọi tương tác từ phía người dùng đều tuân thủ luồng dữ liệu một chiều nghiêm ngặt:

```
┌────────────────────────┐
│   App Router Page      │ (VD: src/app/(recruiter)/jobs/page.tsx)
└───────────┬────────────┘
            │ 1. Trích xuất UI State & Trigger Event
            ▼
┌────────────────────────┐
│   Feature Component    │ (VD: src/features/jobs/components/JobTable.tsx)
└───────────┬────────────┘
            │ 2. Gọi hàm Thao tác từ Hook
            ▼
┌────────────────────────┐
│   Custom React Hook    │ (VD: src/features/jobs/hooks/useJobs.ts)
└───────────┬────────────┘
            │ 3. Dispatch Async Request tới Service
            ▼
┌────────────────────────┐
│   Singleton Service    │ (VD: src/features/jobs/services/job.service.ts)
└───────────┬────────────┘
            │ 4. Mã hóa Dữ liệu & Gọi HttpClient
            ▼
┌────────────────────────┐
│   HttpClient Wrapper   │ (VD: src/lib/api/client.ts)
└───────────┬────────────┘
            │ 5. Đính kèm Token Header & Gửi Request
            ▼
┌────────────────────────┐
│  Backend RESTful API   │ (Server ASP.NET Core / Node.js)
└────────────────────────┘
```

---

## 3. MA TRẬN PHÂN QUYỀN VAI TRÒ (RBAC PERMISSION MATRIX)

Hệ thống triển khai mô hình Phân quyền dựa trên Vai trò (**Role-Based Access Control - RBAC**) bảo vệ bởi Middleware và Layout Isolation:

| Chức năng / Đô-men Route | Khách (Guest) | Nhà Tuyển Dụng (Recruiter) | Quản Trị Viên (Admin) |
| :--- | :---: | :---: | :---: |
| **Trang Đăng nhập (`/login`)** | ✅ Có thể vào | 🔄 Redir `/jobs` | 🔄 Redir `/dashboard` |
| **Quản lý tin tuyển dụng (`/jobs/*`)** | ❌ Chặn (401) | ✅ Toàn quyền | 🚫 Chặn bởi Middleware |
| **Xét duyệt ứng viên (`/applications`)** | ❌ Chặn (401) | ✅ Toàn quyền | 🚫 Chặn bởi Middleware |
| **Dashboard Thống kê (`/dashboard`)** | ❌ Chặn (401) | 🚫 Chặn bởi Middleware | ✅ Toàn quyền |
| **Quản lý người dùng (`/users`)** | ❌ Chặn (401) | 🚫 Chặn bởi Middleware | ✅ Toàn quyền (Khóa/Mở) |

---

## 4. CHECKLIST 5 BƯỚC CHUYỂN ĐỔI MOCK DATA SANG REST API BACKEND (ASP.NET CORE)

Khi triển khai Backend chính thức (ASP.NET Core / NestJS / Spring Boot), toàn bộ giao diện và Hook ở tầng trên **giữ nguyên 100% không đổi**. Bạn chỉ cần thực hiện 5 bước đơn giản tại tầng Infrastructure & Service:

### 📌 Bước 1: Cập nhật Địa chỉ API Base URL
Sửa file `.env.local` trỏ tới địa chỉ Backend ASP.NET Core:
```env
NEXT_PUBLIC_API_URL=https://api.tuyendung.com/v1
```

### 📌 Bước 2: Thay thế Mock Implementation trong Service
Trong từng file Service (VD: `src/features/jobs/services/job.service.ts`), thay thế khối `new Promise(setTimeout)` bằng `apiClient`:

```typescript
// Trước (Mock Data):
public async getJobs(): Promise<ApiResponse<JobItem[]>> {
  // TODO: Replace with REST API call
  return new Promise((resolve) => resolve(...));
}

// Sau (Thật - REST API):
public async getJobs(): Promise<ApiResponse<JobItem[]>> {
  return apiClient.get<JobItem[]>('/jobs');
}
```

### 📌 Bước 3: Đảm bảo Cấu trúc Response Backend đồng bộ API Standard
Backend ASP.NET Core trả về JSON chuẩn theo Interface `ApiResponse<T>` đã định nghĩa tại `src/types/api.ts`:
```json
{
  "success": true,
  "message": "Lấy danh sách thành công",
  "data": [...],
  "timestamp": "2026-07-22T15:52:00Z"
}
```

### 📌 Bước 4: Kiểm tra HTTP Bearer Interceptor
HttpClient (`src/lib/api/client.ts`) đã tích hợp sẵn cơ chế đọc Token từ `tokenStorage` và đính kèm Header:
```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
```
Đảm bảo Backend ASP.NET Core bật Middleware `[Authorize]` để xác thực.

### 📌 Bước 5: Cấu hình CORS trên Backend ASP.NET Core
Thêm origin Web Frontend trong `Program.cs` của ASP.NET Core:
```csharp
builder.Services.AddCors(options => {
    options.AddPolicy("AllowFrontend",
        policy => policy.WithOrigins("http://localhost:3000")
                        .AllowAnyHeader()
                        .AllowAnyMethod());
});
```

---

*Tài liệu thuyết minh này hoàn toàn sẵn sàng để chép vào Quyển Báo cáo Đồ án tốt nghiệp.*
