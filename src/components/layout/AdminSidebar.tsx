'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { NavigationItem } from '@/types/common';
import { NavIcon } from './NavIcon';

import { BrandLogo } from '@/components/common/BrandLogo';

export interface AdminSidebarProps {
  menuItems: NavigationItem[];
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

function AdminSidebarInner({ menuItems, mobileOpen = false, onCloseMobile }: AdminSidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentQuery = searchParams?.toString() || '';
  const fullCurrentPath = currentQuery ? `${pathname}?${currentQuery}` : pathname;
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (href: string) => {
    setExpandedGroups((prev) => ({ ...prev, [href]: !prev[href] }));
  };

  const asideContent = (
    <aside className="w-64 bg-zinc-900 text-zinc-100 min-h-screen h-full flex flex-col shrink-0 border-r border-zinc-800">
      {/* Brand Logo Header */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-zinc-800">
        <BrandLogo variant="admin" size="sm" subtitle="Cổng quản trị" href="/dashboard" isDark={true} />
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng menu điều hướng"
            className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <div className="px-3 pt-2 pb-1 text-xs font-medium text-zinc-500">
          Quản trị hệ thống
        </div>
        {menuItems.map((item) => {
          const hasChildren = Boolean(item.children && item.children.length > 0);
          const isChildActive =
            hasChildren &&
            item.children!.some((c) => {
              const baseHref = c.href.split('?')[0];
              return pathname === baseHref || (baseHref !== '/' && (pathname?.startsWith(baseHref) ?? false));
            });
          const isActive =
            pathname === item.href || (item.href !== '/' && (pathname?.startsWith(item.href) ?? false));
          const isOpen = Boolean(expandedGroups[item.href]);

          if (hasChildren) {
            return (
              <div key={item.href} className="space-y-1">
                <div
                  className={`flex items-center justify-between rounded-lg transition-colors duration-150 ${
                    isActive || isChildActive
                      ? 'bg-zinc-800 text-zinc-100 font-medium border border-zinc-700/80'
                      : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100'
                  }`}
                >
                  <Link
                    href={item.href}
                    onClick={() => toggleGroup(item.href)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 px-3 h-9 text-[13px] font-medium"
                  >
                    <NavIcon
                      name={item.iconName}
                      className={`w-4 h-4 shrink-0 ${isActive || isChildActive ? 'text-rose-400' : 'text-zinc-500'}`}
                    />
                    <span className="truncate">{item.title}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleGroup(item.href);
                    }}
                    title={isOpen ? 'Thu gọn nhánh' : 'Mở rộng nhánh'}
                    aria-label={isOpen ? 'Thu gọn nhánh' : 'Mở rộng nhánh'}
                    className="px-2.5 h-9 text-xs text-zinc-400 hover:text-zinc-100 cursor-pointer shrink-0 transition-colors duration-150"
                  >
                    {isOpen ? '▾' : '▸'}
                  </button>
                </div>

                {isOpen && (
                  <div className="ml-4 pl-3 border-l border-zinc-800 space-y-0.5 py-0.5">
                    {item.children!.map((child) => {
                      const hasQuery = child.href.includes('?');
                      const childActive = hasQuery
                        ? fullCurrentPath === child.href
                        : fullCurrentPath === child.href ||
                          (!currentQuery && child.href !== '/' && (pathname?.startsWith(child.href) ?? false));
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={onCloseMobile}
                          className={`flex items-center gap-2.5 px-3 h-8 rounded-lg text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                            childActive
                              ? 'bg-zinc-800/80 text-rose-400'
                              : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                          <span className="truncate">{child.title}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={`flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                isActive
                  ? 'bg-zinc-800 text-zinc-100 border border-zinc-700/80'
                  : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100'
              }`}
            >
              <NavIcon name={item.iconName} className={`w-4 h-4 shrink-0 ${isActive ? 'text-rose-400' : 'text-zinc-500'}`} />
              <span className="truncate">{item.title}</span>
              {item.badge && (
                <span className="ml-auto text-[11px] font-mono text-zinc-400 tabular-nums">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Logout Button at bottom of sidebar */}
      <div className="p-4 border-t border-zinc-800">
        <button
          type="button"
          onClick={async () => {
            try {
              await fetch('/api/auth/logout', { method: 'POST' });
            } catch {}
            document.cookie = 'auth_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
            document.cookie = 'user_role=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
            document.cookie = 'app_access_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
            localStorage.clear();
            sessionStorage.clear();
            window.location.href = '/login?portal=admin';
          }}
          className="w-full flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] font-medium text-zinc-400 hover:bg-zinc-800 hover:text-rose-400 border border-zinc-800 transition-colors duration-150"
        >
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span>Đăng xuất Admin</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <div className="hidden lg:block shrink-0">{asideContent}</div>

      {/* Mobile / Tablet slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{asideContent}</div>
        </div>
      )}
    </>
  );
}

export const AdminSidebar: React.FC<AdminSidebarProps> = (props) => (
  <Suspense fallback={<aside className="hidden lg:block w-64 bg-zinc-900 min-h-screen shrink-0 border-r border-zinc-800" />}>
    <AdminSidebarInner {...props} />
  </Suspense>
);
