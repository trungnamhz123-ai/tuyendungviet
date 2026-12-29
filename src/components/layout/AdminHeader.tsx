'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authStorage } from '@/core/storage/auth.storage';
import { tokenStorage } from '@/core/storage/token.storage';
import { User } from '@/types/common';
import { Button } from '@/components/common/Button';
import { ThemeToggle } from '@/components/common/ThemeToggle';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'user' | 'company' | 'ai' | 'system' | 'application' | 'contact' | 'job';
  time: string;
  isRead: boolean;
  link?: string;
}

export interface AdminHeaderProps {
  onOpenMobileMenu?: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({ onOpenMobileMenu }) => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 1. Fetch danh sách ban đầu & kết nối Real-time SSE Stream
  useEffect(() => {
    setUser(authStorage.getUser());

    // Fetch initial notifications
    const fetchInitial = async () => {
      try {
        const res = await fetch('/api/admin/notifications');
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          setNotifications(data.data);
        }
      } catch (err) {
        console.error('Lỗi tải thông báo ban đầu:', err);
      }
    };
    fetchInitial();

    // Thiết lập Server-Sent Events (SSE) stream theo thời gian thực
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/admin/notifications/stream');

      eventSource.onopen = () => {
        setIsConnected(true);
      };

      eventSource.onmessage = (event) => {
        try {
          const newNotif = JSON.parse(event.data);
          if (newNotif && newNotif.type === 'CONNECTED') {
            setIsConnected(true);
            return;
          }
          if (newNotif && newNotif.id) {
            setNotifications((prev) => {
              // Tránh duplicate id
              if (prev.some((n) => n.id === newNotif.id)) return prev;
              return [newNotif, ...prev];
            });
          }
        } catch (e) {
          console.warn('Lỗi parse SSE message:', e);
        }
      };

      eventSource.onerror = () => {
        setIsConnected(false);
      };
    } catch (e) {
      console.warn('SSE không được hỗ trợ hoặc bị chặn:', e);
    }

