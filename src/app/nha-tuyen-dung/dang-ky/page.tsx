'use client';

import React from 'react';
import Link from 'next/link';
import { RecruiterRegisterWizard } from '@/features/auth/components/RecruiterRegisterWizard';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { BrandLogo } from '@/components/common/BrandLogo';

export default function RecruiterRegisterPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_10%_20%,#fff5f7_0%,#ffffff_50%,#fdf2f8_100%)] dark:bg-none dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col justify-between selection:bg-pink-100 selection:text-pink-600 transition-colors">
      {/* ── TOP NAVIGATION BAR ── */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/90 backdrop-blur-md border-b border-pink-100 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo variant="recruiter" subtitle="Cổng Doanh Nghiệp" href="/tuyen-dung" />

          <div className="flex items-center gap-3">
            <ThemeToggle showLabel={false} />

            <span className="hidden sm:inline text-sm text-slate-500 dark:text-slate-400">Bạn đã có tài khoản?</span>
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-semibold text-pink-600 dark:text-pink-400 hover:text-pink-700 dark:hover:text-pink-300 bg-pink-50 dark:bg-rose-950/60 border border-pink-200 dark:border-rose-900 rounded-xl transition"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO BANNER & REGISTRATION WIZARD CONTAINER ── */}
      <main className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full flex-1 flex flex-col justify-center">
        
        {/* TOP BRANDING BANNER */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-pink-100/80 dark:bg-rose-950/60 border border-pink-200 dark:border-rose-900 text-pink-700 dark:text-pink-300 font-semibold text-xs rounded-full mb-4 shadow-xs">
            <span className="animate-pulse">✨</span> Nền tảng Đột phá Tuyển dụng bằng AI
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Đăng Ký Tài Khoản Nhà Tuyển Dụng
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg mt-3">
            Tiếp cận hơn <strong className="text-pink-600 dark:text-pink-400 font-bold">2.000.000+ ứng viên chất lượng cao</strong> và tự động lọc CV bằng Trí Tuệ Nhân Tạo (AI Matching).
          </p>
        </div>

        {/* RECRUITER REGISTER WIZARD COMPONENT */}
        <RecruiterRegisterWizard />

        {/* TRUST BADGES FOOTER */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto text-center">
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 shadow-xs transition-colors">
            <div className="text-2xl mb-1">🛡️</div>
            <h4 className="font-bold text-sm text-slate-800 dark:text-white">Xác thực doanh nghiệp</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Đảm bảo an toàn và bảo mật cho thương hiệu công ty.</p>
          </div>

          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 shadow-xs transition-colors">
            <div className="text-2xl mb-1">⚡</div>
            <h4 className="font-bold text-sm text-slate-800 dark:text-white">Đăng tin miễn phí</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Tặng ngay 5 tin tuyển dụng tiêu chuẩn khi hoàn tất xác minh 3 bước.</p>
          </div>

          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 shadow-xs transition-colors">
            <div className="text-2xl mb-1">🤖</div>
            <h4 className="font-bold text-sm text-slate-800 dark:text-white">AI Screening CV</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Tự động chấm điểm độ phù hợp của ứng viên trong vài giây.</p>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="py-6 border-t border-pink-100 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400 transition-colors">
        © 2026 Tuyển Dụng Việt - Hệ Thống Tìm Việc &amp; Tuyển Dụng Đa Nền Tảng Ứng Dụng AI.
      </footer>
    </div>
  );
}
