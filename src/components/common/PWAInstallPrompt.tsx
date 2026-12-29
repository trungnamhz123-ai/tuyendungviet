'use client';

import React, { useState, useEffect } from 'react';

export const PWAInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    // Check if app is already installed in standalone mode
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
    if (isStandalone) return;

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIphoneOrIpad = /iphone|ipad|ipod/.test(userAgent);
    if (isIphoneOrIpad) {
      setIsIOS(true);
      const dismissed = localStorage.getItem('pwa_prompt_dismissed');
      if (!dismissed) {
        setShowPrompt(true);
      }
      return;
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
      setShowGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('open-pwa-install', handleOpenManualPrompt);

    // Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then(() => console.log('PWA Service Worker registered successfully'))
        .catch((err) => console.log('Service Worker registration failed:', err));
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
        {/* App Logo Icon */}
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 via-pink-500 to-rose-500 flex items-center justify-center shrink-0 shadow-lg text-white font-black text-xl">
          📱
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="font-extrabold text-sm text-white truncate">Tuyển Dụng Việt App</h4>
          <p className="text-[11px] text-slate-300 leading-snug">
            Cài đặt ứng dụng lên màn hình điện thoại hoặc máy tính để trải nghiệm mượt mà không cần mở trình duyệt!
          </p>
        </div>

        {/* Dismiss Button */}
        <button
          onClick={handleDismiss}
          className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
          aria-label="Đóng"
        >
          ✕
        </button>
      </div>

      {/* Instructions Guide */}
      {showGuide ? (
        <div className="mt-3 p-3 bg-slate-800 rounded-2xl text-xs space-y-1.5 text-slate-200 border border-slate-700 animate-fadeIn">
          <p className="font-bold text-amber-300">📌 Hướng dẫn cài đặt ứng dụng:</p>
          {isIOS ? (
            <>
              <p>1. Trên Safari iPhone: Bấm nút <span className="font-bold text-pink-400">Chia sẻ (Share)</span> ở thanh dưới cùng.</p>
              <p>2. Cuộn xuống chọn <span className="font-bold text-pink-400">"Thêm vào Màn hình chính" (Add to Home Screen)</span>.</p>
            </>
          ) : (
            <>
              <p>1. Trên Chrome máy tính: Bấm biểu tượng <span className="font-bold text-pink-400">Máy tính / Tải về 📥</span> ở góc trên bên phải thanh địa chỉ URL.</p>
              <p>2. Hoặc bấm menu 3 chấm Chrome ➔ Chọn <span className="font-bold text-pink-400">"Cài đặt Tuyển Dụng Việt..."</span> hoặc <span className="font-bold text-pink-400">"Thêm vào màn hình chính"</span>.</p>
            </>
          )}
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2">
          <button
            onClick={handleInstallClick}
            className="flex-1 py-2.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-400 hover:to-rose-400 text-white font-extrabold text-xs rounded-xl shadow-md transition-all text-center"
          >
            {isIOS ? 'Xem hướng dẫn cài trên iPhone' : '⚡ Cài đặt App Ngay'}
          </button>
          <button
            onClick={handleDismiss}
            className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors"
          >
            Để sau
          </button>
        </div>
      )}
    </div>
  );
};
