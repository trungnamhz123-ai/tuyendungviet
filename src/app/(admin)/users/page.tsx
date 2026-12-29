'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAdmin } from '@/features/admin/hooks/useAdmin';
import { UserTable } from '@/features/admin/components/UserTable';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';

function UsersPageContent() {
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role');
  const initialRole =
    roleParam === 'Candidate' || roleParam === 'Recruiter' || roleParam === 'Admin'
      ? roleParam
      : 'ALL';

  const { users, loading, error, toggleUserStatus, deleteUser, updateUserPermissions, refresh } = useAdmin();

  if (loading) {
    return <Loading text="Đang tải danh sách người dùng..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refresh} />;
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-sm">
        <div>
          <span className="inline-block px-3 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-extrabold text-xs rounded-full mb-2 border border-indigo-200 dark:border-indigo-800">
            Phân loại 3 nhóm tài khoản
          </span>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">Quản Lý Người Dùng Hệ Thống</h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 font-medium">
            Phân loại chi tiết và kiểm soát tài khoản theo 3 nhóm: <strong>👤 Ứng Viên</strong>, <strong>🏢 Nhà Tuyển Dụng</strong> và <strong>🛡️ Quản Trị Viên (Admin)</strong>.
          </p>
        </div>
      </div>

      <UserTable
        users={users}
        initialRole={initialRole}
        onToggleStatus={toggleUserStatus}
        onDeleteUser={deleteUser}
        onUpdatePermissions={updateUserPermissions}
      />
    </div>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={<Loading text="Đang tải danh sách người dùng..." />}>
      <UsersPageContent />
    </Suspense>
  );
}
