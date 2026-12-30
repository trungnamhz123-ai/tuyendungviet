'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authStorage } from '@/core/storage/auth.storage';
import { tokenStorage } from '@/core/storage/token.storage';
import { User } from '@/types/common';

import { ThemeToggle } from '@/components/common/ThemeToggle';

const ACTIVE_ROLE_KEY = 'active_role';

export interface RecruiterHeaderProps {
  onOpenMobileMenu?: () => void;
}

export const RecruiterHeader: React.FC<RecruiterHeaderProps> = ({ onOpenMobileMenu }) => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [hasActiveVip, setHasActiveVip] = useState(false);

  useEffect(() => {
    const current = authStorage.getUser();
    setUser(current);
    localStorage.setItem(ACTIVE_ROLE_KEY, 'Recruiter');
    if (current?.email) {
      fetch(`/api/vip-transactions?email=${encodeURIComponent(current.email)}`)
        .then((r) => r.json())
        .then((json) => {
          if (json?.success && json.data?.hasActiveVip) {
            setHasActiveVip(true);
          }
        })
        .catch(() => {});
    }
  }, []);

  const switchToCandidate = useCallback(() => {
    localStorage.setItem(ACTIVE_ROLE_KEY, 'Candidate');
    document.cookie = 'user_role=Candidate; path=/; max-age=86400';
    router.push('/');
  }, [router]);

  const handleLogout = useCallback(() => {
    authStorage.clearAuth();
    tokenStorage.clearToken();
    localStorage.removeItem(ACTIVE_ROLE_KEY);
    router.push('/login');
  }, [router]);

  return (
    <header className="h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 shadow-sm px-4 sm:px-6 flex items-center justify-between shrink-0 gap-3 sm:gap-4">
      {/* Left: Hamburger + Brand (visible on mobile/tablet, sidebar handles desktop) */}
      <div className="flex items-center gap-2.5 flex-shrink-0 lg:hidden">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Mở menu tuyển dụng"
            className="p-2 rounded-xl text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
        <Link href="/jobs" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-pink-500 to-indigo-700 flex items-center justify-center text-white font-bold text-sm shadow-md">
            AI
          </div>
        </Link>
      </div>

      {/* Center: Page title */}
      <div className="flex-1 min-w-0 hidden sm:block">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Quản lý Tuyển Dụng</h2>
        <p className="text-xs text-gray-400 dark:text-slate-400">Nhà Tuyển Dụng · Recruiter Portal</p>
      </div>

      {/* Theme Toggle & Link về Trang Ứng viên */}
      <div className="flex items-center gap-3">
        <ThemeToggle showLabel={false} />

        <Link
          href="/"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-rose-900 text-pink-700 dark:text-blue-300 text-xs font-bold rounded-xl border border-blue-200 dark:border-rose-700 transition-all shadow-sm"
          title="Quay về Trang dành cho Ứng viên"
        >
          <svg className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span>👤 Trang Ứng Viên</span>
        </Link>
      </div>

      {/* Right: User avatar + dropdown */}
      <div className="relative flex-shrink-0">
        <button
          id="recruiter-user-menu-btn"
          onClick={() => setUserMenuOpen((prev) => !prev)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-gray-100 transition-colors"
        >
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold">
            {user?.email ? user.email.charAt(0).toUpperCase() : 'R'}
          </div>
          <span className="text-sm font-medium text-gray-700 hidden sm:block max-w-[120px] truncate dark:text-slate-200">
            {user?.email?.split('@')[0] || 'Recruiter'}
          </span>
          <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Dropdown menu */}
        {userMenuOpen && (
          <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-2xl border border-pink-100 py-1.5 z-50 dark:bg-slate-900 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-pink-50 dark:border-slate-800 bg-rose-50/40 dark:bg-slate-800/60">
              <p className="text-[10px] font-black uppercase text-[#b10e6b] dark:text-pink-400">
                🏢 Nhà tuyển dụng
              </p>
              <p className="text-xs font-bold text-gray-800 truncate dark:text-slate-100">
                {user?.email || 'recruiter@company.com'}
              </p>
            </div>
            <Link
              href="/tuyen-dung"
              onClick={() => setUserMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
            >
              <span>🏢</span>
              <span>Bàn làm việc NTD</span>
            </Link>
            <Link
              href="/tuyen-dung?tab=create"
              onClick={() => setUserMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
            >
              <span>📝</span>
              <span>Đăng tin tuyển dụng mới</span>
            </Link>
            <Link
              href="/tuyen-dung?tab=jobs"
              onClick={() => setUserMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
            >
              <span>📋</span>
              <span>Quản lý tin tuyển dụng</span>
            </Link>
            <Link
              href="/tuyen-dung?tab=applications"
              onClick={() => setUserMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
            >
              <span>📑</span>
              <span>Hồ sơ ứng tuyển đã nhận</span>
            </Link>
            <Link
              href="/tuyen-dung?tab=profile"
              onClick={() => setUserMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
            >
              <span>🛡️</span>
              <span>Hồ sơ Doanh nghiệp &amp; eKYC</span>
            </Link>
            <Link
              href="/tim-viec"
              onClick={() => setUserMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
            >
              <span>💼</span>
              <span>Việc làm</span>
            </Link>
            <Link
              href="/goi-vip/kiem-tra#wallet"
              onClick={() => setUserMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800"
            >
              <span>💰</span>
              <span>Ví tiền hoàn &amp; Ngân hàng</span>
            </Link>
            {hasActiveVip && (
              <Link
                href="/goi-vip/kiem-tra"
                onClick={() => setUserMenuOpen(false)}
                className="w-full text-left px-4 py-2 text-xs font-bold text-[#b10e6b] bg-pink-50/70 hover:bg-pink-100 transition-colors flex items-center justify-between gap-2 border-t border-pink-100 dark:bg-pink-950/30 dark:text-pink-300"
              >
                <span className="flex items-center gap-2">
                  <span>👑</span>
                  <span>Kiểm tra gói VIP</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-extrabold">
                  Active
                </span>
              </Link>
            )}
            <button
              id="recruiter-logout-btn"
              onClick={handleLogout}
              className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold border-t border-pink-50 dark:border-slate-800 mt-1 cursor-pointer"
            >
              <span>🚪</span>
              <span>Đăng xuất</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
