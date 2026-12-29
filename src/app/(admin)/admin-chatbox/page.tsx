'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { ChatTicket, ChatTicketStatus, ChatPriority } from '@/lib/chat/handoffStore';

const PRIORITY_BADGE: Record<ChatPriority, string> = {
  URGENT: 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  HIGH: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  NORMAL: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  LOW: 'bg-gray-100 text-gray-600 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

const STATUS_LABEL: Record<ChatTicketStatus, { label: string; cls: string }> = {
  PENDING_ADMIN: {
    label: 'Chờ QTV tiếp nhận',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  ADMIN_ACTIVE: {
    label: 'QTV đang hỗ trợ',
    cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  AI_HANDLING: {
    label: 'AI đang xử lý',
    cls: 'bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300',
  },
  CLOSED: {
    label: 'Đã đóng',
    cls: 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-400',
  },
  CLOSED_BY_LOGOUT: {
    label: 'Ngắt kết nối (Đăng xuất)',
    cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  },
};

export default function AdminChatboxPage() {
  const [tickets, setTickets] = useState<ChatTicket[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'queue' | 'all' | 'closed'>('queue');
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const messagesListRef = useRef<HTMLDivElement>(null);

  const fetchTickets = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/chatbox');
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setTickets(json.data);
      }
    } catch { }
  }, []);

  useEffect(() => {
    fetchTickets();
    const timer = setInterval(fetchTickets, 4000);
    return () => clearInterval(timer);
  }, [fetchTickets]);

  const filteredTickets = useMemo(() => {
    if (filter === 'queue') {
      return tickets.filter((t) => t.status === 'PENDING_ADMIN' || t.status === 'ADMIN_ACTIVE');
    }
    if (filter === 'closed') {
      return tickets.filter((t) => t.status === 'CLOSED' || t.status === 'CLOSED_BY_LOGOUT');
    }
    return tickets;
  }, [tickets, filter]);

  const selectedTicket = useMemo(
    () => filteredTickets.find((t) => t.ticketId === selectedId) || filteredTickets[0] || null,
    [selectedId, filteredTickets]
  );

  useEffect(() => {
    if (messagesListRef.current) {
      messagesListRef.current.scrollTop = messagesListRef.current.scrollHeight;
    }
  }, [selectedTicket?.ticketId, selectedTicket?.messages.length]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch('/api/admin/chatbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: selectedTicket.ticketId,
          message: replyText.trim(),
        }),
      });
      const json = await res.json();
      if (json?.success && json.data) {
        setTickets((prev) => prev.map((t) => (t.ticketId === json.data.ticketId ? json.data : t)));
        setReplyText('');
      }
    } finally {
      setSending(false);
    }
  };

  const handleUpdateStatus = async (status: ChatTicketStatus) => {
    if (!selectedTicket) return;
    const res = await fetch('/api/admin/chatbox', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketId: selectedTicket.ticketId, status }),
    });
    const json = await res.json();
    if (json?.success && json.data) {
      setTickets((prev) => prev.map((t) => (t.ticketId === json.data.ticketId ? json.data : t)));
      if (status === 'CLOSED') {
        setActionNotice(`Đã đóng phiên ${selectedTicket.ticketId} thành công.`);
        if (filter === 'queue') {
          setSelectedId(null);
        }
      } else if (status === 'AI_HANDLING') {
        setActionNotice(`Đã chuyển phiên ${selectedTicket.ticketId} lại cho Trợ lý AI.`);
        if (filter === 'queue') {
          setSelectedId(null);
        }
      }
      setTimeout(() => setActionNotice(null), 3500);
    }
  };

  const pendingCount = tickets.filter((t) => t.status === 'PENDING_ADMIN').length;
  const queueCount = tickets.filter((t) => t.status === 'PENDING_ADMIN' || t.status === 'ADMIN_ACTIVE').length;
  const closedCount = tickets.filter((t) => t.status === 'CLOSED' || t.status === 'CLOSED_BY_LOGOUT').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-sm">
        <div>
          <span className="inline-block px-3 py-1 bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-extrabold text-xs rounded-full mb-2 border border-pink-200 dark:border-pink-800">
            ADMIN_PORTAL &gt; CHATBOX_MANAGEMENT
          </span>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">
            Quản lý Chatbox &amp; Tiếp nhận Hỗ trợ Trực tiếp
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            Các phiên hội thoại được AI Chat Router bàn giao khi người dùng yêu cầu gặp QTV hoặc phát sinh vấn đề nhạy cảm.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-800 dark:text-amber-300">
            ⏳ Đang chờ tiếp nhận: {pendingCount}
          </div>
          <button
            type="button"
            onClick={fetchTickets}
            className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            ↻ Làm mới
          </button>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          ✅ {actionNotice}
        </div>
      )}

      {/* 2-Column Chatbox Desk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Queue List */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center gap-2">
            {[
              { key: 'queue', label: `Cần hỗ trợ trực tiếp (${queueCount})` },
              { key: 'all', label: `Tất cả (${tickets.length})` },
              { key: 'closed', label: `Đã đóng (${closedCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key as 'queue' | 'all' | 'closed')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  filter === tab.key
                    ? 'bg-pink-600 text-white'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-pink-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="divide-y divide-gray-100 dark:divide-slate-800 max-h-[580px] overflow-y-auto">
            {filteredTickets.length === 0 ? (
              <div className="p-10 text-center text-xs text-gray-400">
                Chưa có phiên hội thoại nào trong mục này.
              </div>
            ) : (
              filteredTickets.map((t) => {
                const isSelected = selectedTicket?.ticketId === t.ticketId;
                const st = STATUS_LABEL[t.status];
                return (
                  <button
                    key={t.ticketId}
                    type="button"
                    onClick={() => setSelectedId(t.ticketId)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-pink-50/70 dark:bg-pink-950/30 border-l-4 border-pink-600'
                        : 'hover:bg-gray-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-gray-900 dark:text-white">
                        {t.ticketId} · {t.userName}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${PRIORITY_BADGE[t.priority]}`}>
                        {t.priority}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {t.role}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${st.cls}`}>{st.label}</span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-slate-400 line-clamp-2">{t.aiSummary}</p>
                    <span className="text-[10px] text-gray-400 mt-1 block">
                      Cập nhật: {new Date(t.updatedAt).toLocaleTimeString('vi-VN')}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Active Conversation */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-sm flex flex-col min-h-[580px]">
          {!selectedTicket ? (
            <div className="flex-1 flex items-center justify-center p-10 text-xs text-gray-400">
              Chọn một phiên hội thoại bên trái để xem ngữ cảnh và phản hồi trực tiếp.
            </div>
          ) : (
            <>
              {/* Ticket Header + Payload Info */}
              <div className="p-5 border-b border-gray-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
                        {selectedTicket.userName}
                      </h2>
                      <span className="font-mono text-xs text-gray-500">({selectedTicket.userEmail})</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${STATUS_LABEL[selectedTicket.status].cls}`}>
                        {STATUS_LABEL[selectedTicket.status].label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                      Ticket: <strong className="font-mono">{selectedTicket.ticketId}</strong> · Role:{' '}
                      <strong>{selectedTicket.role}</strong> · Priority: <strong>{selectedTicket.priority}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={selectedTicket.status === 'AI_HANDLING'}
                      onClick={() => handleUpdateStatus('AI_HANDLING')}
                      className="px-3 py-1.5 rounded-xl bg-pink-50 dark:bg-pink-950/50 text-pink-700 dark:text-pink-300 text-xs font-bold hover:bg-pink-100 disabled:opacity-40 cursor-pointer"
                    >
                      Chuyển lại cho AI
                    </button>
                    <button
                      type="button"
                      disabled={selectedTicket.status === 'CLOSED' || selectedTicket.status === 'CLOSED_BY_LOGOUT'}
                      onClick={() => handleUpdateStatus('CLOSED')}
                      className="px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 text-xs font-bold hover:bg-gray-200 disabled:opacity-40 cursor-pointer"
                    >
                      {selectedTicket.status === 'CLOSED' || selectedTicket.status === 'CLOSED_BY_LOGOUT'
                        ? 'Đã đóng'
                        : 'Đóng phiên'}
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                  <strong>AI_Summary:</strong> {selectedTicket.aiSummary}
                </div>
              </div>

              {/* Messages */}
              <div
                ref={messagesListRef}
                className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px] bg-gray-50/50 dark:bg-slate-950/40"
              >
                {selectedTicket.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        m.sender === 'admin'
                          ? 'bg-pink-600 text-white rounded-br-sm'
                          : m.sender === 'ai'
                          ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 border border-purple-200 dark:border-purple-800'
                          : 'bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 border border-gray-200 dark:border-slate-700 rounded-bl-sm'
                      }`}
                    >
                      <div className="text-[10px] font-bold opacity-75 mb-0.5 uppercase">
                        {m.sender === 'admin' ? '🛡️ Quản trị viên' : m.sender === 'ai' ? '🤖 AI Router' : `👤 ${selectedTicket.userName}`}
                      </div>
                      <p className="whitespace-pre-line">{m.content}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Admin Reply Input */}
              <form
                onSubmit={handleSendReply}
                className="p-4 border-t border-gray-100 dark:border-slate-800 flex items-center gap-3"
              >
                <input
                  type="text"
                  disabled={selectedTicket.status === 'CLOSED' || selectedTicket.status === 'CLOSED_BY_LOGOUT'}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    selectedTicket.status === 'CLOSED' || selectedTicket.status === 'CLOSED_BY_LOGOUT'
                      ? 'Phiên hỗ trợ này đã đóng'
                      : 'Nhập phản hồi trực tiếp từ Quản trị viên...'
                  }
                  className="flex-1 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-pink-400 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={
                    selectedTicket.status === 'CLOSED' ||
                    selectedTicket.status === 'CLOSED_BY_LOGOUT' ||
                    !replyText.trim() ||
                    sending
                  }
                  className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {sending ? 'Đang gửi...' : 'Gửi phản hồi'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
