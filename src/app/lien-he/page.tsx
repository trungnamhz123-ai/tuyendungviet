'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { BrandLogo, ThemeToggle } from '@/components/common';
import { PublicNavLinks } from '@/components/layout/PublicNavLinks';
import { UserAccountMenu } from '@/components/layout/UserAccountMenu';
import { authStorage } from '@/core/storage/auth.storage';
import { User } from '@/types/common';

interface ContactFormData {
  fullName: string;
  email: string;
  phone: string;
  category: string;
  subject: string;
  message: string;
}

const FAQS = [
  {
    q: 'Ứng viên tìm việc trên nền tảng có phải trả phí không?',
    a: 'Hoàn toàn KHÔNG. Mọi tính năng từ tạo CV chuyên nghiệp, ứng tuyển việc làm trực tiếp đến nhận gợi ý việc làm thông minh bằng AI đều miễn phí 100% dành cho người tìm việc.',
  },
  {
    q: 'Doanh nghiệp mất bao lâu để được duyệt tin tuyển dụng?',
    a: 'Hệ thống áp dụng cơ chế tự động sàng lọc nội dung bằng AI kết hợp kiểm duyệt viên. Tin đăng hợp lệ sẽ được phê duyệt và hiển thị công khai trong vòng 5 - 15 phút.',
  },
  {
    q: 'Tôi có thể liên hệ trực tiếp với chuyên viên tư vấn bằng cách nào?',
    a: 'Bạn có thể gọi trực tiếp đến Hotline HCM: (028) 7109 2424 / HN: (024) 7309 2424 (cho Người tìm việc) hoặc HCM: (028) 7108 2424 / HN: (024) 7308 2424 (cho Doanh nghiệp) trong khung giờ từ 08:00 - 18:00 các ngày làm việc.',
  },
  {
    q: 'Làm thế nào để ứng tuyển công việc từ ứng dụng di động?',
    a: 'Bạn có thể bấm vào nút "Tải về App Di Động (PWA)" trên thanh công cụ hoặc cài đặt trực tiếp từ trình duyệt điện thoại để nhận thông báo và ứng tuyển một chạm.',
  },
];