    // Close dropdown on click outside
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      if (eventSource) eventSource.close();
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 'all' }),
      });
    } catch {}
  };

  const markAsRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    try {
      await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
    } catch {}
  };

  const handleLogout = async () => {
    try {
      // 1. Gọi API xóa sạch cookie server-side
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error('Logout error:', e);
    }

    // 2. Xóa sạch cookie client-side dự phòng
    document.cookie = 'auth_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'user_role=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'app_access_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';

    // 3. Xóa sạch LocalStorage & SessionStorage
    authStorage.clearAuth();
    tokenStorage.clearToken();
    localStorage.removeItem('active_role');

    // 4. Chuyển hướng cứng (full reload) về trang đăng nhập Cổng Admin
    window.location.href = '/login?portal=admin';
  };

  const getNotifLabel = (type: NotificationItem['type']) => {
    switch (type) {
      case 'company':
        return 'DN';
      case 'ai':
        return 'AI';
      case 'user':
        return 'ND';
      case 'application':
        return 'HS';
      case 'contact':
        return 'LH';
      case 'job':
        return 'VL';
      default:
        return 'HT';
    }
  };

  return (
    <header className="h-16 bg-white border-b border-zinc-200/80 px-4 sm:px-6 flex items-center justify-between shrink-0 relative z-40 dark:bg-zinc-900 dark:border-zinc-800">
      <div className="flex items-center gap-3">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Mở menu quản trị"
            className="lg:hidden w-9 h-9 rounded-lg bg-zinc-100 hover:bg-zinc-200/70 flex items-center justify-center text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>
        )}
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Quản trị hệ thống</h2>
        <span className="hidden sm:inline text-xs font-medium text-zinc-600 dark:text-zinc-400">Quản trị viên</span>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <ThemeToggle />
        {/* ── NOTIFICATION BELL DROPDOWN ── */}
        <div className="relative inline-flex" ref={dropdownRef}>
          <button
            id="admin-notif-bell-btn"
            type="button"
            aria-label="Thông báo hệ thống"
            aria-expanded={notifOpen}
            onClick={() => setNotifOpen((prev) => !prev)}
            className="w-9 h-9 rounded-lg bg-zinc-100 hover:bg-zinc-200/70 flex items-center justify-center text-zinc-700 hover:text-zinc-900 transition-colors duration-150 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
            title="Thông báo hệ thống"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
          </button>

          {/* Unread Badge Counter */}
          {unreadCount > 0 && (
            <span className="pointer-events-none absolute -top-1 -right-1 z-10 min-w-[18px] h-[18px] px-1 bg-rose-600 text-white font-medium text-[10px] leading-none rounded-full flex items-center justify-center tabular-nums ring-2 ring-white dark:ring-zinc-900">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}

          {/* Popover Dropdown Card */}
          {notifOpen && (
            <div className="absolute right-0 top-11 w-80 sm:w-96 bg-white rounded-xl shadow-lg border border-zinc-200/80 py-3 z-50 overflow-hidden dark:bg-zinc-900 dark:border-zinc-800">
              {/* Notif Header */}
              <div className="px-4 pb-3 border-b border-zinc-100 flex items-center justify-between dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-zinc-900 text-sm dark:text-zinc-100">Thông báo quản trị</span>
                  {isConnected && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400" title="Kết nối thời gian thực">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>SSE</span>
                    </span>
                  )}
                  {unreadCount > 0 && (
                    <span className="text-[11px] font-medium text-rose-600 tabular-nums">
                      {unreadCount} chưa đọc
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    id="mark-all-read-btn"
                    onClick={markAllAsRead}
                    className="text-xs font-medium text-rose-600 hover:underline transition-colors duration-150"
                  >
                    Đã đọc tất cả
                  </button>
                )}
              </div>

              {/* Notif List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-400">
                    Không có thông báo
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => markAsRead(notif.id)}
                      className={`p-4 transition-colors duration-150 cursor-pointer flex items-start gap-3 ${
                        notif.isRead
                          ? 'bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-800/60'
                          : 'bg-zinc-50/90 hover:bg-zinc-100/70 dark:bg-zinc-800/40 dark:hover:bg-zinc-800/80'
                      }`}
                    >
                      <span className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 text-[11px] font-mono font-medium text-zinc-600 dark:text-zinc-300 flex items-center justify-center shrink-0">
                        {getNotifLabel(notif.type)}
                      </span>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className={`text-xs font-medium truncate ${notif.isRead ? 'text-zinc-600 dark:text-zinc-400' : 'text-zinc-900 dark:text-zinc-100'}`}>
                            {notif.title}
                          </p>
                          <span className="text-[11px] text-zinc-400 shrink-0 tabular-nums">{notif.time}</span>
                        </div>
                        <p className="text-xs text-zinc-500 leading-relaxed line-clamp-2 dark:text-zinc-400">
                          {notif.message}
                        </p>
                        {notif.link && (
                          <Link
                            href={notif.link}
                            onClick={() => setNotifOpen(false)}
                            className="inline-block pt-1 text-xs font-medium text-rose-600 hover:underline"
                          >
                            Xem chi tiết →
                          </Link>
                        )}
                      </div>

                      {!notif.isRead && (
                        <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0 mt-1.5" />
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              <div className="px-4 pt-3 border-t border-zinc-100 text-center dark:border-zinc-800">
                <Link
                  href="/dashboard"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors duration-150 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  Về trang Tổng quan →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Info Avatar */}
        <div className="flex items-center gap-3 pr-4 border-r border-zinc-200 dark:border-zinc-800">
          <div className="w-8 h-8 rounded-full bg-zinc-900 dark:bg-zinc-800 text-zinc-100 flex items-center justify-center font-medium text-xs">
            {user?.email ? user.email.charAt(0).toUpperCase() : 'AD'}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-medium text-zinc-900 leading-tight dark:text-zinc-100">
              {user?.email || 'admin@tuyendung.vn'}
            </p>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Quản trị viên</span>
          </div>
        </div>

        <Button variant="outline" size="sm" onClick={handleLogout}>
          Đăng xuất
        </Button>
      </div>
    </header>
  );
};
