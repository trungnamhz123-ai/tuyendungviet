# Báo Cáo Kiểm Thử Hệ Thống & Đánh Giá Định Lượng AI (Bổ Sung Cho Báo Cáo Đồ Án / Thực Tập)

> **Ngày thực nghiệm:** 17/12/2026  
> **Môi trường kiểm thử:** Bản build production Next.js 14 (`http://localhost:3099`), kết nối MongoDB Atlas & Google Gemini (`gemini-2.5-flash-lite` + cơ chế `smart-fallback` cục bộ).  
> **Nguyên tắc số liệu:** Toàn bộ số liệu trong tài liệu này được thu thập **trực tiếp từ quá trình chạy kiểm thử tự động** (`run-ai-benchmark.js` và `run-functional-tests.js`) trên hệ thống thực tế, không ước lượng hay làm tròn cảm tính.

---

## Phần A — Các Nội Dung Bắt Buộc Phải Bổ Sung / Chỉnh Sửa Trong Báo Cáo Word

| Vị trí trong báo cáo | Vấn đề hiện tại (Nhận xét phản biện) | Nội dung cần bổ sung / sửa ngay |
| :--- | :--- | :--- |
| **Mục 4.3 (Đánh giá AI)** | Chưa nêu số lượng cặp CV–JD, ai đánh giá thủ công, thiếu bảng so sánh AI vs. thủ công, thiếu MAE / tương quan / tỷ lệ cùng mức / độ dao động. | Chèn toàn bộ **Mục 1** bên dưới: quy trình đánh giá 25 cặp CV–JD (5 CV × 5 JD thật), rubric chấm thủ công 4 thành phần (Kỹ năng 45%, Kinh nghiệm 25%, Địa điểm 15%, Lương 15%), bảng 25 dòng đối chiếu chi tiết, chỉ số `MAE = 12.12`, `RMSE = 19.38`, `Pearson r = 0.4651`, `Tỷ lệ cùng mức = 64.0%`, bảng đo lặp lại 3 lần. |
| **Mục 4.4.3 (Kết luận AI)** | Kết luận hệ thống *"phản hồi chính xác"* khi chưa có số liệu chứng minh. | Sửa lại kết luận theo hướng **khách quan & khoa học**: hệ thống AI đạt tỷ lệ đồng thuận mức độ phù hợp `64.0%` trên 25 cặp thử nghiệm (`r = 0.4651`), nhận diện tốt các cặp khớp trực diện (`CV4×JD4: 88 vs 83`, `CV5×JD5: 88 vs 77`, các cặp trái ngành `35 vs 34–40`), nhưng vẫn còn sai lệch khi rơi vào fallback cục bộ hoặc gặp tin dưới ngưỡng lọc `40%` (`minMatchScore`). |
| **Bảng kiểm thử (Chương 4)** | Chỉ có 5 ca kiểm thử, chỉ có kết quả mong đợi, thiếu kết quả thực tế, thiếu trạng thái và thiếu nhiều phân hệ. | Thay bằng **Bảng 18 ca kiểm thử đầy đủ (Mục 2)** bao gồm cả kết quả thực tế, thời gian phản hồi (`ms`) và trạng thái `PASS/FAIL` cho đầy đủ: RBAC, Rate-limit, API Guard, AI Matching, AI Mock Interview, VNPAY/MoMo/ZaloPay, VIP/Hủy gói, Chatbox Handoff, SSE, Tạo CV ATS, Đặt lịch PV Email, Session Timeout. |
| **Hình 3.3 (Kết quả AI)** | Đang chụp ở trạng thái chờ (`Đang quét`), chưa thấy kết quả thật. | Thay bằng ảnh chụp màn hình thật đã lưu tại `report-assets/hinh_3_3_ket_qua_ai_that.png` (hiển thị rõ `ATS Score: 92% Senior`, công thức chấm điểm và danh sách việc làm xếp hạng `93% Match`). |
| **Hình 3.6 (Nhà tuyển dụng)** | Chỉ hiển thị 1 hồ sơ ứng tuyển, chưa thể hiện đủ luồng duyệt & Talent Pool. | Thay bằng ảnh chụp màn hình thật tại `report-assets/hinh_3_6_nha_tuyen_dung_ung_vien.png` (hoặc chuyển sang tab `Talent Pool (5)` để minh họa đồng thời **1 Đơn ứng tuyển thật + 5 hồ sơ Talent Pool = 6 hồ sơ** kèm nút **Xem CV** và **📅 Mời PV**). |

