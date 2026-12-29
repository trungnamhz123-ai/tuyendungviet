'use client';

import React from 'react';
import { useAdmin } from '@/features/admin/hooks/useAdmin';
import { ContactTable } from '@/features/admin/components/ContactTable';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';

export default function ContactsPage() {
  const { contacts, loading, error, updateContactStatus, deleteContact, refresh } = useAdmin();

  if (loading) {
    return <Loading text="Đang tải danh sách yêu cầu liên hệ..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refresh} />;
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ── HEADER BANNER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-sm">
        <div>
          <span className="inline-block px-3 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-extrabold text-xs rounded-full mb-2 border border-indigo-200 dark:border-indigo-800">
            Hộp Thư Tiếp Nhận 24/7
          </span>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            Quản Lý Liên Hệ &amp; Chăm Sóc Khách Hàng
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 font-medium">
            Theo dõi, xử lý và cập nhật tiến độ giải quyết thắc mắc từ <strong>Ứng viên</strong>, <strong>Doanh nghiệp</strong> và <strong>Đối tác hợp tác</strong>.
          </p>
        </div>

        <button
          onClick={refresh}
          className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 text-xs font-bold rounded-xl border border-gray-200 dark:border-slate-700 transition-colors"
          title="Tải lại danh sách"
        >
          <svg className="w-3.5 h-3.5 text-gray-500 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Làm mới
        </button>
      </div>

      {/* ── CONTACT TABLE COMPONENT ── */}
      <ContactTable
        contacts={contacts}
        onUpdateStatus={updateContactStatus}
        onDeleteContact={deleteContact}
      />
    </div>
  );
}
