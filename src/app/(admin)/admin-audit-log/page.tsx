'use client';

import React, { useState, useEffect, useCallback } from 'react';

interface AuditEntry {
  id: string;
  module: string;
  status: string;
  summary: string;
  reason: string;
  actor: string;
  createdAt: string;
}

export default function AdminAuditLogPage() {
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/governance');
      const json = await res.json();
      if (json?.success && json.data) {
        setAuditLogs(json.data.auditLogs || []);
      }
    } catch { } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filtered = auditLogs.filter((log) => {
    const q = search.toLowerCase().trim();
    return (
      !q ||
      (log.module || '').toLowerCase().includes(q) ||
      (log.summary || '').toLowerCase().includes(q) ||
      (log.reason || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-extrabold text-xs rounded-full mb-2">
            SECURITY &amp; GOVERNANCE AUDIT LOG
          </span>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">
            Nhật ký Bảo mật &amp; Vận hành Hệ thống
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            Ghi nhận toàn bộ thay đổi cấu hình giá gói, tham số AI, đối soát và kiểm soát bảo mật của Quản trị viên.
          </p>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer self-start"
        >
          ↻ Làm mới nhật ký
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 space-y-4 shadow-sm">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo module, nội dung thay đổi, lý do..."
          className="w-full sm:w-96 px-4 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs"
        />

        {loading ? (
          <div className="py-10 text-center text-xs text-gray-400">Đang tải nhật ký hệ thống...</div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-gray-400">Không có bản ghi nhật ký phù hợp.</div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((log) => (
              <div
                key={log.id}
                className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold text-pink-600">{log.module}</span> ·{' '}
                  <span className="font-semibold text-gray-900 dark:text-white">{log.summary}</span>
                  <p className="text-[11px] text-gray-500 mt-1">Lý do: {log.reason}</p>
                </div>
                <span className="font-mono text-[10px] text-gray-400 shrink-0">
                  {log.actor} · {new Date(log.createdAt).toLocaleString('vi-VN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