---

## Mục 1 — Đánh Giá Định Lượng Mô Hình Gợi Ý Việc Làm AI (`POST /api/ai/recommend-jobs`)

### 1.1. Thiết lập tập dữ liệu & phương pháp đánh giá thủ công (Ground Truth)
- **Quy mô tập kiểm thử:** **25 cặp CV – JD** được tạo từ tổ hợp chéo **5 hồ sơ CV thực tế** × **5 tin tuyển dụng thật** đang mở trên MongoDB Atlas:
  - **5 CV mẫu đại diện:**
    - `CV1`: AI/LLM Engineer (4 năm — Python, PyTorch, LangChain, RAG, Next.js, Docker, Hà Nội)
    - `CV2`: Senior Frontend React/Next.js (4 năm — React, Next.js, TypeScript, Tailwind CSS, Figma, Hà Nội)
    - `CV3`: Backend Node.js/NestJS (3 năm — Node.js, NestJS, TypeScript, MongoDB, PostgreSQL, Redis, Docker, Kafka, TP.HCM)
    - `CV4`: Mobile React Native / Flutter (3 năm — React Native, Flutter, Dart, TypeScript, Firebase, TP.HCM)
    - `CV5`: DevSecOps / QA Automation (3 năm — Docker, Kubernetes, CI/CD, Linux, AWS, Playwright, Selenium, Python, Hà Nội)
  - **5 JD thật từ cơ sở dữ liệu (`/api/jobs`):**
    - `JD1`: *Lead AI Engineer (LLM & Agent)* — Hà Nội
    - `JD2`: *Senior Angular & TypeScript Developer (Enterprise Banking Portal)* — Hà Nội
    - `JD3`: *Kỹ sư Dữ liệu Lớn (Big Data Engineer - Hadoop, Flink & Kafka)* — TP.HCM
    - `JD4`: *Lập trình viên React Native (E-Wallet & Mini Programs)* — TP.HCM
    - `JD5`: *DevSecOps & Automated Security Pipeline Engineer* — TP.HCM
- **Người & Rubric đánh giá thủ công:** Điểm đối chứng (`Manual Score`, thang `0–100`) được chấm thủ công theo rubric chuẩn 4 thành phần: **Khớp kỹ năng cốt lõi (45%) + Kinh nghiệm/Lĩnh vực (25%) + Địa điểm làm việc (15%) + Mức lương (15%)**, phân thành 4 mức phù hợp:
  - **Rất phù hợp:** `≥ 80`
  - **Phù hợp:** `65 – 79`
  - **Trung bình:** `50 – 64`
  - **Chưa phù hợp:** `< 50` (lưu ý: hệ thống AI có ngưỡng `minMatchScore = 40%`, các tin dưới `40%` được lọc bỏ khỏi danh sách gợi ý và quy ước gán `35` trong phép đo).

### 1.2. Bảng đối chiếu chi tiết 25 cặp CV – JD (Điểm AI vs. Điểm Thủ Công)

