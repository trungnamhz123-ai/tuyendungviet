'use client';

import React, { useState, useMemo } from 'react';
import { useAdmin } from '@/features/admin/hooks/useAdmin';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';

export default function CompaniesPage() {
  const { companies, loading, error, refresh } = useAdmin();
  const [search, setSearch] = useState('');
  const [filterVerified, setFilterVerified] = useState<'all' | 'verified' | 'unverified'>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [licenseModalComp, setLicenseModalComp] = useState<any | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleToggleVerify = async (comp: any) => {
    const nextVerified = !Boolean(comp.isVerified);
    setUpdatingId(comp.id);
    try {
      const res = await fetch('/api/admin/companies', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: comp.userId || comp.id,
          isVerified: nextVerified,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        setToastMsg(
          nextVerified
            ? `✅ Đã duyệt Tích xanh cho "${comp.companyName}"`
            : `⚠️ Đã thu hồi xác thực của "${comp.companyName}"`
        );
        setTimeout(() => setToastMsg(null), 3000);
        refresh();
      } else {
        setToastMsg(`❌ ${json?.message || 'Không thể cập nhật trạng thái xác thực.'}`);
        setTimeout(() => setToastMsg(null), 3000);
      }
    } catch {
      setToastMsg('❌ Lỗi kết nối khi cập nhật xác thực doanh nghiệp.');
      setTimeout(() => setToastMsg(null), 3000);
    } finally {
      setUpdatingId(null);
    }
  };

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
                      <div className="inline-flex flex-col items-end gap-1.5">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {comp.isVerified ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              ✓ Đã xác thực
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                              ⏳ Chờ duyệt eKYC
                            </span>
                          )}
                          {comp.recruiterTermsConsent?.accepted ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                              ✓ Đã đồng ý ĐK NTD ({comp.recruiterTermsConsent.policyVersion || 'v1.0'})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                              ✗ Chưa đồng ý ĐK NTD
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setLicenseModalComp(comp)}
                            className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 text-gray-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                          >
                            📄 Giấy phép
                          </button>
                          <button
                            type="button"
                            disabled={updatingId === comp.id}
                            onClick={() => handleToggleVerify(comp)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer disabled:opacity-50 ${
                              comp.isVerified
                                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-600 hover:text-white'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {updatingId === comp.id
                              ? '...'
                              : comp.isVerified
                              ? 'Thu hồi'
                              : '✓ Duyệt Tích xanh'}
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {licenseModalComp && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                  Hồ sơ pháp lý eKYC: {licenseModalComp.companyName}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">{licenseModalComp.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setLicenseModalComp(null)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="text-xs space-y-2">
              <div><strong>Mã số thuế:</strong> {licenseModalComp.taxCode || 'Chưa cập nhật'}</div>
              <div><strong>Số ĐKKD:</strong> {licenseModalComp.licenseNumber || 'Chưa cập nhật'}</div>
              <div><strong>Người đại diện:</strong> {licenseModalComp.representativeName || 'Chưa cập nhật'}</div>
              <div><strong>Địa chỉ:</strong> {licenseModalComp.location || 'Chưa cập nhật'}</div>
              {licenseModalComp.licenseFileUrl ? (
                <div className="pt-2">
                  {String(licenseModalComp.licenseFileUrl).startsWith('data:image') ? (
                    <img
                      src={licenseModalComp.licenseFileUrl}
                      alt="Giấy phép ĐKKD"
                      className="max-h-56 rounded-xl border border-gray-200 dark:border-slate-700 object-contain bg-white"
                    />
                  ) : (
                    <a
                      href={licenseModalComp.licenseFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white font-bold"
                    >
                      📄 Mở tệp ĐKKD ({licenseModalComp.licenseFileUrl})
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-amber-600 font-semibold">Chưa có tệp ĐKKD đính kèm.</p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setLicenseModalComp(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-2.5 rounded-full shadow-2xl text-xs font-bold">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
