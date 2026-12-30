'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authStorage } from '@/core/storage/auth.storage';
import { jobStorage } from '@/features/jobs/utils/jobStorage';
import { User } from '@/types/common';

interface UserAccountMenuProps {
  loginRedirectPath?: string;
  userOverride?: User | null;
  onLogoutComplete?: () => void;
}

export function UserAccountMenu({
  loginRedirectPath,
  userOverride,
  onLogoutComplete,
}: UserAccountMenuProps = {}) {
  const router = useRouter();
  const [internalUser, setInternalUser] = useState<User | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [appliedCount, setAppliedCount] = useState(0);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  const user = userOverride !== undefined ? userOverride : internalUser;

  const syncUserAndCounts = useCallback(() => {
    let current = userOverride !== undefined ? userOverride : authStorage.getUser();
    if (userOverride === undefined && !current && typeof document !== 'undefined') {
      const cookies = document.cookie;
      if (/(?:^|;\s*)(?:recruiter_user_role|user_role)=Recruiter(?:;|$)/.test(cookies)) {
        current = authStorage.getUser('recruiter');
      } else if (/(?:^|;\s*)(?:admin_user_role|user_role)=Admin(?:;|$)/.test(cookies)) {
        current = authStorage.getUser('admin');
      }
    }
    if (userOverride === undefined) {
      setInternalUser(current);
    }
    if (current?.email) {
      setAppliedCount(jobStorage.getAppliedJobIds(current.email).length);
      setFavoriteCount(jobStorage.getFavoriteJobIds(current.email).length);
    } else {
      setAppliedCount(0);
      setFavoriteCount(0);
    }
  }, [userOverride]);

  useEffect(() => {
    syncUserAndCounts();
    const handleStorage = () => syncUserAndCounts();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleStorage);
    };
  }, [syncUserAndCounts]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [userMenuOpen]);

  const handleLogout = async () => {
    const wasRecruiter =
      user?.role === 'Recruiter' || user?.email?.toLowerCase().includes('recruiter');
    const portal = wasRecruiter ? 'recruiter' : 'candidate';
    try {
      await fetch(`/api/auth/logout?portal=${portal}`, { method: 'POST' });
    } catch {}
    authStorage.clearAuth(portal);
    document.cookie = `${portal}_auth_token=; path=/; max-age=0`;
    document.cookie = `${portal}_user_role=; path=/; max-age=0`;
    document.cookie = 'auth_token=; path=/; max-age=0';
    document.cookie = 'user_role=; path=/; max-age=0';
    localStorage.removeItem('active_role');
    setInternalUser(null);
    setUserMenuOpen(false);
    onLogoutComplete?.();
    if (wasRecruiter) {
      router.push('/tuyen-dung');
    } else {
      router.refresh();
    }
  };

  if (!user) {
    const loginHref = loginRedirectPath
      ? `/login?from=${encodeURIComponent(loginRedirectPath)}`
      : '/login';
    return (
      <div className="flex items-center gap-2">
        <Link
          href={loginHref}
          className="text-xs font-bold text-gray-700 dark:text-slate-200 hover:text-pink-600 dark:hover:text-pink-400 transition-colors px-3 py-2 rounded-full hover:bg-pink-50 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          Đăng nhập
        </Link>
        <Link
          href="/login?tab=register"
          className="hidden sm:inline-flex px-4 py-2 bg-gradient-to-r from-pink-400 to-pink-500 hover:from-pink-500 hover:to-pink-600 text-white text-xs font-bold rounded-full transition-all shadow-[0_4px_16px_rgba(244,114,182,0.35)] whitespace-nowrap"
        >
          Đăng ký Ứng viên
        </Link>
      </div>
    );
  }

  const isAdmin =
    user.role === 'Admin' || user.email.toLowerCase().includes('admin');
  const isRecruiterUser =
    user.role === 'Recruiter' || user.email.toLowerCase().includes('recruiter');

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setUserMenuOpen((prev) => !prev)}
        className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors border border-gray-200/80 dark:border-slate-700 cursor-pointer"
      >
        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-sm ${
            isAdmin
              ? 'bg-gradient-to-br from-rose-600 to-rose-500 ring-2 ring-rose-400/50'
              : isRecruiterUser
              ? 'bg-gradient-to-br from-rose-500 to-rose-500 ring-2 ring-pink-400/50'
              : 'bg-gradient-to-br from-pink-500 to-rose-500'
          }`}
        >
          {isAdmin ? '🛡️' : user.email.charAt(0).toUpperCase()}
        </div>
        <span className="text-xs font-bold text-gray-700 dark:text-slate-200 hidden sm:block max-w-[120px] truncate">
          {user.email.split('@')[0]}
        </span>
        <svg
          className="w-3.5 h-3.5 text-gray-400 dark:text-slate-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {userMenuOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-1.5 z-50 overflow-hidden animate-fadeIn">
          <div className="px-4 py-2.5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/60">
            {isAdmin ? (
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <p className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                  🛡️ Quản trị viên hệ thống
                </p>
              </div>
            ) : isRecruiterUser ? (
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-pink-400 animate-pulse" />
                <p className="text-[10px] font-black text-pink-600 dark:text-pink-400 uppercase tracking-wider">
                  🏢 Nhà tuyển dụng
                </p>
              </div>
            ) : (
              <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-0.5">
                👤 Ứng viên đang đăng nhập
              </p>
            )}
            <p className="text-xs font-bold text-gray-800 dark:text-slate-100 truncate">
              {user.email}
            </p>
          </div>

          {isAdmin && (
            <div className="p-2 space-y-1.5 border-b border-gray-100 dark:border-slate-800 bg-rose-50/40 dark:bg-rose-950/20">
              <Link
                href="/dashboard"
                onClick={() => setUserMenuOpen(false)}
                className="w-full text-left px-3 py-2 text-xs font-bold text-white bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 hover:from-rose-700 hover:to-rose-600 rounded-xl transition-all flex items-center justify-between shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <span>⚡</span>
                  <span>Bảng Điều Khiển Admin</span>
                </div>
                <span>→</span>
              </Link>
              <Link
                href="/admin-jobs"
                onClick={() => setUserMenuOpen(false)}
                className="w-full text-left px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-rose-600 rounded-lg transition-colors flex items-center gap-2"
              >
                <span>📋</span>
                <span>Quản lý tin tuyển dụng</span>
              </Link>
              <Link
                href="/users"
                onClick={() => setUserMenuOpen(false)}
                className="w-full text-left px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-rose-600 rounded-lg transition-colors flex items-center gap-2"
              >
                <span>👥</span>
                <span>Quản lý người dùng</span>
              </Link>
            </div>
          )}

          {isRecruiterUser && !isAdmin && (
            <div className="py-1 border-b border-pink-50 dark:border-slate-800">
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
            </div>
          )}

          {!isAdmin && !isRecruiterUser && (
            <>
              <Link
                href="/profile"
                onClick={() => setUserMenuOpen(false)}
                className="w-full text-left px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800"
              >
                <svg
                  className="w-4 h-4 text-gray-400 dark:text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                Hồ sơ cá nhân &amp; CV
              </Link>

              <Link
                href="/tao-cv"
                onClick={() => setUserMenuOpen(false)}
                className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800"
              >
                <span>✨</span>
                <span>Tạo CV Online (AI)</span>
              </Link>

              <Link
                href="/profile?tab=applied"
                onClick={() => setUserMenuOpen(false)}
                className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800"
              >
                <span>📝</span>
                <span>Việc làm đã ứng tuyển ({appliedCount})</span>
              </Link>

              <Link
                href="/profile?tab=favorites"
                onClick={() => setUserMenuOpen(false)}
                className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800"
              >
                <svg
                  className="w-3.5 h-3.5 text-gray-500 dark:text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
                <span>Mục yêu thích ({favoriteCount})</span>
              </Link>
            </>
          )}

          <Link
            href="/goi-vip/kiem-tra#wallet"
            onClick={() => setUserMenuOpen(false)}
            className="w-full text-left px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50/70 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800"
          >
            <svg
              className="w-4 h-4 text-emerald-600 dark:text-emerald-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <span>Ví tiền hoàn &amp; Ngân hàng</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setUserMenuOpen(false);
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('open-pwa-install'));
              }
            }}
            className="w-full text-left px-4 py-2.5 text-xs font-semibold text-pink-600 dark:text-pink-400 hover:bg-pink-50/70 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800 cursor-pointer"
          >
            <svg
              className="w-4 h-4 text-pink-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            Tải về App Di Động (PWA)
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-left px-4 py-2.5 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors flex items-center gap-2 pt-2 cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