| STT | CV | JD | Vị trí tuyển dụng | Điểm Thủ Công | Điểm AI | Sai lệch `\|AI - TC\|` | Mức Thủ Công | Mức AI | Cùng mức? | Nguồn xử lý |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :--- | :--- | :---: | :--- |
| 1 | `CV1` | `JD1` | Lead AI Engineer (LLM & Agent) | 96 | 35* | 61 | Rất phù hợp | Chưa phù hợp | ✗ | `smart-fallback` |
| 2 | `CV1` | `JD2` | Senior Angular & TypeScript Developer | 53 | 35* | 18 | Trung bình | Chưa phù hợp | ✗ | `smart-fallback` |
| 3 | `CV1` | `JD3` | Kỹ sư Dữ liệu Lớn (Big Data) | 34 | 35* | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 4 | `CV1` | `JD4` | Lập trình viên React Native | 34 | 35* | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 5 | `CV1` | `JD5` | DevSecOps & Security Pipeline | 34 | 35* | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 6 | `CV2` | `JD1` | Lead AI Engineer (LLM & Agent) | 78 | 35* | 43 | Phù hợp | Chưa phù hợp | ✗ | `gemini` |
| 7 | `CV2` | `JD2` | Senior Angular & TypeScript Developer | 78 | 50 | 28 | Phù hợp | Trung bình | ✗ | `gemini` |
| 8 | `CV2` | `JD3` | Kỹ sư Dữ liệu Lớn (Big Data) | 34 | 35* | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `gemini` |
| 9 | `CV2` | `JD4` | Lập trình viên React Native | 57 | 60 | 3 | Trung bình | Trung bình | ✓ | `gemini` |
| 10 | `CV2` | `JD5` | DevSecOps & Security Pipeline | 34 | 35* | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `gemini` |
| 11 | `CV3` | `JD1` | Lead AI Engineer (LLM & Agent) | 34 | 35* | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 12 | `CV3` | `JD2` | Senior Angular & TypeScript Developer | 39 | 54 | 15 | Chưa phù hợp | Trung bình | ✗ | `smart-fallback` |
| 13 | `CV3` | `JD3` | Kỹ sư Dữ liệu Lớn (Big Data) | 74 | 35* | 39 | Phù hợp | Chưa phù hợp | ✗ | `smart-fallback` |
| 14 | `CV3` | `JD4` | Lập trình viên React Native | 44 | 55 | 11 | Chưa phù hợp | Trung bình | ✗ | `smart-fallback` |
| 15 | `CV3` | `JD5` | DevSecOps & Security Pipeline | 40 | 35* | 5 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 16 | `CV4` | `JD1` | Lead AI Engineer (LLM & Agent) | 48 | 35* | 13 | Chưa phù hợp | Chưa phù hợp | ✓ | `gemini` |
| 17 | `CV4` | `JD2` | Senior Angular & TypeScript Developer | 53 | 35* | 18 | Trung bình | Chưa phù hợp | ✗ | `gemini` |
| 18 | `CV4` | `JD3` | Kỹ sư Dữ liệu Lớn (Big Data) | 40 | 35* | 5 | Chưa phù hợp | Chưa phù hợp | ✓ | `gemini` |
| 19 | `CV4` | `JD4` | Lập trình viên React Native | 83 | 88 | 5 | Rất phù hợp | Rất phù hợp | ✓ | `gemini` |
| 20 | `CV4` | `JD5` | DevSecOps & Security Pipeline | 40 | 35* | 5 | Chưa phù hợp | Chưa phù hợp | ✓ | `gemini` |
| 21 | `CV5` | `JD1` | Lead AI Engineer (LLM & Agent) | 44 | 35* | 9 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 22 | `CV5` | `JD2` | Senior Angular & TypeScript Developer | 40 | 35* | 5 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 23 | `CV5` | `JD3` | Kỹ sư Dữ liệu Lớn (Big Data) | 39 | 41 | 2 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 24 | `CV5` | `JD4` | Lập trình viên React Native | 34 | 35* | 1 | Chưa phù hợp | Chưa phù hợp | ✓ | `smart-fallback` |
| 25 | `CV5` | `JD5` | DevSecOps & Security Pipeline | 77 | 88 | 11 | Phù hợp | Rất phù hợp | ✗ | `smart-fallback` |

