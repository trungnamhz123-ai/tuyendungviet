'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { NavigationItem } from '@/types/common';
import { NavIcon } from './NavIcon';

import { BrandLogo } from '@/components/common/BrandLogo';

const ACTIVE_ROLE_KEY = 'active_role';

export interface RecruiterSidebarProps {
  menuItems: NavigationItem[];
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const RecruiterSidebar: React.FC<RecruiterSidebarProps> = ({
  menuItems,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const pathname = usePathname();
  const router = useRouter();

  const switchToCandidate = () => {
    localStorage.setItem(ACTIVE_ROLE_KEY, 'Candidate');
    document.cookie = 'user_role=Candidate; path=/; max-age=86400';
    onCloseMobile?.();
    router.push('/');
  };

  const asideContent = (
    <aside className="w-64 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 min-h-screen h-full flex flex-col shrink-0 shadow-sm">
      {/* Brand Logo Header */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-gray-100 dark:border-slate-800">
        <BrandLogo variant="recruiter" size="sm" subtitle="Recruiter Portal" href="/tuyen-dung" />
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng menu tuyển dụng"
            className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <div className="px-3 py-2 text-[11px] font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wider">
          Menu Tuyển Dụng
        </div>
        {menuItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && (pathname?.startsWith(item.href) ?? false));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => onCloseMobile?.()}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 font-semibold'
                  : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <NavIcon name={item.iconName} className={`w-5 h-5 ${isActive ? 'text-violet-600 dark:text-violet-400' : 'text-gray-400 dark:text-slate-500'}`} />
              <span>{item.title}</span>
              {item.badge && (
                <span className="ml-auto px-2 py-0.5 text-xs font-semibold rounded-full bg-violet-100 dark:bg-violet-900/60 text-violet-800 dark:text-violet-300">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer — chuyển về trang ứng viên */}
      <div className="p-4 border-t border-gray-100 dark:border-slate-800">
        <button
          id="sidebar-switch-candidate"
          onClick={switchToCandidate}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-500 dark:text-slate-400 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-pink-700 dark:hover:text-pink-400 transition-colors group"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span>Chuyển sang Ứng viên</span>
          <svg className="w-3.5 h-3.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:flex shrink-0">{asideContent}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{asideContent}</div>
        </div>
      )}
    </>
  );
};
