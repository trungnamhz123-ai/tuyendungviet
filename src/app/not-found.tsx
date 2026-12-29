import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#fff8fa] flex flex-col items-center justify-center p-6 text-center font-sans dark:bg-slate-950">
      <div className="w-24 h-24 bg-pink-50 text-pink-500 rounded-full flex items-center justify-center mb-6 shadow-sm border border-pink-100 dark:border-slate-800">
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>

      <h1 className="text-6xl font-extrabold text-gray-900 tracking-tight mb-2 dark:text-white">404</h1>
      <h2 className="text-xl font-bold text-gray-800 mb-2 dark:text-slate-100">Trang bạn tìm kiếm không tồn tại</h2>
      <p className="text-sm text-gray-500 max-w-md mb-8 leading-relaxed dark:text-slate-400">
        Đường dẫn bạn vừa truy cập có thể đã bị thay đổi, xóa hoặc không có quyền truy cập. Vui lòng kiểm tra lại URL.
      </p>

      <Link
        href="/"
        className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-pink-400 to-pink-500 hover:from-pink-500 hover:to-pink-600 rounded-full shadow-[0_4px_16px_rgba(244,114,182,0.35)] transition-all"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 00-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
        Quay về trang chủ
      </Link>
    </div>
  );
}