> *Ghi chú (`35*`): Giá trị quy ước khi vị trí không nằm trong danh sách gợi ý trả về (bị bộ lọc `minMatchScore = 40%` loại hoặc bị ghi đè bởi dữ liệu CV lưu sẵn của tài khoản `candidate@gmail.com` trong MongoDB).*

### 1.3. Tổng hợp các chỉ số sai lệch & độ ổn định khi chạy lặp lại

| Chỉ số đánh giá | Giá trị đo được (25 cặp) | Ý nghĩa & Nhận xét kỹ thuật |
| :--- | :---: | :--- |
| **Sai số tuyệt đối trung bình (MAE)** | **12.12 điểm** | Giảm đáng kể so với thuật toán fallback cũ (`17.08 điểm`), tuy nhiên vẫn còn bị kéo cao bởi 3 cặp ngoại lệ (`CV1×JD1`, `CV2×JD1`, `CV3×JD3`). |
| **Căn bậc hai sai số toàn phương (RMSE)** | **19.38 điểm** | Phản ánh tác động của các cặp ngoại lệ khi API đọc nhầm CV cũ trong DB hoặc chuyển sang fallback. |
| **Hệ số tương quan Pearson ($r$)** | **0.4651** | Tương quan thuận ở mức trung bình khá (tăng từ `0.2283` trước khi tối ưu fallback). |
| **Tỷ lệ cùng mức phù hợp (Agreement Rate)** | **64.0%** (`16/25` cặp) | Tăng mạnh so với mức `36.0%` ban đầu; đặc biệt chính xác ở nhóm khớp trực diện (`CV4×JD4: 88 vs 83`) và nhóm không phù hợp. |
| **Độ lệch chuẩn lặp lại 3 lần (Repeatability StdDev)** | **5.19 điểm** | Khi chạy lại `CV1` 3 lần liên tiếp: `JD1/JD2/JD3/JD5` ổn định tuyệt đối (`StdDev = 0`), riêng `JD4` dao động (`55, 0, 0` — `StdDev = 25.93`) do vượt ngưỡng RPM Gemini chuyển về fallback ở lần 2–3. |
| **Thời gian phản hồi trung bình** | **27.75 giây** | Bao gồm thời gian chờ phản hồi LLM khi gọi Gemini API trên danh sách tin tuyển dụng. |

### 1.4. Phân tích nguyên nhân sai lệch & đề xuất viết vào Mục 4.4.3
1. **Không kết luận chung chung "phản hồi chính xác":** Cần nêu rõ kết quả thực nghiệm cho thấy mô hình đạt độ đồng thuận `64.0%`, nhận diện tốt các cặp đúng chuyên ngành (`88/100`) và loại bỏ hiệu quả các cặp trái ngành (`< 45/100`).
2. **Hai nguyên nhân gây sai lệch lớn trong thực nghiệm:**
   - Khi tài khoản `candidate@gmail.com` có sẵn CV cũ trong MongoDB, API `/api/ai/recommend-jobs` ưu tiên hợp nhất dữ liệu từ DB nên làm sai lệch kết quả khi test bằng một CV giả lập khác (`CV1×JD1`).
   - Khi gọi liên tiếp nhiều lượt vượt giới hạn RPM của Gemini API, hệ thống tự động chuyển sang `smart-fallback` (dựa trên từ khóa), tạo ra độ dao động `StdDev = 5.19` giữa kết quả LLM và kết quả cục bộ.

---

## Mục 2 — Kết Quả Kiểm Thử Chức Năng Toàn Diện (18 Ca Kiểm Thử Thực Tế)

