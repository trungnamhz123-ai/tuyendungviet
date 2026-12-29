'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { authStorage } from '@/core/storage/auth.storage';
import { User } from '@/types/common';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'admin';
  content: string;
}

type ChatStatus = 'AI_HANDLING' | 'PENDING_ADMIN' | 'ADMIN_ACTIVE' | 'CLOSED' | 'CLOSED_BY_LOGOUT';

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Xin chào! Tôi là Trợ lý AI Tuyển Dụng Việt. Tôi có thể giúp bạn tìm việc, tối ưu CV chuẩn ATS hoặc kết nối Quản trị viên khi bạn cần hỗ trợ trực tiếp.',
};

const QUICK_PROMPTS = [
  'Gợi ý việc làm từ CV như thế nào?',
  'Cách tạo CV chuẩn ATS',
  'Mẹo phỏng vấn IT hiệu quả',
  'Tôi muốn gặp Quản trị viên hỗ trợ',
];

export function AiChatbox() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [chatStatus, setChatStatus] = useState<ChatStatus>('AI_HANDLING');
  const [messages, setMessages] = useState<Message[]>([]);

  const listRef = useRef<HTMLDivElement>(null);
  const activeTicketRef = useRef<string | null>(null);

  const performHardReset = useCallback((notifyServer: boolean) => {
    const prevTicket = activeTicketRef.current;
    if (notifyServer && prevTicket) {
      fetch(`/api/ai/chat?ticketId=${encodeURIComponent(prevTicket)}`, {
        method: 'DELETE',
        keepalive: true,
      }).catch(() => { });
    }
    activeTicketRef.current = null;
    setTicketId(null);
    setChatStatus('CLOSED_BY_LOGOUT');
    setMessages([]);
    setInput('');
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('ai_chat_ticket_id');
    }
  }, []);

  // Sync auth state + enforce LOCKED_NO_AUTH & RESET_ON_LOGOUT
  useEffect(() => {
    const syncAuth = () => {
      const cookies = typeof document !== 'undefined' ? document.cookie : '';
      const hasRecCookie = /(?:^|;\s*)(?:recruiter_user_role|user_role)=Recruiter(?:;|$)/.test(cookies);
      const hasAdminCookie = /(?:^|;\s*)(?:admin_user_role|user_role)=Admin(?:;|$)/.test(cookies);
      const current =
        authStorage.getUser() ||
        (hasRecCookie ? authStorage.getUser('recruiter') : null) ||
        (hasAdminCookie ? authStorage.getUser('admin') : null) ||
        null;
      setAuthUser(current);

      if (!current) {
        // Unauthenticated or logged out -> wipe history & lock
        performHardReset(Boolean(activeTicketRef.current));
        return;
      }

      // Authenticated -> ensure active session ticket & welcome message
      if (!activeTicketRef.current) {
        const saved = sessionStorage.getItem('ai_chat_ticket_id');
        const nextId = saved || `TKT-${Date.now().toString().slice(-6)}`;
        sessionStorage.setItem('ai_chat_ticket_id', nextId);
        activeTicketRef.current = nextId;
        setTicketId(nextId);
        setChatStatus('AI_HANDLING');
        setMessages((prev) => (prev.length > 0 ? prev : [WELCOME_MESSAGE]));
      }
    };

    syncAuth();

    const onLogout = () => {
      setAuthUser(null);
      performHardReset(true);
    };

    const onOpenChatbox = () => setOpen(true);

    window.addEventListener('open_ai_chatbox', onOpenChatbox);
    window.addEventListener('auth_logout', onLogout);
    window.addEventListener('auth_changed', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('open_ai_chatbox', onOpenChatbox);
      window.removeEventListener('auth_logout', onLogout);
      window.removeEventListener('auth_changed', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, [pathname, performHardReset]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  // Sync active ticket & poll for Admin replies whenever logged in
  useEffect(() => {
    if (!authUser) return;

    const shouldPoll =
      open || chatStatus === 'PENDING_ADMIN' || chatStatus === 'ADMIN_ACTIVE';

    const syncTicket = async () => {
      try {
        const params = new URLSearchParams();
        if (ticketId) params.set('ticketId', ticketId);
        if (authUser.email) params.set('userEmail', authUser.email);

        const res = await fetch(`/api/ai/chat?${params.toString()}`);
        if (res.status === 401) return;
        const json = await res.json();
        if (json?.success && json.data) {
          const ticket = json.data;
          if (ticket.ticketId && ticket.ticketId !== activeTicketRef.current) {
            activeTicketRef.current = ticket.ticketId;
            setTicketId(ticket.ticketId);
            sessionStorage.setItem('ai_chat_ticket_id', ticket.ticketId);
          }
          setChatStatus(ticket.status);
          if (Array.isArray(ticket.messages) && ticket.messages.length > 0) {
            setMessages(
              ticket.messages.map((m: { id: string; sender: 'user' | 'ai' | 'admin'; content: string }) => ({
                id: m.id,
                role: m.sender === 'ai' ? 'assistant' : m.sender,
                content: m.content,
              }))
            );
          }
        }
      } catch { }
    };

    syncTicket();
    if (!shouldPoll) return;

    const interval = setInterval(syncTicket, 3000);
    return () => clearInterval(interval);
  }, [authUser, ticketId, open, chatStatus]);

  const sendMessage = async (textOverride?: string) => {
    // Hard guard: DISABLE_CHAT_INPUT when unauthenticated
    if (!authUser) return;

    // If previous session was closed by Admin, start a fresh ticket automatically
    let currentTicketId = ticketId;
    if (!currentTicketId || chatStatus === 'CLOSED' || chatStatus === 'CLOSED_BY_LOGOUT') {
      currentTicketId = `TKT-${Date.now().toString().slice(-6)}`;
      activeTicketRef.current = currentTicketId;
      setTicketId(currentTicketId);
      setChatStatus('AI_HANDLING');
      sessionStorage.setItem('ai_chat_ticket_id', currentTicketId);
    }

    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', content: text };
    const nextMessages =
      chatStatus === 'CLOSED' || chatStatus === 'CLOSED_BY_LOGOUT'
        ? [WELCOME_MESSAGE, userMsg]
        : [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const role = authUser.role === 'Recruiter' ? 'RECRUITER' : 'CANDIDATE';
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: currentTicketId,
          userId: authUser.id || authUser.email,
          userEmail: authUser.email,
          userName: authUser.name || authUser.email.split('@')[0],
          role,
          pathname,
          messages: nextMessages
            .filter((m) => m.role !== 'admin')
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const json = await res.json();

      if (res.status === 401 || json?.sessionState === 'LOCKED_NO_AUTH') {
        performHardReset(false);
        setAuthUser(null);
        return;
      }

      if (json?.ticketId) {
        activeTicketRef.current = json.ticketId;
        setTicketId(json.ticketId);
        sessionStorage.setItem('ai_chat_ticket_id', json.ticketId);
      }
      if (json?.status) {
        setChatStatus(json.status);
      }

      if (!json?.skipAiReply && json?.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: json.reply,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: 'Không thể kết nối máy chủ AI. Bạn vui lòng thử lại sau nhé.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const resetChat = () => {
    if (!authUser) return;
    const freshId = `TKT-${Date.now().toString().slice(-6)}`;
    sessionStorage.setItem('ai_chat_ticket_id', freshId);
    activeTicketRef.current = freshId;
    setTicketId(freshId);
    setChatStatus('AI_HANDLING');
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        content: 'Cuộc trò chuyện đã được làm mới. Bạn cần tôi hỗ trợ gì tiếp theo?',
      },
    ]);
  };

  const bottomOffset = pathname === '/tao-cv' ? 'bottom-20 right-6' : 'bottom-5 right-5';
  const isLocked = !authUser;

  const statusText = isLocked
    ? 'Yêu cầu đăng nhập (LOCKED_GUEST)'
    : chatStatus === 'PENDING_ADMIN'
    ? 'Đang chờ Quản trị viên...'
    : chatStatus === 'ADMIN_ACTIVE'
    ? 'Quản trị viên đang hỗ trợ'
    : chatStatus === 'CLOSED' || chatStatus === 'CLOSED_BY_LOGOUT'
    ? 'Phiên hỗ trợ đã đóng'
    : 'AI sẵn sàng hỗ trợ 24/7';

  const isAdminRoute =
    pathname?.startsWith('/dashboard') ||
    pathname?.startsWith('/users') ||
    pathname?.startsWith('/companies') ||
    pathname?.startsWith('/contacts') ||
    pathname?.startsWith('/resumes') ||
    pathname?.startsWith('/thanh-toan') ||
    pathname?.startsWith('/admin');

  if (isAdminRoute || authUser?.role === 'Admin') {
    return null;
  }

  return (
    <div className={`fixed ${bottomOffset} z-50 print:hidden`}>
      {open && (
        <div className="mb-3 w-[330px] sm:w-[375px] h-[480px] max-h-[78vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-pink-100 dark:border-slate-800 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-[#b10e6b] via-[#d23284] to-pink-500 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center text-lg shrink-0">
                {isLocked ? '🔒' : chatStatus === 'ADMIN_ACTIVE' ? '🛡️' : '🤖'}
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-extrabold leading-tight truncate">Trợ Lý Tuyển Dụng AI</h3>
                <div className="flex items-center gap-1.5 text-[10px] text-pink-100">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isLocked
                        ? 'bg-rose-300'
                        : chatStatus === 'PENDING_ADMIN'
                        ? 'bg-amber-300 animate-pulse'
                        : 'bg-emerald-300 animate-pulse'
                    }`}
                  />
                  <span className="truncate">{statusText}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {!isLocked && chatStatus === 'AI_HANDLING' && (
                <button
                  type="button"
                  onClick={() => sendMessage('Tôi muốn gặp Quản trị viên hỗ trợ trực tiếp')}
                  title="Kết nối Quản trị viên"
                  className="px-2 py-1 rounded-full bg-white/20 hover:bg-white/30 text-[10px] font-bold cursor-pointer"
                >
                  Gặp QTV
                </button>
              )}
              {!isLocked && (
                <button
                  type="button"
                  onClick={resetChat}
                  title="Làm mới hội thoại"
                  className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center text-xs cursor-pointer"
                >
                  ↻
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Thu gọn"
                className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Body: LOCKED_NO_AUTH vs ACTIVE_SESSION */}
          {isLocked ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-[#fff8fa] dark:bg-slate-950/60 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-[#b10e6b] dark:text-pink-300 flex items-center justify-center text-3xl shadow-sm">
                🔐
              </div>
              <div className="space-y-1.5">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-extrabold uppercase">
                  LOCKED_NO_AUTH
                </span>
                <p className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white leading-relaxed">
                  Bạn chưa đăng nhập. Vui lòng đăng nhập tài khoản để sử dụng tính năng Chatbox hỗ trợ.
                </p>
              </div>
              <Link
                href={`/login?from=${encodeURIComponent(pathname || '/')}`}
                onClick={() => setOpen(false)}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#b10e6b] to-pink-500 text-white text-xs font-bold shadow-md hover:opacity-95 transition-opacity"
              >
                Đăng nhập ngay →
              </Link>
            </div>
          ) : (
            <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#fff8fa] dark:bg-slate-950/60">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-gradient-to-r from-[#b10e6b] to-pink-500 text-white rounded-br-sm shadow-sm'
                        : m.role === 'admin'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 rounded-bl-sm shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 border border-pink-100/80 dark:border-slate-800 rounded-bl-sm shadow-xs'
                    }`}
                  >
                    {m.role === 'admin' && (
                      <div className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 mb-0.5">
                        🛡️ Quản trị viên
                      </div>
                    )}
                    {m.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 text-xs text-gray-500 dark:text-slate-400">
                    {chatStatus === 'PENDING_ADMIN' || chatStatus === 'ADMIN_ACTIVE'
                      ? 'Đang gửi tin nhắn tới Quản trị viên...'
                      : 'AI đang soạn câu trả lời...'}
                  </div>
                </div>
              )}

              {messages.length === 1 && !loading && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="px-2.5 py-1 rounded-full bg-pink-100/70 dark:bg-slate-800 hover:bg-pink-200 dark:hover:bg-slate-700 text-[#8c0053] dark:text-pink-300 text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Closed session banner */}
          {!isLocked && (chatStatus === 'CLOSED' || chatStatus === 'CLOSED_BY_LOGOUT') && (
            <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/50 border-t border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              <span>🔒 Phiên hỗ trợ này đã đóng.</span>
              <button
                type="button"
                onClick={resetChat}
                className="px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold hover:bg-amber-700 cursor-pointer"
              >
                Phiên mới
              </button>
            </div>
          )}

          {/* Input (DISABLE_CHAT_INPUT when unauthenticated) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white dark:bg-slate-900 border-t border-pink-100 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              disabled={isLocked}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isLocked
                  ? 'Vui lòng đăng nhập để chat...'
                  : chatStatus === 'PENDING_ADMIN' || chatStatus === 'ADMIN_ACTIVE'
                  ? 'Nhắn tin trực tiếp với Quản trị viên...'
                  : 'Nhập câu hỏi của bạn...'
              }
              className="flex-1 px-3.5 py-2 rounded-full bg-pink-50/60 dark:bg-slate-800 border border-pink-100 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-pink-400 disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              disabled={isLocked || !input.trim() || loading}
              className="px-4 py-2 rounded-full bg-[#b10e6b] hover:bg-[#d23284] text-white text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Gửi
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? 'Đóng chatbox trợ lý AI' : 'Mở chatbox trợ lý AI'}
          title={open ? 'Đóng Chat AI' : 'Chat AI'}
          className="w-14 h-14 rounded-full bg-gradient-to-r from-[#b10e6b] via-[#d23284] to-pink-500 hover:scale-105 text-white shadow-xl shadow-pink-400/30 flex items-center justify-center transition-all cursor-pointer"
        >
          <span className="text-2xl leading-none">{open ? '✕' : isLocked ? '🔒' : '💬'}</span>
        </button>
      </div>
    </div>
  );
}
