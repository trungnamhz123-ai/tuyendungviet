'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { authStorage } from '@/core/storage/auth.storage';

export function SessionAutoLogoutMonitor() {
  const pathname = usePathname();
  const [enableAutoLogout, setEnableAutoLogout] = useState(true);
  const [timeoutMinutes, setTimeoutMinutes] = useState(30);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const lastActivityRef = useRef<number>(Date.now());
  const loggingOutRef = useRef(false);

  const performAutoLogout = useCallback(async () => {
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    authStorage.clearAuth('candidate');
    authStorage.clearAuth('recruiter');
    authStorage.clearAuth('admin');
    localStorage.removeItem('active_role');
    localStorage.removeItem('auth_remember_me');
    sessionStorage.removeItem('auth_tab_active');
    document.cookie = 'auth_token=; path=/; max-age=0';
    document.cookie = 'user_role=; path=/; max-age=0';
    document.cookie = 'candidate_auth_token=; path=/; max-age=0';
    document.cookie = 'candidate_user_role=; path=/; max-age=0';
    document.cookie = 'recruiter_auth_token=; path=/; max-age=0';
    document.cookie = 'recruiter_user_role=; path=/; max-age=0';
    document.cookie = 'admin_auth_token=; path=/; max-age=0';
    document.cookie = 'admin_user_role=; path=/; max-age=0';
    document.cookie = 'auth_remember_me=; path=/; max-age=0';
    window.location.href = '/login?notice=session_expired';
  }, []);

  useEffect(() => {
    if (pathname === '/login') {
      setIsLoggedIn(false);
      setRemainingSeconds(null);
      return;
    }

    const current =
      authStorage.getUser() ||
      authStorage.getUser('candidate') ||
      authStorage.getUser('recruiter') ||
      authStorage.getUser('admin');

    if (!current) {
      setIsLoggedIn(false);
      setRemainingSeconds(null);
      return;
    }

    // If Remember Me was OFF and tab/browser was closed (sessionStorage cleared), auto-logout immediately
    const rememberFlag = localStorage.getItem('auth_remember_me');
    if (rememberFlag === '0' && !sessionStorage.getItem('auth_tab_active')) {
      performAutoLogout();
      return;
    }

    sessionStorage.setItem('auth_tab_active', '1');
    setIsLoggedIn(true);
    lastActivityRef.current = Date.now();

    fetch('/api/admin/governance')
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data?.sessionSecurity) {
          setEnableAutoLogout(Boolean(json.data.sessionSecurity.enableAutoLogout ?? true));
          setTimeoutMinutes(Math.max(1, Number(json.data.sessionSecurity.sessionTimeoutMinutes ?? 30)));
        }
      })
      .catch(() => {});
  }, [pathname, performAutoLogout]);

  useEffect(() => {
    if (!isLoggedIn || !enableAutoLogout) {
      setRemainingSeconds(null);
      return;
    }

    const totalSec = Math.max(60, timeoutMinutes * 60);
    setRemainingSeconds(totalSec);

    const handleActivity = () => {
      const now = Date.now();
      if (now - lastActivityRef.current > 2500) {
        lastActivityRef.current = now;
        setRemainingSeconds(totalSec);
      }
    };

    window.addEventListener('mousedown', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleActivity, { passive: true });
    window.addEventListener('touchstart', handleActivity, { passive: true });

    const interval = setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - lastActivityRef.current) / 1000);
      const left = Math.max(0, totalSec - elapsedSec);
      setRemainingSeconds(left);
      if (left <= 0) {
        clearInterval(interval);
        performAutoLogout();
      }
    }, 1000);

    return () => {
      window.removeEventListener('mousedown', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      clearInterval(interval);
    };
  }, [isLoggedIn, enableAutoLogout, timeoutMinutes, performAutoLogout]);

  if (!isLoggedIn || !enableAutoLogout || remainingSeconds === null || remainingSeconds > 60) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-900/95 text-white border border-pink-500/50 shadow-2xl text-xs">
      <span className="animate-pulse">⏱️</span>
      <span>
        Tự động đăng xuất sau <strong className="text-pink-400 font-mono">{remainingSeconds}s</strong>
      </span>
      <button
        type="button"
        onClick={() => {
          lastActivityRef.current = Date.now();
          setRemainingSeconds(Math.max(60, timeoutMinutes * 60));
        }}
        className="px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-bold cursor-pointer"
      >
        Gia hạn
      </button>
    </div>
  );
}
