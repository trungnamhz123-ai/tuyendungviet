'use client';

import React from 'react';
import Link from 'next/link';

export interface BrandLogoProps {
  variant?: 'candidate' | 'recruiter' | 'admin' | 'default';
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  className?: string;
  href?: string;
  isDark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'candidate',
  size = 'md',
  showText = true,
  subtitle,
  className = '',
  href,
  isDark,
}) => {
  const isDarkBg = isDark ?? (variant === 'admin');

  // Size dimensions for container
  const iconSizeClasses = {
    sm: 'w-8 h-8 rounded-xl',
    md: 'w-10 h-10 rounded-xl',
    lg: 'w-12 h-12 rounded-2xl',
  };

  // Font sizes for the "N" letter
  const nLetterSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  const titleSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  };

  const subtitleSizeClasses = {
    sm: 'text-[9px]',
    md: 'text-[10px]',
    lg: 'text-[11px]',
  };

  // Subtitle colors per variant in rose tones
  const subtitleColorClasses = {
    candidate: isDarkBg ? 'text-pink-300' : 'text-pink-500',
    recruiter: isDarkBg ? 'text-rose-300' : 'text-rose-600',
    admin: isDarkBg ? 'text-pink-400 font-bold' : 'text-pink-600',
    default: isDarkBg ? 'text-pink-300' : 'text-pink-500',
  };

  const defaultSubtitles = {
    candidate: 'Cổng Ứng Viên',
    recruiter: 'Recruiter Hub',
    admin: 'Admin Portal',
    default: 'Tuyển Dụng Thông Minh',
  };

  const defaultHrefs = {
    candidate: '/',
    recruiter: '/tuyen-dung',
    admin: '/dashboard',
    default: '/',
  };

  const activeHref = href || defaultHrefs[variant];
  const activeSubtitle = subtitle ?? defaultSubtitles[variant];

  const logoContent = (
    <div className={`flex items-center gap-2.5 group cursor-pointer shrink-0 whitespace-nowrap ${className}`}>
      {/* ── BIỂU TƯỢNG LOGO CHỮ N TÔNG HỒNG PHẤN STITCH ── */}
      <div
        className={`relative ${iconSizeClasses[size]} bg-gradient-to-tr from-pink-500 via-rose-500 to-pink-400 text-white flex items-center justify-center shadow-md shadow-pink-200/60 dark:shadow-none ring-2 ring-pink-100/90 dark:ring-rose-900/60 transition-transform duration-300 group-hover:scale-105 shrink-0`}
      >
        {/* Chữ N trắng sắc nét */}
        <span
          className={`font-black tracking-tighter leading-none text-white select-none ${nLetterSizes[size]}`}
        >
          N
        </span>

        {/* Điểm nhấn dấu cộng nhỏ ở góc theo bản Stitch */}
        <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-pink-100 text-pink-600 text-[9px] font-extrabold border border-white leading-none shadow-xs">
          +
        </span>
      </div>

      {/* Brand Text */}
      {showText && (
        <div className="flex flex-col text-left justify-center shrink-0">
          <span className={`font-bold tracking-tight whitespace-nowrap ${isDarkBg ? 'text-white' : 'text-slate-900 dark:text-white'} ${titleSizeClasses[size]} leading-tight flex items-center gap-1 group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors`}>
            Tuyển Dụng <span className="text-pink-500 dark:text-pink-400">Việt</span>
          </span>
          {activeSubtitle && (
            <span className={`${subtitleSizeClasses[size]} font-bold uppercase tracking-wider whitespace-nowrap ${subtitleColorClasses[variant]} mt-0.5 leading-none`}>
              {activeSubtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (activeHref) {
    return <Link href={activeHref} className="shrink-0">{logoContent}</Link>;
  }

  return logoContent;
};