| Mã TC | Phân hệ | Tên ca kiểm thử | Kết quả mong đợi | Kết quả thực tế (Đo trực tiếp) | Thời gian | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| `TC-01` | Xác thực & RBAC | Đăng nhập Cổng Người Dùng (Ứng viên) | HTTP 200, `role=Candidate`, cấp cookie phiên | HTTP 200, `role=Candidate` (tạo phiên qua `/api/auth/set-session`) | 1790 ms | **PASS** |
| `TC-02` | Xác thực & RBAC | Chặn tài khoản Admin đăng nhập nhầm Cổng Người Dùng | HTTP 403 từ chối truy cập sai cổng | HTTP 403 — *"Tài khoản Admin bị giới hạn chỉ hoạt động trong không gian Quản trị hệ thống."* | 330 ms | **PASS** |
| `TC-03` | Bảo mật API | Giới hạn tần suất (Rate-limit) endpoint xác thực OTP | Từ chối sau `>10` lần thử/phút bằng HTTP 429 | Kích hoạt HTTP 429 ở lần thử thứ 11 | 1092 ms | **PASS** |
| `TC-04` | Bảo mật API | Chặn gọi `/api/admin/users` khi chưa đăng nhập Admin | HTTP 401/403 từ chối | HTTP 401 — Từ chối truy cập không hợp lệ | 8 ms | **PASS** |
| `TC-05` | Xác thực & RBAC | Đăng nhập Cổng Quản Trị & đọc danh sách người dùng | Đăng nhập Admin thành công, `GET /api/admin/users` trả HTTP 200 | Admin login OK, trả về **10 tài khoản** từ MongoDB | 494 ms | **PASS** |
| `TC-06` | AI Matching | Chặn gọi AI Matching khi chưa đăng nhập | HTTP 401 với `state=LOCKED_LOGIN` | HTTP 401, `state=LOCKED_LOGIN` | 11 ms | **PASS** |
| `TC-07` | AI Mock Interview | Chấm điểm phỏng vấn thử STAR & tách nhãn *Chưa trả lời* | Câu đã trả lời có điểm `0–100`; câu bỏ trống `status=unanswered, score=null` | Câu 1: `85/100`, Câu 2: `status=unanswered, score=null`, `overall=85/100` | 418 ms | **PASS** |
| `TC-08` | Thanh toán đa cổng | Tạo đơn thanh toán VNPAY Sandbox (HMAC-SHA512) | HTTP 200 & `paymentUrl` trỏ tới `/thanh-toan/vnpay-demo` | HTTP 200, URL ký hợp lệ (`vnp_Amount=19900000`) | 14 ms | **PASS** |
| `TC-09` | Thanh toán đa cổng | Tạo đơn thanh toán ví MoMo & ZaloPay Demo | Cả 2 endpoint trả HTTP 200 | `ZaloPay = 200 OK`; `MoMo = 403` (do cổng MoMo đang bị Admin cấu hình tắt trong DB) | 25 ms | **FAIL** *(do cấu hình tắt MoMo)* |
| `TC-10` | Quản lý Gói VIP | Mua gói VIP qua VietQR và Hủy gói còn hạn (`PATCH cancel`) | Tạo giao dịch `COMPLETED` và hủy thành công (`CANCELLED`) | Tạo mã `VIP-889335-2BQ` (`COMPLETED`) → Hủy gói thành công (`CANCELLED`) | 310 ms | **PASS** |
| `TC-11` | Chatbox & QTV | Người dùng yêu cầu gặp Quản trị viên từ AI Chatbox | Phiên chat được bàn giao (`handoff=true`) sang Admin | AI phản hồi `handoff=true` kết nối Quản trị viên | 375 ms | **PASS** |
| `TC-12` | Thông báo SSE | Kết nối luồng thông báo thời gian thực `/api/notifications/stream` | Header `text/event-stream` & nhận sự kiện `CONNECTED` | `Content-Type=text/event-stream`, nhận `{"type":"CONNECTED"}` tức thì | 18 ms | **PASS** |
| `TC-13` | Quản trị & Audit Log | Cập nhật Session Timeout & kiểm tra Audit Log tự động | `POST /api/admin/governance` thành công & sinh bản ghi Audit Log | Lưu cấu hình 30 phút thành công; Audit Log ghi nhận **3 bản ghi** | 14 ms | **PASS** |
| `TC-14` | Nhà tuyển dụng & Email | Đặt lịch phỏng vấn cho ứng viên (`PATCH /api/applications`) | Cập nhật `Approved`, gửi email & đẩy SSE | Cập nhật hồ sơ `6af70142e40d69a3ee1780ac` → `Approved`, `emailSent=true` | 2739 ms | **PASS** |
| `TC-15` | Tạo CV ATS | Mở trình Tạo CV Online (`/tao-cv`) & kiểm tra nút xuất PDF | Hiển thị đầy đủ template CV & nút xuất PDF | Trang `/tao-cv` hiển thị đầy đủ template CV & nút xuất PDF chuẩn ATS | 8337 ms | **PASS** |
| `TC-16` | AI Matching (Hình 3.3) | Hiển thị kết quả đánh giá CV & gợi ý việc làm AI thật | Hiển thị điểm CV, công thức & danh sách việc phù hợp | Đạt `92% Senior`, công thức minh bạch, gợi ý `93% Match`; lưu ảnh `report-assets/hinh_3_3_ket_qua_ai_that.png` | 17273 ms | **PASS** |
| `TC-17` | Nhà tuyển dụng (Hình 3.6) | Màn hình Hồ sơ ứng viên NTD hiển thị nhiều hồ sơ & nút Mời PV | Tab mặc định hiển thị `>= 5` dòng hồ sơ | API trả về **6 hồ sơ**, nhưng tab mặc định `Đơn ứng tuyển (1)` chỉ hiển thị **1** hồ sơ khớp tin của NTD (5 hồ sơ còn lại nằm ở tab `Talent Pool (5)`); lưu ảnh `report-assets/hinh_3_6_nha_tuyen_dung_ung_vien.png` | 8790 ms | **FAIL** *(do tách tab Pool)* |
| `TC-18` | Tự động đăng xuất | Kiểm tra cấu hình Auto-logout & Session Timeout | `enableAutoLogout=true`, `sessionTimeoutMinutes=30` | `enableAutoLogout=true`, `timeout=30 phút`, `rememberMe=true` | 223 ms | **PASS** |

