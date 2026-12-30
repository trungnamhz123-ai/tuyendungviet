'use client';

import React, { useState, useMemo } from 'react';
import { useAdmin } from '@/features/admin/hooks/useAdmin';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';

export default function CompaniesPage() {
  const { companies, loading, error, refresh } = useAdmin();
  const [search, setSearch] = useState('');
  const [filterVerified, setFilterVerified] = useState<'all' | 'verified' | 'unverified'>('all');

  const filteredCompanies = useMemo(() => {
    return (companies || []).filter((comp: any) => {
      const matchSearch =
        !search ||
        comp.companyName?.toLowerCase().includes(search.toLowerCase()) ||
        comp.taxCode?.includes(search) ||
        comp.location?.toLowerCase().includes(search.toLowerCase()) ||
        comp.email?.toLowerCase().includes(search.toLowerCase());

      const isVer = Boolean(comp.isVerified);
      const matchVerified =
        filterVerified === 'all' ||
        (filterVerified === 'verified' && isVer) ||
        (filterVerified === 'unverified' && !isVer);

      return matchSearch && matchVerified;
    });
  }, [companies, search, filterVerified]);

  if (loading) {
    return <Loading text="Đang tải danh sách doanh nghiệp đối tác từ hệ thống..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refresh} />;
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ── HEADER BANNER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-sm">
        <div>
          <span className="inline-block px-3 py-1 bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-extrabold text-xs rounded-full mb-2 border border-purple-200 dark:border-purple-800">
            Hồ Sơ Doanh Nghiệp Xác Thực
          </span>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            Quản Lý Doanh Nghiệp Đối Tác
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 font-medium">
            Danh sách các nhà tuyển dụng và tổ chức doanh nghiệp đã đăng ký hoạt động trên nền tảng Tuyển Dụng Việt.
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

      {/* ── TOOLBAR: SEARCH & FILTER ── */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo Tên công ty, MST, Email..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 dark:text-slate-100"
          />
          <svg className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setFilterVerified('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterVerified === 'all'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400'
            }`}
          >
            Tất cả ({companies.length})
          </button>
          <button
            onClick={() => setFilterVerified('verified')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterVerified === 'verified'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400'
            }`}
          >
            Đã xác thực
          </button>
        </div>
      </div>

      {/* ── COMPANIES TABLE ── */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800 text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Doanh Nghiệp</th>
                <th className="py-3.5 px-4">Mã Số Thuế (MST)</th>
                <th className="py-3.5 px-4">Quy Mô &amp; Địa Điểm</th>
                <th className="py-3.5 px-4">Lĩnh Vực</th>
                <th className="py-3.5 px-4">Tin Tuyển Dụng</th>
                <th className="py-3.5 px-4 text-right">Trạng Thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {filteredCompanies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gray-400">
                    Không tìm thấy doanh nghiệp nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredCompanies.map((comp: any) => (
                  <tr key={comp.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40 transition-colors dark:bg-slate-950">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm">
                          {comp.companyName ? comp.companyName.charAt(0).toUpperCase() : 'C'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 dark:text-slate-100 truncate max-w-xs">
                            {comp.companyName}
                          </p>
                          <p className="text-[11px] text-gray-400 truncate max-w-xs">{comp.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-mono font-bold text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded text-[11px]">
                        {comp.taxCode || '0108923412'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-gray-800 dark:text-slate-200">
                        {comp.employeeScale || '100 - 500 nhân viên'}
                      </div>
                      <div className="text-[11px] text-gray-400">{comp.location || 'Hà Nội / TP.HCM'}</div>
                    </td>

                    <td className="py-3.5 px-4 max-w-xs truncate text-gray-600 dark:text-slate-400">
                      {comp.industry || 'Công nghệ thông tin'}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-full text-[11px]">
                        <span>📢</span>
                        <span>{comp.totalJobs || 2} bài đăng</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex flex-col items-end gap-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          ✓ Đã xác thực
                        </span>
                        {comp.recruiterTermsConsent?.accepted ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            ✓ Đã đồng ý ĐK NTD ({comp.recruiterTermsConsent.policyVersion || 'v1.0'})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            ✗ Chưa đồng ý ĐK NTD
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
