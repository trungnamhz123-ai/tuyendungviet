'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { authStorage } from '@/core/storage/auth.storage';

export interface RealtimeNotificationItem {
  id: string;
  title: string;
  message: string;
  type?: string;
  time: string;
  isRead: boolean;
  link?: string;
  createdAt?: number;
}

const TYPE_ICON: Record<string, string> = {
  job: '💼',
  application: '📩',
  ai: '⚡',
  cv: '✨',
  system: '🔔',
};

export function NotificationBell({ email: propEmail }: { email?: string | null } = {}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<RealtimeNotificationItem[]>([]);
  const [connected, setConnected] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncAuth = () => {
      if (propEmail !== undefined) {
        if (!propEmail) {
          setUserEmail(null);
          setItems([]);
          setConnected(false);
          setOpen(false);
          return;
        }
        setUserEmail(propEmail);
        return;
      }

      const currentUser = authStorage.getUser();
      if (!currentUser?.email) {
        setUserEmail(null);
        setItems([]);
        setConnected(false);
        setOpen(false);
        return;
      }
      setUserEmail(currentUser.email);
    };

    syncAuth();
    window.addEventListener('auth_changed', syncAuth);
    window.addEventListener('auth_logout', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('auth_changed', syncAuth);
      window.removeEventListener('auth_logout', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, [propEmail]);

  useEffect(() => {
    if (!userEmail) return;
    let active = true;
    const emailQuery = `?email=${encodeURIComponent(userEmail)}`;

    // 1. Load initial user notifications (only when authenticated)
    fetch(`/api/notifications${emailQuery}`)
      .then((r) => r.json())
      .then((json) => {
        if (active && json?.success && Array.isArray(json.data)) {
          setItems(json.data);
        }
      })
      .catch(() => { });

    // 2. Subscribe to real-time user SSE stream with auto-reconnect & clean teardown
    let es: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let retryDelay = 2000;

    const connectSse = () => {
      if (!active) return;
      es = new EventSource(`/api/notifications/stream${emailQuery}`);
      es.onopen = () => {
        if (active) {
          setConnected(true);
          retryDelay = 2000;
        }
      };
      es.onmessage = (event) => {
        if (!active) return;
        try {
          const data = JSON.parse(event.data);
          if (data?.type === 'CONNECTED') {
            setConnected(true);
            return;
          }
          if (data?.id && data?.title) {
            setItems((prev) => {
              if (prev.some((x) => x.id === data.id)) return prev;
              return [data as RealtimeNotificationItem, ...prev].slice(0, 30);
            });
          }
        } catch { }
      };
      es.onerror = () => {
        if (!active) return;
        setConnected(false);
        es?.close();
        es = null;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
          retryDelay = Math.min(30000, retryDelay * 2);
          connectSse();
        }, retryDelay);
      };
    };

    connectSse();

    const handlePageUnload = () => {
      es?.close();
      es = null;
    };

    // 3. Also listen to client-side instant notifications (e.g. AI scan / CV save)
    const onCustomNotif = (e: Event) => {
      const detail = (e as CustomEvent<Partial<RealtimeNotificationItem>>).detail;
      if (!detail?.title) return;
      const item: RealtimeNotificationItem = {
        id: `local-${Date.now()}`,
        title: detail.title,
        message: detail.message || '',
        type: detail.type || 'ai',
        time: 'Vừa xong',
        isRead: false,
        link: detail.link,
        createdAt: Date.now(),
      };
      setItems((prev) => [item, ...prev].slice(0, 30));
    };

    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('candidate_notification', onCustomNotif);
    window.addEventListener('beforeunload', handlePageUnload);
    document.addEventListener('mousedown', onClickOutside);

    return () => {
      active = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      es?.close();
      window.removeEventListener('candidate_notification', onCustomNotif);
      window.removeEventListener('beforeunload', handlePageUnload);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [userEmail]);

  // Chưa đăng nhập -> không hiển thị chuông thông báo
  if (!userEmail) {
    return null;
  }

  const unreadCount = items.filter((i) => !i.isRead).length;

  const markAllRead = async () => {
    setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
    const email = userEmail || authStorage.getUser()?.email;
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 'all', email }),
      });
    } catch { }
  };

  const markOneRead = async (item: RealtimeNotificationItem) => {
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isRead: true } : i)));
    setOpen(false);
    if (item.link === '#open-chatbox' || item.title.toLowerCase().includes('chatbox')) {
      window.dispatchEvent(new CustomEvent('open_ai_chatbox'));
    }
    if (!item.id.startsWith('local-')) {
      const email = userEmail || authStorage.getUser()?.email;
      try {
        await fetch('/api/notifications', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id, email }),
        });
      } catch { }
    }
  };

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title="Thông báo thời gian thực"
        aria-label="Thông báo thời gian thực"
        className="w-9 h-9 rounded-full bg-pink-50 dark:bg-slate-800 border border-pink-100 dark:border-slate-700 flex items-center justify-center text-pink-600 dark:text-pink-400 hover:bg-pink-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
      >
        <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
      </button>
      {unreadCount > 0 && (
        <span className="pointer-events-none absolute -top-1 -right-1 z-10 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] leading-none font-black rounded-full flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-slate-900">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-pink-100 dark:border-slate-800 z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-pink-50 dark:border-slate-800 flex items-center justify-between bg-pink-50/40 dark:bg-slate-800/60">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-gray-900 dark:text-white">Thông báo</span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  connected
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-500'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-500 animate-ping' : 'bg-gray-400'}`} />
                {connected ? 'Live' : 'Offline'}
              </span>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-[11px] font-bold text-[#b10e6b] dark:text-pink-400 hover:underline cursor-pointer"
              >
                Đánh dấu đã đọc ({unreadCount})
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-pink-50 dark:divide-slate-800">
            {items.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400">Chưa có thông báo mới.</div>
            ) : (
              items.map((item) => {
                const icon = TYPE_ICON[item.type || 'system'] || '🔔';
                const content = (
                  <div
                    className={`px-4 py-3 flex items-start gap-3 transition-colors hover:bg-pink-50/50 dark:hover:bg-slate-800/70 ${
                      !item.isRead ? 'bg-pink-50/30 dark:bg-rose-950/20' : ''
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-[#b10e6b] dark:text-pink-300 flex items-center justify-center text-sm shrink-0">
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{item.title}</p>
                        {!item.isRead && <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-gray-600 dark:text-slate-400 leading-relaxed mt-0.5">
                        {item.message}
                      </p>
                      <span className="text-[10px] text-gray-400 mt-1 block">{item.time}</span>
                    </div>
                  </div>
                );

                return item.link && item.link !== '#open-chatbox' ? (
                  <Link key={item.id} href={item.link} onClick={() => markOneRead(item)} className="block">
                    {content}
                  </Link>
                ) : (
                  <button key={item.id} type="button" onClick={() => markOneRead(item)} className="w-full text-left cursor-pointer">
                    {content}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