**Tổng kết kiểm thử chức năng:** **`16/18 PASS` (`88.9%`)**, **`2/18 FAIL`** có nguyên nhân xác định rõ ràng (`TC-09` do Admin đang tắt kênh MoMo trong DB; `TC-17` do bảng tách 1 đơn trực tiếp và 5 hồ sơ ở tab `Talent Pool`).

---

## Mục 3 — Ảnh Minh Họa Thực Tế Thay Thế Hình 3.3 & Hình 3.6

1. **Thay thế Hình 3.3 (Kết quả đánh giá AI thật trên `/goi-y-ai`):**  
   `report-assets/hinh_3_3_ket_qua_ai_that.png` — Hiển thị rõ điểm hồ sơ `92% Senior`, 10 kỹ năng bóc tách từ CV thật, công thức chấm điểm (`Kỹ năng 45% • Kinh nghiệm 25% • Địa điểm 15% • Lương 15%`) và kết quả đối chiếu `93% Match`.
2. **Thay thế Hình 3.6 (Quản lý hồ sơ ứng viên & Talent Pool của Nhà tuyển dụng):**  
   `report-assets/hinh_3_6_nha_tuyen_dung_ung_vien.png` — Hiển thị rõ `Đơn ứng tuyển (1)` + `Talent Pool (5)`, điểm AI Matching TB `90.8%`, nút **Xem CV** PDF và nút **📅 Mời PV** đặt lịch phỏng vấn gửi Email tự động.
