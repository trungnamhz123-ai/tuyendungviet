'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { authStorage } from '@/core/storage/auth.storage';

interface NavItem {
  id: string;
  name: string;
  mobileName?: string;
  href: string;
  icon: (active: boolean) => React.ReactNode;
  badge?: string;
  isLive?: boolean;
}

interface PublicNavLinksProps {
  mobileVariant?: boolean;
}

export function PublicNavLinks({ mobileVariant = false }: PublicNavLinksProps = {}) {
  const pathname = usePathname();
  const [isAiTab, setIsAiTab] = useState(false);
  const [isFavoritesTab, setIsFavoritesTab] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [hasActiveVip, setHasActiveVip] = useState(false);

  useEffect(() => {
    const checkTabAndAuth = () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        setIsAiTab(params.get('tab') === 'ai');
        setIsFavoritesTab(params.get('tab') === 'favorites');
        let currentUser = authStorage.getUser('candidate') || authStorage.getUser();
        const activeRole = localStorage.getItem('active_role');
        if (!currentUser && typeof document !== 'undefined') {
          const cookies = document.cookie;
          if (activeRole === 'Recruiter' && /(?:^|;\s*)(?:recruiter_user_role|user_role)=Recruiter(?:;|$)/.test(cookies)) {
            currentUser = authStorage.getUser('recruiter');
          } else if (activeRole === 'Admin' && /(?:^|;\s*)(?:admin_user_role|user_role)=Admin(?:;|$)/.test(cookies)) {
            currentUser = authStorage.getUser('admin');
          }
        }
        setIsLoggedIn(Boolean(currentUser));
        setUserRole(currentUser?.role || null);
        setUserEmail(currentUser?.email || null);
      }
    };
    checkTabAndAuth();
    window.addEventListener('popstate', checkTabAndAuth);
    window.addEventListener('storage', checkTabAndAuth);
    window.addEventListener('focus', checkTabAndAuth);
    window.addEventListener('auth_changed', checkTabAndAuth);
    window.addEventListener('auth_logout', checkTabAndAuth);
    return () => {
      window.removeEventListener('popstate', checkTabAndAuth);
      window.removeEventListener('storage', checkTabAndAuth);
      window.removeEventListener('focus', checkTabAndAuth);
      window.removeEventListener('auth_changed', checkTabAndAuth);
      window.removeEventListener('auth_logout', checkTabAndAuth);
    };
  }, [pathname]);

  useEffect(() => {
    if (!userEmail) {
      setHasActiveVip(false);
      return;
    }
    let active = true;
    const checkVip = () => {
      fetch(`/api/vip-transactions?email=${encodeURIComponent(userEmail)}`)
        .then((r) => r.json())
        .then((json) => {
          if (active && json?.success && json.data) {
            setHasActiveVip(Boolean(json.data.hasActiveVip));
          }
        })
        .catch(() => {});
    };
    checkVip();
    window.addEventListener('vip_status_changed', checkVip);
    return () => {
      active = false;
      window.removeEventListener('vip_status_changed', checkVip);
    };
  }, [userEmail, pathname]);

  const navItems: NavItem[] = [
    {
      id: 'home',
      name: 'Trang Chủ',
      mobileName: 'Trang Chủ',
      href: userRole === 'Recruiter' ? '/tuyen-dung' : '/',
      icon: (active) => (
        <svg
          className={`w-4 h-4 transition-transform duration-300 group-hover/nav:scale-110 group-hover/nav:-translate-y-0.5 ${
            active ? 'text-pink-600' : 'text-slate-400'
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
      ),
    },
    {
      id: 'normal-jobs',
      name: 'Việc Làm',
      mobileName: 'Việc Làm',
      href: '/tim-viec',
      icon: (active) => (
        <svg
          className={`w-4 h-4 transition-transform duration-300 group-hover/nav:scale-110 group-hover/nav:-translate-y-0.5 ${
            active ? 'text-pink-600' : 'text-slate-400'
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      ),
    },
    {
      id: 'ai-jobs',
      name: 'Gợi Ý AI',
      mobileName: 'Gợi Ý AI',
      href: '/goi-y-ai',
      badge: 'AI',
      icon: (active) => (
        <svg
          className={`w-4 h-4 transition-transform duration-300 group-hover/nav:scale-110 group-hover/nav:rotate-12 ${
            active ? 'text-pink-600' : 'text-slate-400'
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
      ),
    },
    {
      id: 'vip',
      name: 'Gói VIP',
      mobileName: 'Gói VIP',
      href: hasActiveVip
        ? '/goi-vip/kiem-tra'
        : userRole === 'Recruiter'
        ? '/goi-vip/doanh-nghiep'
        : userRole === 'Candidate'
        ? '/goi-vip/ung-vien'
        : '/goi-vip',
      icon: (active) => (
        <svg
          className={`w-4 h-4 transition-transform duration-300 group-hover/nav:scale-110 group-hover/nav:-translate-y-0.5 ${
            active ? 'text-pink-600' : 'text-slate-400'
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm0 3h14"
          />
        </svg>
      ),
    },
    ...(isLoggedIn
      ? [
          {
            id: 'favorites',
            name: 'Yêu Thích',
            mobileName: 'Yêu Thích',
            href: '/profile?tab=favorites',
            icon: (active: boolean) => (
              <svg
                className={`w-4 h-4 transition-transform duration-300 group-hover/nav:scale-110 ${
                  active ? 'text-pink-600 fill-pink-500' : 'text-slate-400 fill-none'
                }`}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={active ? 2.2 : 1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
            ),
          },
        ]
      : []),
    {
      id: 'contact',
      name: 'Liên Hệ',
      mobileName: 'Liên Hệ',
      href: '/lien-he',
      isLive: true,
      icon: (active) => (
        <svg
          className={`w-4 h-4 transition-transform duration-300 group-hover/nav:scale-110 group-hover/nav:rotate-6 ${
            active ? 'text-pink-600' : 'text-slate-400'
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
      ),
    },
  ];

  const getIsActive = (item: NavItem) => {
    if (item.id === 'home') {
      return pathname === '/' && !isAiTab;
    }
    if (item.id === 'normal-jobs') {
      return (pathname === '/tim-viec' || pathname.startsWith('/tim-viec/')) && !isAiTab;
    }
    if (item.id === 'ai-jobs') {
      return pathname === '/goi-y-ai' || pathname.startsWith('/goi-y-ai/') || ((pathname === '/' || pathname.startsWith('/tim-viec')) && isAiTab);
    }
    if (item.id === 'vip') {
      return pathname === '/goi-vip' || pathname.startsWith('/goi-vip/');
    }
    if (item.id === 'favorites') {
      return pathname === '/profile' && isFavoritesTab;
    }
    if (item.id === 'contact') {
      return pathname.startsWith('/lien-he');
    }
    return false;
  };

  if (mobileVariant) {
    return (
      <nav className="flex items-center justify-start sm:justify-center w-full max-w-3xl gap-1 p-1 bg-pink-50/80 dark:bg-slate-800/80 backdrop-blur-md rounded-2xl border border-pink-100 shadow-xs dark:border-slate-700 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = getIsActive(item);
          const mobileLabel = item.mobileName || item.name;

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`group/nav relative shrink-0 flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all duration-200 tap-press whitespace-nowrap ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs font-extrabold ring-1 ring-pink-200 dark:ring-pink-900'
                  : 'text-slate-600 dark:text-slate-300 hover:text-pink-600 hover:bg-white/60 dark:hover:bg-slate-900/60'
              }`}
            >
              <span className="relative z-10 flex items-center justify-center">
                {item.icon(isActive)}
              </span>
              <span className="relative z-10 tracking-tight">{mobileLabel}</span>

              {item.badge && (
                <span className="relative z-10 px-1 py-0.5 text-[8px] font-black bg-pink-500 text-white rounded shadow-xs animate-pulse">
                  {item.badge}
                </span>
              )}

              {item.isLive && (
                <span className="relative z-10 flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-pink-500"></span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 p-1 xl:p-1.5 bg-pink-50/80 dark:bg-slate-800/80 backdrop-blur-md rounded-full border border-pink-100/80 shadow-xs dark:border-slate-700 min-w-0 max-w-full overflow-x-auto">
      {navItems.map((item) => {
        const isActive = getIsActive(item);

        return (
          <Link
            key={item.id}
            href={item.href}
            className={`group/nav relative shrink-0 flex items-center gap-1 xl:gap-1.5 px-2 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-bold whitespace-nowrap transition-all duration-200 tap-press ${
              isActive
                ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs ring-1 ring-pink-200 dark:ring-pink-900 font-extrabold'
                : 'text-slate-600 dark:text-slate-300 hover:text-pink-600 hover:bg-white/70 dark:hover:bg-slate-900/60'
            }`}
          >
            <span className="relative z-10 flex items-center justify-center">
              {item.icon(isActive)}
            </span>
            <span className="relative z-10 tracking-tight">{item.name}</span>

            {item.badge && (
              <span className="relative z-10 px-1.5 py-0.5 text-[9px] font-black bg-pink-500 text-white rounded-md shadow-xs animate-pulse tracking-wider">
                {item.badge}
              </span>
            )}

            {item.isLive && (
              <span className="relative z-10 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-pink-500"></span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