export default function LienHePage() {
  const [user, setUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<ContactFormData>({
    fullName: '',
    email: '',
    phone: '',
    category: 'candidate_support',
    subject: '',
    message: '',
  });

  const [loading, setLoading] = useState(false);
  const [successTicket, setSuccessTicket] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  useEffect(() => {
    const currentUser = authStorage.getUser();
    setUser(currentUser);
    if (currentUser) {
      setFormData((prev) => ({
        ...prev,
        fullName: currentUser.name || (currentUser.email ? currentUser.email.split('@')[0] : ''),
        email: currentUser.email || '',
      }));
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMsg) setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.email.trim() || !formData.message.trim()) {
      setErrorMsg('Vui lòng điền đầy đủ Họ và tên, Email và Nội dung tin nhắn.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (data.success) {
        setSuccessTicket(data.data?.ticketId || 'TDV-2026');
        setFormData({
          fullName: user?.name || (user?.email ? user.email.split('@')[0] : ''),
          email: user?.email || '',
          phone: '',
          category: 'candidate_support',
          subject: '',
          message: '',
        });
      } else {
        setErrorMsg(data.message || 'Không thể gửi biểu mẫu. Vui lòng thử lại sau.');
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ. Vui lòng kiểm tra đường truyền và thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 font-sans text-gray-900 dark:text-slate-100 transition-colors duration-200">
      {/* ── TOP NAVIGATION ── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <BrandLogo variant="candidate" subtitle="Trung Tâm Hỗ Trợ" />

            <PublicNavLinks />
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle showLabel={false} />
            <UserAccountMenu
              loginRedirectPath="/lien-he"
              userOverride={user}
              onLogoutComplete={() => setUser(null)}
            />
          </div>
        </div>

        {/* ── ROW 2 CHO MOBILE/TABLET: Thanh điều hướng Trang Chủ / Việc Làm AI / Công Ty / Liên Hệ ── */}
        <div className="xl:hidden px-3 pb-2 pt-0.5 border-t border-gray-100/70 dark:border-slate-800/70 flex items-center justify-center">
          <PublicNavLinks mobileVariant />
        </div>
      </nav>

      {/* ── HERO BANNER ── */}
      <section className="pt-28 pb-16 bg-gradient-to-b from-blue-50/70 via-indigo-50/30 to-transparent dark:from-slate-900/80 dark:via-slate-950 dark:to-slate-950 border-b border-gray-100 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100 dark:bg-blue-950/70 border border-blue-200 dark:border-rose-600/60 text-pink-700 dark:text-blue-300 text-xs font-bold">
            <span className="inline-block w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
            Đồng Hành Cùng Sự Nghiệp Của Bạn 24/7
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tight">
            Liên Hệ Với Chúng Tôi
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-gray-600 dark:text-slate-400 leading-relaxed font-normal">
            Chúng tôi luôn lắng nghe mọi câu hỏi, ý kiến đóng góp và sẵn sàng tư vấn giải pháp tuyển dụng hoặc tìm việc làm tối ưu nhất dành cho bạn.
          </p>
        </div>
      </section>

      {/* ── QUICK CONTACT CARDS (3 COLUMNS) ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Hotline */}
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-sm hover:shadow-2xl transition-all group hover-lift shine-card">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center text-white text-xl mb-5 shadow-md shadow-blue-500/20 group-hover:scale-110 group-hover:rotate-6 transition-transform">
              📞
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-2">Đường Dây Nóng</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mb-4 leading-relaxed">
              Hỗ trợ ứng viên và doanh nghiệp xuyên suốt từ Thứ 2 đến Thứ 7.
            </p>
            <div className="space-y-2 text-xs font-bold">
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 flex items-center justify-between tap-press">
                <span className="text-gray-600 dark:text-slate-400">Ứng viên HCM:</span>
                <a href="tel:02871092424" className="text-pink-600 dark:text-pink-400 hover:underline">
                  (028) 7109 2424
                </a>
              </div>
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 flex items-center justify-between tap-press">
                <span className="text-gray-600 dark:text-slate-400">Tuyển dụng HCM:</span>
                <a href="tel:02871082424" className="text-pink-600 dark:text-pink-400 hover:underline">
                  (028) 7108 2424
                </a>
              </div>
            </div>
          </div>

          {/* Card 2: Email hỗ trợ */}
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-sm hover:shadow-2xl transition-all group hover-lift shine-card">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-rose-500 flex items-center justify-center text-white text-xl mb-5 shadow-md shadow-purple-500/20 group-hover:scale-110 group-hover:rotate-6 transition-transform">
              ✉️
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-2">Hộp Thư Điện Tử</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mb-4 leading-relaxed">
              Gửi thắc mắc hoặc tài liệu hồ sơ, phản hồi cam kết trong 2-4 giờ.
            </p>
            <div className="space-y-2 text-xs font-bold">
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 flex items-center justify-between tap-press">
                <span className="text-gray-600 dark:text-slate-400">Hỗ trợ Ứng viên:</span>
                <a href="mailto:hotro@tuyendungviet.vn" className="text-rose-600 dark:text-purple-400 hover:underline truncate max-w-[140px]">
                  hotro@tuyendungviet.vn
                </a>
              </div>
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 flex items-center justify-between tap-press">
                <span className="text-gray-600 dark:text-slate-400">Doanh nghiệp:</span>
                <a href="mailto:doanhnghiep@tuyendungviet.vn" className="text-rose-600 dark:text-purple-400 hover:underline truncate max-w-[140px]">
                  doanhnghiep@tuyendungviet.vn
                </a>
              </div>
            </div>
          </div>

          {/* Card 3: Trụ sở chính */}
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-sm hover:shadow-2xl transition-all group hover-lift shine-card">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-xl mb-5 shadow-md shadow-emerald-500/20 group-hover:scale-110 group-hover:rotate-6 transition-transform">
              🏢
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-2">Trụ Sở &amp; Chi Nhánh</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mb-4 leading-relaxed">
              Mạng lưới văn phòng tư vấn tại 3 miền Bắc - Trung - Nam.
            </p>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <p className="font-bold text-gray-800 dark:text-slate-200">Trụ sở Hà Nội:</p>
                <p className="text-gray-500 dark:text-slate-400 text-[11px] truncate">
                  Số 18 Phạm Hùng, Mỹ Đình, Nam Từ Liêm
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/60">
                <p className="font-bold text-gray-800 dark:text-slate-200">Văn phòng TP.HCM:</p>
                <p className="text-gray-500 dark:text-slate-400 text-[11px] truncate">
                  123 Nguyễn Thị Minh Khai, Quận 3, TP.HCM
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── MAIN CONTENT: CONTACT FORM + OFFICES INFO ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* Left Form (7 Cols) */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm relative">
            <div className="mb-6 space-y-2">
              <h2 className="text-2xl font-black text-gray-900 dark:text-white">
                Gửi Tin Nhắn Cho Đội Ngũ Tuyển Dụng Việt
              </h2>
              <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
                Vui lòng điền thông tin chi tiết vào biểu mẫu bên dưới. Chuyên viên quản lý khu vực sẽ tiếp nhận và phản hồi nhanh chóng qua Email hoặc Điện thoại.
              </p>
            </div>

            {/* Success Notification Alert */}
            {successTicket && (
              <div className="mb-6 p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200 space-y-3">
                <div className="flex items-center gap-2.5 font-bold text-sm">
                  <span className="text-xl">🎉</span>
                  <span>Gửi yêu cầu liên hệ thành công!</span>
                </div>
                <p className="text-xs leading-relaxed">
                  Mã tiếp nhận của bạn là: <strong className="font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-700">{successTicket}</strong>. Chúng tôi đã gửi email xác nhận và sẽ phản hồi sớm nhất.
                </p>
                <button
                  onClick={() => setSuccessTicket(null)}
                  className="text-xs font-bold text-emerald-700 dark:text-emerald-400 underline hover:no-underline"
                >
                  Gửi thêm nội dung khác →
                </button>
              </div>
            )}

            {/* Error Notification Alert */}
            {errorMsg && (
              <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-rose-800 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                <span>⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Họ và tên */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Ví dụ: Nguyễn Văn An"
                    required
                    className="w-full px-4 py-2.5 text-xs rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400 text-gray-900 dark:text-slate-100 transition-all"
                  />
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                    Email liên hệ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="email@example.com"
                    required
                    className="w-full px-4 py-2.5 text-xs rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400 text-gray-900 dark:text-slate-100 transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Số điện thoại */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="0988 123 456"
                    className="w-full px-4 py-2.5 text-xs rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400 text-gray-900 dark:text-slate-100 transition-all"
                  />
                </div>

                {/* Mục đích liên hệ */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                    Chủ đề cần hỗ trợ <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 text-xs rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400 text-gray-900 dark:text-slate-100 transition-all"
                  >
                    <option value="candidate_support">Tư vấn tìm việc &amp; Hỗ trợ CV</option>
                    <option value="recruiter_service">Doanh nghiệp đăng ký tuyển dụng</option>
                    <option value="technical_bug">Báo cáo sự cố kỹ thuật / Tính năng</option>
                    <option value="partnership">Hợp tác đối tác &amp; Truyền thông</option>
                    <option value="other">Ý kiến đóng góp khác</option>
                  </select>
                </div>
              </div>

              {/* Tiêu đề */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                  Tiêu đề yêu cầu
                </label>
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="Ví dụ: Cần tư vấn gói đăng tin tuyển dụng vị trí Lập trình viên AI"
                  className="w-full px-4 py-2.5 text-xs rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400 text-gray-900 dark:text-slate-100 transition-all"
                />
              </div>

              {/* Nội dung */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                  Nội dung chi tiết <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="message"
                  rows={4}
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Vui lòng mô tả chi tiết yêu cầu, câu hỏi hoặc vấn đề bạn gặp phải..."
                  required
                  className="w-full px-4 py-2.5 text-xs rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400 text-gray-900 dark:text-slate-100 transition-all resize-y"
                />
              </div>

              {/* Nút gửi */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 disabled:opacity-60 text-white font-extrabold text-xs rounded-xl shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    <span>Đang gửi thông tin liên hệ...</span>
                  </>
                ) : (
                  <>
                    <span>Gửi Tin Nhắn Ngay</span>
                    <span>→</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right Info (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Giờ làm việc & Cam kết hỗ trợ */}
            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-sm space-y-4">
              <h3 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                <span>⏰</span>
                <span>Khung Giờ Phục Vụ Trực Tiếp</span>
              </h3>
              
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-slate-400">Thứ Hai – Thứ Sáu</span>
                  <span className="font-bold text-gray-800 dark:text-slate-200">08:00 – 18:00</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-slate-400">Thứ Bảy</span>
                  <span className="font-bold text-gray-800 dark:text-slate-200">08:00 – 12:00</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-500 dark:text-slate-400">Chủ Nhật &amp; Ngày Lễ</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">Hỗ trợ khẩn cấp qua Email</span>
                </div>
              </div>

              <div className="p-3 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-100 dark:border-rose-800/50 rounded-2xl text-xs text-rose-700 dark:text-blue-300 flex items-start gap-2.5">
                <span className="text-base leading-none">🛡️</span>
                <span className="leading-relaxed">
                  Hệ thống cam kết bảo mật tuyệt đối dữ liệu liên hệ và không chia sẻ cho bên thứ ba vì mục đích tiếp thị ngoài mong muốn.
                </span>
              </div>
            </div>

            {/* Chi nhánh văn phòng */}
            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-sm space-y-4">
              <h3 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                <span>📍</span>
                <span>Bản Đồ Mạng Lưới Văn Phòng</span>
              </h3>

              <div className="space-y-3 text-xs">
                {/* Chi nhánh 1 */}
                <div className="p-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                  <p className="font-black text-gray-900 dark:text-slate-100 text-xs">Trụ sở Công nghệ Hà Nội</p>
                  <p className="text-gray-500 dark:text-slate-400 text-[11px] mt-0.5">
                    Số 18 Phạm Hùng, Phường Mỹ Đình, Nam Từ Liêm, Hà Nội
                  </p>
                  <p className="text-[11px] text-pink-600 dark:text-pink-400 font-semibold mt-1">
                    Điện thoại: (024) 7309 2424
                  </p>
                </div>

                {/* Chi nhánh 2 */}
                <div className="p-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                  <p className="font-black text-gray-900 dark:text-slate-100 text-xs">Văn phòng Phát triển TP.HCM</p>
                  <p className="text-gray-500 dark:text-slate-400 text-[11px] mt-0.5">
                    Tòa nhà TechHub, 123 Nguyễn Thị Minh Khai, Quận 3, TP.HCM
                  </p>
                  <p className="text-[11px] text-rose-600 dark:text-purple-400 font-semibold mt-1">
                    Điện thoại: (028) 7109 2424
                  </p>
                </div>

                {/* Chi nhánh 3 */}
                <div className="p-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                  <p className="font-black text-gray-900 dark:text-slate-100 text-xs">Văn phòng Vùng Đà Nẵng</p>
                  <p className="text-gray-500 dark:text-slate-400 text-[11px] mt-0.5">
                    456 Đường 2 Tháng 9, Quận Hải Châu, TP. Đà Nẵng
                  </p>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                    Điện thoại: (0236) 7109 2424
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ── FAQ SECTION ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm">
          <div className="text-center max-w-xl mx-auto mb-8 space-y-2">
            <h3 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">
              Câu Hỏi Thường Gặp (FAQ)
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Giải đáp nhanh các vấn đề ứng viên và nhà tuyển dụng thường xuyên quan tâm.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div
                  key={idx}
                  className="border border-gray-100 dark:border-slate-800 rounded-2xl overflow-hidden transition-all bg-gray-50/50 dark:bg-slate-800/30"
                >
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : idx)}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 font-bold text-xs sm:text-sm text-gray-800 dark:text-slate-200 hover:text-pink-600 dark:hover:text-pink-400 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <span className="text-base text-gray-400 transition-transform duration-200">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-gray-600 dark:text-slate-400 leading-relaxed border-t border-gray-100/60 dark:border-slate-800/60 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 py-8 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center text-white font-bold text-xs">
              VN
            </div>
            <span className="text-sm font-semibold text-gray-700 dark:text-slate-300">
              Tuyển Dụng Việt Platform
            </span>
          </div>

          <p className="text-xs text-gray-400 dark:text-slate-500">
            © 2026 Hệ thống Tìm việc &amp; Tuyển dụng Đa nền tảng AI. All rights reserved.
          </p>

          <div className="flex items-center gap-4 text-xs font-semibold text-gray-500 dark:text-slate-400">
            <Link href="/tim-viec" className="hover:text-pink-600 dark:hover:text-pink-400">
              Tìm việc làm
            </Link>
            <Link href="/tuyen-dung" className="hover:text-pink-600 dark:hover:text-pink-400">
              Nhà tuyển dụng
            </Link>
            <Link href="/lien-he" className="text-pink-600 dark:text-pink-400">
              Liên hệ
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
