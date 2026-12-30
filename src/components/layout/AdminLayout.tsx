'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { adminMenu } from '@/lib/navigation/admin.navigation';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';
import { authStorage } from '@/core/storage/auth.storage';
import { User } from '@/types/common';

export interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const user = authStorage.getUser('admin');
    setCurrentUser(user);

    // Read portal-scoped cookie admin_user_role first, fallback to user_role
    const cookies = document.cookie.split('; ').reduce((acc: Record<string, string>, c) => {
      const [k, v] = c.split('=');
      acc[k] = v;
      return acc;
    }, {});
    const cookieRole = cookies['admin_user_role'] || cookies['user_role'];

    const isAdminEmail = Boolean(user && user.email && user.email.toLowerCase().includes('admin'));
    if ((user && user.role === 'Admin') || cookieRole === 'Admin' || isAdminEmail) {
      setIsAuthorized(true);
    } else {
      setIsAuthorized(false);
    }

    setChecking(false);
  }, []);

  const handleSwitchToAdminLogin = () => {
    authStorage.clearAuth('admin');
    document.cookie = 'admin_auth_token=; path=/; max-age=0';
    document.cookie = 'admin_user_role=; path=/; max-age=0';
    router.push('/login?portal=admin');
  };

  // Màn hình loading khi đang xác thực phân quyền
  if (checking) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center text-zinc-100">
        <div className="w-8 h-8 border-2 border-zinc-600 border-t-rose-500 rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium text-zinc-400">Đang kiểm tra phân quyền quản trị viên</p>
      </div>
    );
  }

  // Màn hình chặn người dùng không phải Admin (403)
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6 text-zinc-100 font-sans">
        <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center space-y-6">
          <div className="w-12 h-12 mx-auto rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-rose-400">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0-10.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.75c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.75h-.152c-3.196 0-6.1-1.249-8.25-3.286zm0 13.036h.008v.008H12v-.008z" />
            </svg>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-rose-400">
              Giới hạn quyền truy cập
            </p>
            <h1 className="text-xl font-semibold text-zinc-100">
              Truy cập bị từ chối (403)
            </h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Khu vực này chỉ dành cho Quản trị viên hệ thống (Admin). Tài khoản người dùng không có quyền truy cập vào giao diện này.
            </p>
          </div>

          {currentUser && (
            <div className="p-3 bg-zinc-800/70 rounded-lg border border-zinc-800 text-xs text-left space-y-1">
              <p className="text-zinc-400">Tài khoản đang đăng nhập</p>
              <p className="font-medium text-zinc-100 truncate">{currentUser.email}</p>
              <p className="text-zinc-400">Vai trò hiện tại: {currentUser.role || 'Người dùng'}</p>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={handleSwitchToAdminLogin}
              className="w-full py-2.5 px-4 bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-xs rounded-lg transition-colors duration-150"
            >
              Đăng nhập bằng tài khoản Admin
            </button>
            <Link
              href="/tim-viec"
              className="w-full py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium text-xs rounded-lg transition-colors duration-150"
            >
              Quay về Cổng Việc Làm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Nếu là Admin hợp lệ -> Render giao diện Admin (responsive drawer trên mobile/tablet)
  return (
    <div className="flex min-h-screen bg-zinc-50 text-zinc-900 font-sans dark:bg-zinc-950 dark:text-zinc-100 overflow-x-hidden">
      <AdminSidebar
        menuItems={adminMenu}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 w-full">
        <AdminHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-3 sm:p-5 lg:p-6 overflow-y-auto min-w-0">{children}</main>
      </div>
    </div>
  );
};
