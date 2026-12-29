'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export const HotlineBannerSection: React.FC = () => {
  const [modalType, setModalType] = useState<'candidate' | 'recruiter' | null>(null);

  return (
    <section className="my-12 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm transition-all">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative">
        {/* Middle Vertical Divider Line (Visible on MD screens and above) */}
        <div className="hidden md:block absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-px bg-gray-200 dark:bg-slate-800" />

        {/* ── LEFT COLUMN: Hotline cho Người tìm việc ── */}
        <div className="flex flex-col items-center justify-between text-center space-y-5 px-2 sm:px-6">
          <h3 className="text-xl sm:text-2xl font-black text-indigo-950 dark:text-indigo-300 tracking-tight">
            Hotline cho Người tìm việc
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 w-full">
            {/* Hotline Miền Nam */}
            <div className="flex flex-col items-center justify-center">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-purple-400 mb-1">
                <svg className="w-4 h-4 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
                </svg>
                <span>Hotline hỗ trợ miền Nam</span>
              </div>
              <a
                href="tel:02871092424"
                className="text-base sm:text-lg font-black text-indigo-950 dark:text-indigo-200 hover:text-rose-600 transition-colors"
              >
                HCM: (028) 7109 2424
              </a>
            </div>

            {/* Hotline Miền Bắc */}
            <div className="flex flex-col items-center justify-center">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-purple-400 mb-1">
                <svg className="w-4 h-4 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
                </svg>
                <span>Hotline hỗ trợ miền Bắc</span>
              </div>
              <a
                href="tel:02473092424"
                className="text-base sm:text-lg font-black text-indigo-950 dark:text-indigo-200 hover:text-rose-600 transition-colors"
              >
                HN: (024) 7309 2424
              </a>
            </div>
          </div>

          {/* Action Button: Tư vấn cho Người tìm việc */}
          <button
            onClick={() => setModalType('candidate')}
            className="px-6 py-2.5 bg-white dark:bg-slate-900 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-indigo-950 dark:text-indigo-300 font-extrabold text-xs rounded-xl border border-indigo-950/40 dark:border-rose-300/40 transition-all shadow-sm hover:border-purple-600"
          >
            Tư vấn cho Người tìm việc
          </button>
        </div>

        {/* ── RIGHT COLUMN: Hotline cho Nhà tuyển dụng ── */}
        <div className="flex flex-col items-center justify-between text-center space-y-5 px-2 sm:px-6 pt-6 md:pt-0 border-t md:border-t-0 border-gray-100 dark:border-slate-800">
          <h3 className="text-xl sm:text-2xl font-black text-pink-600 dark:text-pink-400 tracking-tight">
            Hotline cho Nhà tuyển dụng
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 w-full">
            {/* Hotline Miền Nam */}
            <div className="flex flex-col items-center justify-center">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-pink-500 dark:text-pink-400 mb-1">
                <svg className="w-4 h-4 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
                </svg>
                <span>Hotline hỗ trợ miền Nam</span>
              </div>
              <a
                href="tel:02871082424"
                className="text-base sm:text-lg font-black text-pink-500 dark:text-blue-300 hover:text-pink-600 transition-colors"
              >
                HCM: (028) 7108 2424
              </a>
            </div>

            {/* Hotline Miền Bắc */}
            <div className="flex flex-col items-center justify-center">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-pink-500 dark:text-pink-400 mb-1">
                <svg className="w-4 h-4 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
                </svg>
                <span>Hotline hỗ trợ miền Bắc</span>
              </div>
              <a
                href="tel:02473082424"
                className="text-base sm:text-lg font-black text-pink-500 dark:text-blue-300 hover:text-pink-600 transition-colors"
              >
                HN: (024) 7308 2424
              </a>
            </div>
          </div>

          {/* Action Button: Tư vấn cho Nhà tuyển dụng */}
          <button
            onClick={() => setModalType('recruiter')}
            className="px-6 py-2.5 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-pink-500 dark:text-pink-400 font-extrabold text-xs rounded-xl border border-pink-400/60 dark:border-pink-300/60 transition-all shadow-sm hover:border-pink-500"
          >
            Tư vấn cho Nhà tuyển dụng
          </button>
        </div>
      </div>

      {/* Hotline Support Modal */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 sm:p-8 border border-gray-100 dark:border-slate-800 shadow-2xl space-y-4 animate-scaleUp text-center">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl mx-auto shadow-md ${modalType === 'candidate' ? 'bg-gradient-to-br from-rose-500 to-rose-600' : 'bg-gradient-to-br from-pink-400 to-cyan-600'
              }`}>
              🎧
            </div>

            <h3 className="text-xl font-extrabold text-gray-900 dark:text-white">
              {modalType === 'candidate' ? 'Tư Vấn Hỗ Trợ Ứng Viên 24/7' : 'Tư Vấn Dịch Vụ Tuyển Dụng'}
            </h3>

            <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
              {modalType === 'candidate'
                ? 'Đội ngũ chuyên viên hỗ trợ tạo CV, ứng tuyển công việc và giải đáp mọi thắc mắc pháp lý lao động hoàn toàn miễn phí.'
                : 'Đội ngũ chuyên viên tư vấn các gói dịch vụ đăng tin hot, tìm kiếm hồ sơ ứng viên chất lượng và giải pháp thương hiệu tuyển dụng.'}
            </p>

            <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-2xl space-y-1 text-xs font-bold text-gray-800 dark:text-slate-200">
              <p>📍 Miền Nam: <span className={modalType === 'candidate' ? 'text-rose-600' : 'text-pink-500'}>028 7109 2424</span></p>
              <p>📍 Miền Bắc: <span className={modalType === 'candidate' ? 'text-rose-600' : 'text-pink-500'}>024 7309 2424</span></p>
            </div>

            <button
              onClick={() => setModalType(null)}
              className={`w-full py-2.5 text-white font-extrabold text-xs rounded-xl shadow-md transition-all ${modalType === 'candidate' ? 'bg-rose-500 hover:bg-purple-700' : 'bg-pink-500 hover:bg-pink-600'
                }`}
            >
              Đóng cửa sổ tư vấn
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
