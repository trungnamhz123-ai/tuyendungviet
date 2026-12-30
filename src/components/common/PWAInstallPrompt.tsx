'use client';

import React, { useState, useEffect } from 'react';

export const PWAInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isIOSInAppOrChrome, setIsIOSInAppOrChrome] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    // Check if app is already installed in standalone mode
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as any).standalone);
    if (isStandalone) return;

    // Detect iOS (iPhone, iPad, iPod, and iPadOS 13+ reporting as Mac)
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIphoneOrIpad =
      /iphone|ipad|ipod/.test(userAgent) ||
      (/macintosh/.test(userAgent) && navigator.maxTouchPoints > 1);

    if (isIphoneOrIpad) {
      setIsIOS(true);
      const isInAppOrOtherBrowser = /crios|fxios|edgios|zalo|fbav|fban|messenger|line/.test(userAgent);
      setIsIOSInAppOrOtherBrowserSafe(isInAppOrOtherBrowser);
      const dismissed = localStorage.getItem('pwa_prompt_dismissed');
      if (!dismissed) {
        setShowPrompt(true);
      }
    }

    function setIsIOSInAppOrOtherBrowserSafe(val: boolean) {
      setIsIOSInAppOrChrome(val);
    }

    // Listen for beforeinstallprompt event on Android/Chrome/Desktop
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      const dismissed = localStorage.getItem('pwa_prompt_dismissed');
      if (!dismissed) {
        setShowPrompt(true);
      }
    };

    // Custom event to trigger prompt manually from header menu button
    const handleOpenManualPrompt = () => {
      setShowPrompt(true);
      setShowGuide(isIphoneOrIpad);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('open-pwa-install', handleOpenManualPrompt);

    // Register Service Worker on all platforms (including iOS Safari)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('open-pwa-install', handleOpenManualPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowGuide(true);
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowPrompt(false);
      }
      setDeferredPrompt(null);
    } else {
      setShowGuide(true);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setShowGuide(false);
    localStorage.setItem('pwa_prompt_dismissed', 'true');
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 inset-x-4 z-50 max-w-md mx-auto bg-slate-900/95 text-white p-4 rounded-3xl border border-slate-800 shadow-2xl backdrop-blur-md animate-slideUp">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 via-pink-500 to-rose-500 flex items-center justify-center shrink-0 shadow-lg text-white font-black text-xl">
          📱
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="font-extrabold text-sm text-white truncate">Tuyển Dụng Việt App</h4>
          <p className="text-[11px] text-slate-300 leading-snug">
            {isIOS
              ? 'Thêm ứng dụng vào Màn hình chính iPhone để dùng như app thật.'
              : 'Cài đặt ứng dụng lên màn hình điện thoại hoặc máy tính để trải nghiệm mượt mà!'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
          aria-label="Đóng"
        >
          ✕
        </button>
      </div>

      {showGuide ? (
        <div className="mt-3 p-3 bg-slate-800 rounded-2xl text-xs space-y-1.5 text-slate-200 border border-slate-700 animate-fadeIn">
          <p className="font-bold text-amber-300">📌 Hướng dẫn cài đặt trên {isIOS ? 'iPhone / iPad' : 'thiết bị'}:</p>
          {isIOS ? (
            <>
              {isIOSInAppOrChrome && (
                <p className="text-rose-300 font-semibold">
                  • Bạn đang mở trong Zalo/Chrome/Facebook: Hãy bấm biểu tượng <b>Mở bằng Safari</b> (hoặc copy link mở trong <b>Safari</b>) trước.
                </p>
              )}
              <p>1. Mở trang bằng trình duyệt <span className="font-bold text-pink-400">Safari</span> trên iPhone.</p>
              <p>2. Bấm nút <span className="font-bold text-pink-400">Chia sẻ (biểu tượng ô vuông có mũi tên lên ↑)</span> ở thanh dưới cùng.</p>
              <p>3. Cuộn xuống chọn <span className="font-bold text-pink-400">&quot;Thêm vào Màn hình chính&quot; (Add to Home Screen)</span> → bấm <b>Thêm</b>.</p>
            </>
          ) : (
            <>
              <p>1. Trên Chrome máy tính: Bấm biểu tượng <span className="font-bold text-pink-400">Máy tính / Tải về 📥</span> ở góc trên bên phải thanh địa chỉ URL.</p>
              <p>2. Hoặc bấm menu 3 chấm Chrome ➔ Chọn <span className="font-bold text-pink-400">&quot;Cài đặt Tuyển Dụng Việt...&quot;</span> hoặc <span className="font-bold text-pink-400">&quot;Thêm vào màn hình chính&quot;</span>.</p>
            </>
          )}
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={handleInstallClick}
            className="flex-1 py-2.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-400 hover:to-rose-400 text-white font-extrabold text-xs rounded-xl shadow-md transition-all text-center cursor-pointer"
          >
            {isIOS ? 'Xem hướng dẫn cài trên iPhone' : '⚡ Cài đặt App Ngay'}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            Để sau
          </button>
        </div>
      )}
    </div>
  );
};
