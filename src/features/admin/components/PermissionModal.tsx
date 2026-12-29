'use client';

import React, { useState, useEffect } from 'react';
import { User, AllowedPortal } from '@/types/common';

interface PermissionModalProps {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (userId: string, allowedPortals: AllowedPortal[]) => Promise<unknown>;
}

/** Thông tin hiển thị cho từng portal */
const PORTAL_INFO: Record<AllowedPortal, { label: string; desc: string; icon: string; color: string }> = {
  admin: {
    label: 'Cổng Quản Trị (Admin)',
    desc: 'Truy cập Dashboard, Quản lý users, Jobs, Báo cáo thống kê',
    icon: '🛡️',
    color: 'rose',
  },
  recruiter: {
    label: 'Cổng Nhà Tuyển Dụng',
    desc: 'Truy cập trang đăng tin, quản lý ứng viên, hồ sơ công ty',
    icon: '🏢',
    color: 'blue',
  },
  candidate: {
    label: 'Cổng Ứng Viên',
    desc: 'Tìm việc làm, nộp hồ sơ, quản lý CV và danh sách yêu thích',
    icon: '👤',
    color: 'emerald',
  },
};

/** Quyền mặc định theo role (không có allowedPortals) */
const DEFAULT_PORTALS: Record<string, AllowedPortal[]> = {
  Admin: ['admin'],
  Recruiter: ['recruiter'],
  Candidate: ['candidate'],
};

export const PermissionModal: React.FC<PermissionModalProps> = ({ user, isOpen, onClose, onSave }) => {
  const [selected, setSelected] = useState<AllowedPortal[]>([]);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  /* Khởi tạo lại khi mở modal với user mới */
  useEffect(() => {
    if (user && isOpen) {
      setResult(null);
      // Nếu chưa có allowedPortals → hiển thị quyền mặc định
      setSelected(user.allowedPortals ?? DEFAULT_PORTALS[user.role] ?? []);
    }
  }, [user, isOpen]);

  if (!isOpen || !user) return null;

  const toggle = (portal: AllowedPortal) => {
    setSelected((prev) =>
      prev.includes(portal) ? prev.filter((p) => p !== portal) : [...prev, portal]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setResult(null);
    try {
      const res = await onSave(user.id, selected) as { success: boolean; message?: string };
      if (res?.success) {
        setResult({ ok: true, msg: '✅ Đã lưu phân quyền thành công!' });
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setResult({ ok: false, msg: (res as { message?: string })?.message || '❌ Lưu thất bại' });
      }
    } catch {
      setResult({ ok: false, msg: '❌ Lỗi kết nối server' });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSelected(DEFAULT_PORTALS[user.role] ?? []);
  };

  const colorMap: Record<string, string> = {
    rose: 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 ring-rose-500/30',
    blue: 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/40 ring-blue-500/30',
    emerald: 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 ring-emerald-500/30',
  };
  const checkMap: Record<string, string> = {
    rose: 'bg-rose-600 border-rose-600',
    blue: 'bg-blue-600 border-blue-600',
    emerald: 'bg-emerald-600 border-emerald-600',
  };

  return (
    /* Overlay */
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-slate-700 w-full max-w-lg">
        
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-100 dark:border-slate-800">
          <div>
            <span className="inline-block px-2.5 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold rounded-full border border-indigo-200 dark:border-indigo-800 mb-2">
              Phân Quyền Truy Cập
            </span>
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">🔐 Cấu hình cổng đăng nhập</h2>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
              Tài khoản: <strong className="text-gray-800 dark:text-slate-200">{user.email}</strong>
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center justify-center transition-colors text-sm font-bold dark:text-white"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-3">
          <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mb-4">
            Chọn cổng mà tài khoản này được phép đăng nhập. Bỏ chọn tất cả = khôi phục quyền mặc định theo vai trò.
          </p>

          {(Object.keys(PORTAL_INFO) as AllowedPortal[]).map((portal) => {
            const info = PORTAL_INFO[portal];
            const isChecked = selected.includes(portal);
            const isDefaultForRole = portal === user.role.toLowerCase();

            return (
              <label
                key={portal}
                className={`flex items-start gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  isChecked
                    ? `${colorMap[info.color]} ring-2`
                    : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-gray-300 dark:hover:border-slate-600'
                }`}
              >
                {/* Checkbox */}
                <div className="pt-0.5">
                  <div
                    className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all shrink-0 ${
                      isChecked
                        ? checkMap[info.color]
                        : 'border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                    }`}
                  >
                    {isChecked && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <input type="checkbox" className="sr-only" checked={isChecked} onChange={() => toggle(portal)} />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{info.icon}</span>
                    <span className="font-extrabold text-sm text-gray-900 dark:text-white">{info.label}</span>
                    {isDefaultForRole && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 rounded-full font-bold">
                        Mặc định
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">{info.desc}</p>
                </div>
              </label>
            );
          })}

          {/* Result message */}
          {result && (
            <div className={`text-xs font-bold px-4 py-2.5 rounded-xl mt-2 ${
              result.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
            }`}>
              {result.msg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 pb-6">
          <button
            onClick={handleReset}
            className="text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white underline underline-offset-2 transition-colors"
          >
            ↺ Khôi phục mặc định
          </button>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
            >
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60 flex items-center gap-1.5"
            >
              {saving ? (
                <>
                  <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Đang lưu...
                </>
              ) : (
                <>🔐 Lưu phân quyền</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

