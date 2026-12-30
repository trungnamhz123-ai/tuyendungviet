'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { exportToExcel } from '@/lib/export/excelExport';

interface AdminApplicationRow {
  id: string;
  jobId: string;
  jobTitle: string;
  candidateName: string;
  candidateEmail: string;
  cvUrl: string;
  status: 'Pending' | 'Reviewed' | 'Approved' | 'Rejected' | string;
  appliedAt: string;
}

export default function AdminApplicationsPage() {
  const [apps, setApps] = useState<AdminApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/applications', { cache: 'no-store' });
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setApps(json.data);
      }
    } catch {
      // Keep previous
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleChangeStatus = async (id: string, nextStatus: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch('/api/admin/applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        setApps((prev) => prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a)));
        showToast(`✅ ${json.message}`);
      } else {
        showToast(`❌ ${json?.message || 'Không thể cập nhật trạng thái.'}`);
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string, candidateName: string) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Bạn có chắc chắn muốn xóa đơn ứng tuyển của "${candidateName}" không?`)
    ) {
      return;
    }
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/applications?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        setApps((prev) => prev.filter((a) => a.id !== id));
        showToast('🗑️ Đã xóa đơn ứng tuyển.');
      } else {
        showToast(`❌ ${json?.message || 'Không thể xóa đơn ứng tuyển.'}`);
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => {
      const matchSearch =
        !q ||
        a.candidateName.toLowerCase().includes(q) ||
        a.candidateEmail.toLowerCase().includes(q) ||
        a.jobTitle.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'ALL' || a.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [apps, search, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: apps.length,
      pending: apps.filter((a) => a.status === 'Pending').length,
      reviewed: apps.filter((a) => a.status === 'Reviewed').length,
      approved: apps.filter((a) => a.status === 'Approved').length,
      rejected: apps.filter((a) => a.status === 'Rejected').length,
    };
  }, [apps]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-extrabold text-xs rounded-full mb-2 border border-pink-200 dark:border-pink-800">
            ADMIN APPLICATION CONTROL
          </span>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            Quản Lý Toàn Bộ Đơn Ứng Tuyển
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            Giám sát, đối soát CV đã nộp, can thiệp cập nhật trạng thái hoặc gỡ đơn ứng tuyển vi phạm trên toàn hệ thống.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const dateStamp = new Date().toISOString().slice(0, 10);
              exportToExcel(`danh-sach-don-ung-tuyen-${dateStamp}.xls`, [
                {
                  name: 'Don_ung_tuyen',
                  headers: ['Ứng viên', 'Email', 'Vị trí ứng tuyển', 'Trạng thái', 'Ngày nộp', 'Link CV'],
                  rows: filtered.map((a) => [
                    a.candidateName,
                    a.candidateEmail,
                    a.jobTitle,
                    a.status,
                    new Date(a.appliedAt).toLocaleString('vi-VN'),
                    a.cvUrl,
                  ]),
                },
              ]);
              showToast('📥 Đã xuất Excel danh sách đơn ứng tuyển!');
            }}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            📥 Xuất Excel
          </button>
          <button
            type="button"
            onClick={loadApplications}
            className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer"
          >
            ↻ Làm mới
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Tổng đơn ứng tuyển', val: counts.total, color: 'text-gray-900 dark:text-white' },
          { label: 'Chờ duyệt', val: counts.pending, color: 'text-amber-600' },
          { label: 'Đã xem', val: counts.reviewed, color: 'text-blue-600' },
          { label: 'Đã chấp nhận / PV', val: counts.approved, color: 'text-emerald-600' },
          { label: 'Từ chối', val: counts.rejected, color: 'text-rose-600' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200/80 dark:border-slate-800"
          >
            <p className="text-xs font-semibold text-gray-500">{kpi.label}</p>
            <p className={`text-2xl font-black mt-1 ${kpi.color}`}>{kpi.val}</p>
          </div>
        ))}
      </div>

      {/* Filter & Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200/80 dark:border-slate-800 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên ứng viên, email, hoặc vị trí tuyển dụng..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="Pending">Chờ duyệt (Pending)</option>
            <option value="Reviewed">Đã xem (Reviewed)</option>
            <option value="Approved">Chấp nhận (Approved)</option>
            <option value="Rejected">Từ chối (Rejected)</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800/80 border-b border-gray-200 dark:border-slate-700 text-[11px] font-bold text-gray-500 uppercase whitespace-nowrap">
                <th className="py-3 px-4">Ứng viên</th>
                <th className="py-3 px-4">Vị trí ứng tuyển</th>
                <th className="py-3 px-4">CV đính kèm</th>
                <th className="py-3 px-4">Ngày nộp</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right">Can thiệp Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gray-400">
                    Đang tải danh sách đơn ứng tuyển...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gray-400">
                    Không có đơn ứng tuyển nào phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 dark:text-white">{app.candidateName}</div>
                      <div className="text-[11px] text-gray-500">{app.candidateEmail}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-gray-800 dark:text-slate-200">
                      {app.jobTitle}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {app.cvUrl ? (
                        <a
                          href={app.cvUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-pink-600 dark:text-pink-400 font-bold hover:underline"
                        >
                          📄 Xem CV
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-gray-500">
                      {new Date(app.appliedAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        value={app.status}
                        disabled={updatingId === app.id}
                        onChange={(e) => handleChangeStatus(app.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-bold text-xs cursor-pointer"
                      >
                        <option value="Pending">Chờ duyệt</option>
                        <option value="Reviewed">Đã xem</option>
                        <option value="Approved">Chấp nhận</option>
                        <option value="Rejected">Từ chối</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={updatingId === app.id}
                        onClick={() => handleDelete(app.id, app.candidateName)}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-600 hover:text-white font-bold cursor-pointer disabled:opacity-50"
                      >
                        🗑️ Xóa
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-2.5 rounded-full shadow-2xl text-xs font-bold">
          {toast}
        </div>
      )}
    </div>
  );
}
