'use client';

import React, { useState, useEffect, useCallback } from 'react';

interface BroadcastItem {
  id: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  createdAt?: number;
  time?: string;
}

export default function AdminNotificationsPage() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState<'ALL' | 'Candidate' | 'Recruiter'>('ALL');
  const [link, setLink] = useState('/tim-viec');
  const [sending, setSending] = useState(false);
  const [items, setItems] = useState<BroadcastItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/notifications/broadcast', { cache: 'no-store' });
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setItems(json.data);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/admin/notifications/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, message, targetRole, link }),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        showToast('Đã phát thông báo toàn hệ thống thành công.');
        setTitle('');
        setMessage('');
        loadHistory();
      } else {
        showToast(json?.message || 'Không thể gửi thông báo.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 shadow-sm">
        <span className="inline-block px-3 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-extrabold text-xs rounded-full mb-2 border border-indigo-200 dark:border-indigo-800">
          SYSTEM BROADCAST
        </span>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
          Phát Thông Báo Toàn Hệ Thống
        </h1>
        <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
          Soạn và gửi thông báo thời gian thực (SSE) tới toàn bộ Ứng viên, Nhà tuyển dụng hoặc tất cả người dùng.
        </p>
      </div>

      <form
        onSubmit={handleSend}
        className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 shadow-sm space-y-4 text-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-gray-700 dark:text-slate-200 mb-1.5">
              Đối tượng nhận thông báo
            </label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as 'ALL' | 'Candidate' | 'Recruiter')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-semibold"
            >
              <option value="ALL">Tất cả người dùng (Ứng viên &amp; Nhà tuyển dụng)</option>
              <option value="Candidate">Chỉ Ứng viên</option>
              <option value="Recruiter">Chỉ Nhà tuyển dụng</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-gray-700 dark:text-slate-200 mb-1.5">
              Đường dẫn khi bấm vào thông báo
            </label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="/tim-viec"
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold text-gray-700 dark:text-slate-200 mb-1.5">
            Tiêu đề thông báo
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Cập nhật Điều khoản sử dụng & Bảo mật dữ liệu mới"
            className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 dark:text-slate-200 mb-1.5">
            Nội dung chi tiết
          </label>
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Nhập nội dung thông báo gửi tới người dùng..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 leading-relaxed"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={sending}
            className="px-6 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold shadow-sm cursor-pointer disabled:opacity-50"
          >
            {sending ? 'Đang gửi...' : 'Phát thông báo ngay'}
          </button>
        </div>
      </form>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">
            Thông báo hệ thống gần đây
          </h2>
          <button
            type="button"
            onClick={loadHistory}
            className="px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
          >
            Làm mới
          </button>
        </div>
        {items.length === 0 ? (
          <p className="text-xs text-gray-400 py-4 text-center">Chưa có thông báo nào.</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {items.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-gray-900 dark:text-white">{item.title}</span>
                  <span className="text-[11px] text-gray-400 shrink-0">
                    {item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : item.time || ''}
                  </span>
                </div>
                <p className="text-gray-600 dark:text-slate-300">{item.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-2.5 rounded-full shadow-2xl text-xs font-bold">
          {toast}
        </div>
      )}
    </div>
  );
}
