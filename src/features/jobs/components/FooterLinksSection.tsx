'use client';

import React from 'react';
import Link from 'next/link';

export const FooterLinksSection: React.FC = () => {
  const categories = [
    'Hành chính - Thư ký',
    'An ninh - Bảo vệ',
    'Thiết kế - Sáng tạo nghệ thuật',
    'Kiến trúc - Thiết kế nội ngoại thất',
    'Khách sạn - Nhà hàng - Du lịch',
  ];

  const locations = [
    'Toàn quốc',
    'Hà Nội',
    'TP.HCM',
    'An Giang',
    'Bà Rịa - Vũng Tàu',
  ];

  const newJobs = [
    'Production Leader / Shift Leader / Trưởng Ca Sản X...',
    'Nhân Viên Kinh Doanh - Không Yêu Cầu Kinh Nghiệ...',
    'Nhân Viên Nhà Hàng (Thu Ngân / Phục Vụ / Bếp) - ...',
    'Nhân Viên Kinh Doanh Thiết Bị Công Nghiệp - Thu ...',
    'Nhân Viên Bán Hàng Đi Làm Ngay',
  ];

  return (
    <section className="mt-16 pt-10 pb-6 border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Column 1: Việc làm theo nghề nghiệp */}
        <div className="space-y-3">
          <h3 className="font-extrabold text-gray-900 dark:text-white text-base">
            Việc làm theo nghề nghiệp
          </h3>
          <ul className="space-y-2 text-xs text-gray-600 dark:text-slate-400 font-medium">
            {categories.map((cat, i) => (
              <li key={i}>
                <Link
                  href={`/tim-viec?keyword=${encodeURIComponent(cat)}`}
                  className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors"
                >
                  {cat}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/tim-viec"
            className="inline-block text-xs font-bold text-pink-600 dark:text-pink-400 hover:underline pt-1"
          >
            Xem thêm ›
          </Link>
        </div>

        {/* Column 2: Việc làm theo Khu vực */}
        <div className="space-y-3">
          <h3 className="font-extrabold text-gray-900 dark:text-white text-base">
            Việc làm theo Khu vực
          </h3>
          <ul className="space-y-2 text-xs text-gray-600 dark:text-slate-400 font-medium">
            {locations.map((loc, i) => (
              <li key={i}>
                <Link
                  href={`/tim-viec?location=${encodeURIComponent(loc)}`}
                  className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors"
                >
                  {loc}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/tim-viec"
            className="inline-block text-xs font-bold text-pink-600 dark:text-pink-400 hover:underline pt-1"
          >
            Xem thêm ›
          </Link>
        </div>

        {/* Column 3: Việc làm mới */}
        <div className="space-y-3">
          <h3 className="font-extrabold text-gray-900 dark:text-white text-base">
            Việc làm mới
          </h3>
          <ul className="space-y-2 text-xs text-gray-600 dark:text-slate-400 font-medium">
            {newJobs.map((title, i) => (
              <li key={i} className="truncate">
                <Link
                  href="/tim-viec"
                  className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors truncate block"
                  title={title}
                >
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 4: Hỗ trợ & Liên hệ */}
        <div className="space-y-3">
          <h3 className="font-extrabold text-gray-900 dark:text-white text-base">
            Hỗ trợ &amp; Liên hệ
          </h3>
          <ul className="space-y-2 text-xs text-gray-600 dark:text-slate-400 font-medium">
            <li>
              <Link
                href="/lien-he"
                className="font-bold text-pink-600 dark:text-pink-400 hover:underline flex items-center gap-1.5"
              >
                <span>📬</span>
                <span>Trung tâm Liên hệ &amp; Góp ý</span>
              </Link>
            </li>
            <li>
              <a href="tel:02871092424" className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors flex items-center gap-1.5">
                <span>📞</span>
                <span>Hotline Ứng viên: (028) 7109 2424</span>
              </a>
            </li>
            <li>
              <a href="tel:02871082424" className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors flex items-center gap-1.5">
                <span>💼</span>
                <span>Hotline Tuyển dụng: (028) 7108 2424</span>
              </a>
            </li>
            <li>
              <a href="mailto:hotro@tuyendungviet.vn" className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors flex items-center gap-1.5">
                <span>✉️</span>
                <span>hotro@tuyendungviet.vn</span>
              </a>
            </li>
            <li>
              <Link href="/lien-he#faq" className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors">
                Câu hỏi thường gặp (FAQ)
              </Link>
            </li>
            <li>
              <Link
                href="/dieu-khoan"
                className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors flex items-center gap-1.5"
              >
                <span>📜</span>
                <span>Điều khoản sử dụng &amp; Bảo mật AI</span>
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
};
