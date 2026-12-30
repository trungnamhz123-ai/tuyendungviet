import React from 'react';
import './globals.css';
import { PWAInstallPrompt } from '@/components/common/PWAInstallPrompt';
import { GestureController } from '@/components/common/GestureController';
import { AiChatbox } from '@/components/common/AiChatbox';
import { SessionAutoLogoutMonitor } from '@/components/common/SessionAutoLogoutMonitor';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Tuyển Dụng Việt - Hệ Thống Tìm Việc & Tuyển Dụng Đa Nền Tảng',
  description: 'Nền tảng kết nối việc làm và dịch vụ tuyển dụng đa nền tảng chất lượng cao.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Tuyển Dụng Việt',
  },
  icons: {
    icon: '/icons/icon-192.png?v=3',
    apple: '/icons/icon-192.png?v=3',
  },
};

export const viewport: Viewport = {
  themeColor: '#ec4899',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
          rel="stylesheet"
        />
      </head>
      <body className="h-full overflow-x-hidden antialiased text-slate-800 bg-[#fff8fa] font-sans selection:bg-pink-100 selection:text-pink-600 dark:bg-slate-950 dark:text-slate-100">
        {children}
        <PWAInstallPrompt />
        <GestureController />
        <AiChatbox />
        <SessionAutoLogoutMonitor />
      </body>
    </html>
  );
}
