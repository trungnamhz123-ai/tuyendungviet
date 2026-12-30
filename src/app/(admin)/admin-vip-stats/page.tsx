'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { VipStatsSummary, VipTransactionRecord } from '@/lib/vip/transactionsStore';
import { exportToExcel } from '@/lib/export/excelExport';

export default function AdminVipStatsPage() {
  const [dbConnected, setDbConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<VipTransactionRecord[]>([]);
  const [stats, setStats] = useState<VipStatsSummary | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'FAILED' | 'HIGH_RISK'>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'Recruiter' | 'Candidate'>('ALL');
  const [methodFilter, setMethodFilter] = useState<'ALL' | 'vnpay' | 'momo' | 'zalopay' | 'vietqr' | 'atm' | 'card'>('ALL');
  const [updatingCode, setUpdatingCode] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/vip-transactions');
      const json = await res.json();
      if (json?.success && json.data) {
        setDbConnected(Boolean(json.dbConnected));
        setTransactions(json.data.transactions || []);
        setStats(json.data.stats || null);
      }
    } catch { } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpdateStatus = async (transactionCode: string, status: 'COMPLETED' | 'FAILED') => {
    setUpdatingCode(transactionCode);
    try {
      const res = await fetch('/api/vip-transactions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionCode, status }),
      });
      const json = await res.json();
      if (json?.success) {
        setTransactions(json.transactions || []);
        setStats(json.stats || null);
        setToast(
          status === 'COMPLETED'
            ? `Đã xử lý lại & kích hoạt gói VIP cho giao dịch ${transactionCode}`
            : `Đã đánh dấu giao dịch ${transactionCode} là lỗi / thất bại`
        );
        setTimeout(() => setToast(null), 3500);
      }
    } finally {
      setUpdatingCode(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return transactions.filter((tx) => {
      const matchSearch =
        !q ||
        (tx.transactionCode || '').toLowerCase().includes(q) ||
        (tx.userEmail || '').toLowerCase().includes(q) ||
        (tx.packageName || '').toLowerCase().includes(q);
      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'COMPLETED' && tx.status === 'COMPLETED') ||
        (statusFilter === 'FAILED' && (tx.status === 'FAILED' || tx.status === 'REJECTED')) ||
        (statusFilter === 'HIGH_RISK' && tx.riskLevel === 'HIGH');
      const matchRole = roleFilter === 'ALL' || tx.role === roleFilter;
      const matchMethod = methodFilter === 'ALL' || tx.paymentMethod === methodFilter;
      return matchSearch && matchStatus && matchRole && matchMethod;
    });
  }, [transactions, search, statusFilter, roleFilter, methodFilter]);

  const maxPkgRevenue = Math.max(
    1,
    ...(stats?.revenueByPackage.map((p) => p.revenue) || [1])
  );

  // Biểu đồ cột doanh thu 7 ngày gần nhất từ giao dịch thực
  const dailyChartData = useMemo(() => {
    const days: Array<{
      key: string;
      label: string;
      completedRevenue: number;
      pendingRevenue: number;
      count: number;
    }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      days.push({ key, label, completedRevenue: 0, pendingRevenue: 0, count: 0 });
    }
    for (const tx of transactions) {
      const d = new Date(tx.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const bucket = days.find((item) => item.key === key);
      if (bucket) {
        bucket.count += 1;
        if (tx.status === 'COMPLETED') bucket.completedRevenue += tx.finalPrice;
        else bucket.pendingRevenue += tx.finalPrice;
      }
    }
    return days;
  }, [transactions]);

  const maxDailyRevenue = Math.max(
    1,
    ...dailyChartData.map((d) => d.completedRevenue + d.pendingRevenue)
  );

  // Dữ liệu biểu đồ tròn tỷ lệ thành công / lỗi
  const totalTx = Math.max(1, stats?.totalTransactions || 0);
  const completedPct = Math.round(((stats?.completedCount || 0) / totalTx) * 100);
  const failedPct = Math.max(0, 100 - completedPct);

  const handleExportVipStatsExcel = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    exportToExcel(`thong-ke-doanh-thu-vip-${dateStamp}.xls`, [
      {
        name: 'Tong_quan_VIP',
        headers: ['Chỉ số doanh thu VIP', 'Giá trị'],
        rows: [
          ['Doanh thu hoàn tất (VNĐ)', stats?.totalRevenueCompleted || 0],
          ['Số giao dịch thành công', stats?.completedCount || 0],
          ['Giao dịch lỗi / thất bại', stats?.failedCount || 0],
          ['Giá trị giao dịch lỗi (VNĐ)', stats?.failedAmount || 0],
          ['Tổng số giao dịch', stats?.totalTransactions || 0],
          ['Tỷ lệ thành công (%)', completedPct],
          ['Giao dịch rủi ro cao', stats?.highRiskCount || 0],
        ],
      },
      {
        name: 'Doanh_thu_7_ngay',
        headers: ['Ngày', 'Doanh thu thành công (VNĐ)', 'Chờ / Lỗi (VNĐ)', 'Số giao dịch'],
        rows: dailyChartData.map((d) => [d.label, d.completedRevenue, d.pendingRevenue, d.count]),
      },
      {
        name: 'Chi_tiet_giao_dich',
        headers: [
          'Mã giao dịch',
          'Email',
          'Vai trò',
          'Gói VIP',
          'Số tiền cuối (VNĐ)',
          'Phương thức',
          'Trạng thái',
          'Mức rủi ro AI',
          'Thời gian tạo',
        ],
        rows: filtered.map((tx) => [
          tx.transactionCode,
          tx.userEmail,
          tx.role,
          tx.packageName,
          tx.finalPrice,
          tx.paymentMethod,
          tx.status,
          tx.riskLevel || 'LOW',
          tx.createdAt ? new Date(tx.createdAt).toLocaleString('vi-VN') : '',
        ]),
      },
    ]);
    setToast('Đã xuất file Excel thống kê doanh thu VIP (.xls)');
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-extrabold text-xs rounded-full mb-2 border border-pink-200 dark:border-pink-800">
            VIP REVENUE &amp; TOP-UP ANALYTICS
          </span>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">
            Quản lý &amp; Thống kê Nạp VIP
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            Theo dõi doanh thu, đối soát thanh toán VietQR / ATM / Thẻ quốc tế và duyệt kích hoạt gói VIP ({dbConnected ? 'MongoDB đang kết nối' : 'Bộ nhớ cục bộ'}).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportVipStatsExcel}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            📥 Xuất Excel
          </button>
          <button
            type="button"
            onClick={loadData}
            className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer"
          >
            ↻ Làm mới thống kê
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-600 text-white text-xs font-bold shadow-lg">
          {toast}
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Doanh thu tự động</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">
            {(stats?.totalRevenueCompleted || 0).toLocaleString('vi-VN')}đ
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {stats?.completedCount || 0} giao dịch kích hoạt ngay
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Giao dịch lỗi / Thất bại</p>
          <p className="text-2xl font-black text-rose-600 mt-1">
            {stats?.failedCount || 0} GD
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            Giá trị lỗi: {(stats?.failedAmount || 0).toLocaleString('vi-VN')}đ
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Dự báo Rủi ro (AI Risk)</p>
          <p className="text-2xl font-black text-amber-600 mt-1">
            {stats?.highRiskCount || 0} Cao
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {stats?.mediumRiskCount || 0} trung bình · Tự báo QTV khi lỗi
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Tổng lượt nạp &amp; Khấu trừ</p>
          <p className="text-2xl font-black text-pink-600 mt-1">
            {stats?.totalTransactions || 0} lượt
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            Đã trừ Trial: {(stats?.totalTrialDeducted || 0).toLocaleString('vi-VN')}đ
          </p>
        </div>
      </div>

      {/* Row 1: Biểu đồ Doanh thu 7 ngày & Biểu đồ Trạng thái / Đối tượng */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bar Chart: 7 ngày gần nhất */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
                Biểu đồ Doanh thu Nạp VIP (7 ngày gần nhất)
              </h2>
              <p className="text-[11px] text-gray-400">
                Tổng hợp theo ngày từ giao dịch thực tế
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 text-emerald-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Thành công tự động
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-400" /> Lỗi / Thất bại
              </span>
            </div>
          </div>

          <div className="h-52 pt-4 flex items-end justify-between gap-2 sm:gap-4 border-b border-gray-100 dark:border-slate-800 pb-2">
            {dailyChartData.map((day) => {
              const totalDay = day.completedRevenue + day.pendingRevenue;
              const completedH = totalDay > 0 ? Math.max(6, Math.round((day.completedRevenue / maxDailyRevenue) * 140)) : 0;
              const pendingH = totalDay > 0 ? Math.max(6, Math.round((day.pendingRevenue / maxDailyRevenue) * 140)) : 0;
              return (
                <div key={day.key} className="flex-1 flex flex-col items-center gap-1.5 group">
                  <div className="text-[10px] font-bold text-gray-500 dark:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {totalDay > 0 ? `${(totalDay / 1000).toLocaleString('vi-VN')}k` : '0đ'}
                  </div>
                  <div className="w-full max-w-[44px] h-36 flex flex-col justify-end items-center gap-0.5 bg-gray-50 dark:bg-slate-800/40 rounded-xl p-1">
                    {day.pendingRevenue > 0 && (
                      <div
                        className="w-full rounded-t-md bg-amber-400 transition-all"
                        style={{ height: `${pendingH}px` }}
                        title={`Chờ duyệt: ${day.pendingRevenue.toLocaleString('vi-VN')}đ`}
                      />
                    )}
                    {day.completedRevenue > 0 && (
                      <div
                        className="w-full rounded-md bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all"
                        style={{ height: `${completedH}px` }}
                        title={`Đã duyệt: ${day.completedRevenue.toLocaleString('vi-VN')}đ`}
                      />
                    )}
                    {totalDay === 0 && (
                      <div className="w-full h-1 rounded-full bg-gray-200 dark:bg-slate-700" />
                    )}
                  </div>
                  <div className="text-[11px] font-bold text-gray-600 dark:text-slate-300">{day.label}</div>
                  <div className="text-[10px] text-gray-400">{day.count} GD</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Donut Chart: Trạng thái & Đối tượng */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
            Biểu đồ Tỷ lệ Trạng thái &amp; Đối tượng
          </h2>

          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            {/* SVG Donut */}
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="transparent"
                  stroke="#e2e8f0"
                  strokeWidth="4"
                />
                {(stats?.totalTransactions || 0) > 0 && (
                  <>
                    <circle
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="transparent"
                      stroke="#10b981"
                      strokeWidth="4"
                      strokeDasharray={`${completedPct} ${100 - completedPct}`}
                      strokeDashoffset="0"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="transparent"
                      stroke="#f43f5e"
                      strokeWidth="4"
                      strokeDasharray={`${failedPct} ${100 - failedPct}`}
                      strokeDashoffset={`${-completedPct}`}
                    />
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-black text-gray-900 dark:text-white">
                  {stats?.totalTransactions || 0}
                </span>
                <span className="text-[10px] font-semibold text-gray-400">Giao dịch</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold text-gray-700 dark:text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Thành công tự động
                </span>
                <span className="font-bold text-emerald-600">
                  {stats?.completedCount || 0} ({(stats?.totalTransactions || 0) > 0 ? completedPct : 0}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold text-gray-700 dark:text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Lỗi / Thất bại
                </span>
                <span className="font-bold text-rose-600">
                  {stats?.failedCount || 0} ({(stats?.totalTransactions || 0) > 0 ? failedPct : 0}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold text-gray-700 dark:text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Cảnh báo rủi ro cao
                </span>
                <span className="font-bold text-amber-600">
                  {stats?.highRiskCount || 0} giao dịch
                </span>
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                <span className="text-gray-500">🏢 NTD: <strong>{stats?.recruiterCount || 0}</strong></span>
                <span className="text-gray-500">👤 Ứng viên: <strong>{stats?.candidateCount || 0}</strong></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Bảng Thống kê Tổng hợp theo Gói & Phương thức */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
            Bảng Thống kê theo Gói dịch vụ
          </h2>
          {!stats || stats.revenueByPackage.length === 0 ? (
            <p className="text-xs text-gray-400 py-6 text-center">
              Chưa có giao dịch nạp VIP nào được ghi nhận. Khi người dùng thanh toán tại trang Gói VIP, bảng thống kê sẽ tự động cập nhật.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-slate-800 text-[11px] font-bold text-gray-400 uppercase">
                    <th className="py-2.5 pr-3">Gói dịch vụ</th>
                    <th className="py-2.5 px-2 text-center">Lượt nạp</th>
                    <th className="py-2.5 px-2 text-center">Đã duyệt</th>
                    <th className="py-2.5 px-2 text-right">Doanh thu</th>
                    <th className="py-2.5 pl-3 w-28">Tỷ trọng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {stats.revenueByPackage.map((pkg) => {
                    const pct = Math.round((pkg.revenue / maxPkgRevenue) * 100);
                    return (
                      <tr key={pkg.packageId}>
                        <td className="py-2.5 pr-3 font-bold text-gray-800 dark:text-slate-100">
                          {pkg.packageName}
                        </td>
                        <td className="py-2.5 px-2 text-center font-semibold">{pkg.count}</td>
                        <td className="py-2.5 px-2 text-center font-bold text-emerald-600">{pkg.completedCount}</td>
                        <td className="py-2.5 px-2 text-right font-black text-pink-600">
                          {pkg.revenue.toLocaleString('vi-VN')}đ
                        </td>
                        <td className="py-2.5 pl-3">
                          <div className="h-2 rounded-full bg-pink-50 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#b10e6b] to-pink-500"
                              style={{ width: `${Math.max(6, pct)}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
            Bảng Thống kê theo Phương thức Thanh toán
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 text-[11px] font-bold text-gray-400 uppercase">
                  <th className="py-2.5 pr-2">Phương thức</th>
                  <th className="py-2.5 px-2 text-center">Số GD</th>
                  <th className="py-2.5 px-2 text-center">Tỷ lệ</th>
                  <th className="py-2.5 pl-2 text-right">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {(stats?.revenueByMethod || []).map((m) => {
                  const pct = (stats?.totalTransactions || 0) > 0
                    ? Math.round((m.count / (stats?.totalTransactions || 1)) * 100)
                    : 0;
                  return (
                    <tr key={m.method}>
                      <td className="py-3 pr-2 font-bold text-gray-900 dark:text-white">{m.label}</td>
                      <td className="py-3 px-2 text-center font-semibold">{m.count}</td>
                      <td className="py-3 px-2 text-center text-gray-500">{pct}%</td>
                      <td className="py-3 pl-2 text-right font-black text-emerald-600">
                        {m.revenue.toLocaleString('vi-VN')}đ
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Filters + Transactions Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã giao dịch, email, tên gói..."
            className="w-full lg:w-80 px-4 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs"
          />

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 font-semibold"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="COMPLETED">✓ Thành công tự động</option>
              <option value="FAILED">🚨 Lỗi / Thất bại</option>
              <option value="HIGH_RISK">⚠️ Rủi ro cao</option>
            </select>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
              className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 font-semibold"
            >
              <option value="ALL">Tất cả đối tượng</option>
              <option value="Recruiter">Nhà tuyển dụng</option>
              <option value="Candidate">Ứng viên</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as typeof methodFilter)}
              className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 font-semibold"
            >
              <option value="ALL">Tất cả phương thức</option>
              <option value="vnpay">Cổng VNPAY</option>
              <option value="momo">Ví MoMo</option>
              <option value="zalopay">Ví ZaloPay</option>
              <option value="vietqr">VietQR</option>
              <option value="atm">ATM / Napas</option>
              <option value="card">Visa / Mastercard</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-gray-400">Đang tải dữ liệu giao dịch nạp VIP...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-gray-400">
            Không có giao dịch nạp VIP nào phù hợp bộ lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/70 dark:bg-slate-950 border-b border-gray-100 dark:border-slate-800 text-[11px] font-bold text-gray-400 uppercase">
                  <th className="py-3.5 px-4">Mã GD</th>
                  <th className="py-3.5 px-4">Tài khoản</th>
                  <th className="py-3.5 px-4">Gói dịch vụ</th>
                  <th className="py-3.5 px-4">Thanh toán</th>
                  <th className="py-3.5 px-4">Thực thu</th>
                  <th className="py-3.5 px-4">Dự báo rủi ro</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Xử lý sự cố</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filtered.map((tx) => (
                  <tr key={tx.transactionCode} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-pink-600">
                      {tx.transactionCode}
                      <div className="text-[10px] text-gray-400 font-sans font-normal">
                        {new Date(tx.createdAt).toLocaleString('vi-VN')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-gray-900 dark:text-white">{tx.userEmail}</div>
                      <span className="text-[10px] font-semibold text-gray-500">
                        {tx.role === 'Recruiter' ? '🏢 Nhà tuyển dụng' : '👤 Ứng viên'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-gray-800 dark:text-slate-100">{tx.packageName}</div>
                      <div className="text-[10px] text-gray-400">Chu kỳ: {tx.cycleLabel}</div>
                    </td>
                    <td className="py-3.5 px-4 uppercase font-bold text-[11px] text-gray-600 dark:text-slate-300">
                      {tx.paymentMethod}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-black text-emerald-600">{tx.finalPrice.toLocaleString('vi-VN')}đ</div>
                      {tx.deductedFee > 0 && (
                        <div className="text-[10px] text-gray-400">
                          Đã trừ {tx.deductedFee.toLocaleString('vi-VN')}đ Trial
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          tx.riskLevel === 'HIGH'
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : tx.riskLevel === 'MEDIUM'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {tx.riskLevel === 'HIGH' ? '🔴 Cao' : tx.riskLevel === 'MEDIUM' ? '🟡 TB' : '🟢 Thấp'} ({tx.riskScore}/100)
                      </span>
                      <div className="text-[10px] text-gray-400 dark:text-slate-400 mt-0.5 max-w-[180px] truncate" title={(tx.riskReasons || []).join('; ')}>
                        {(tx.riskReasons && tx.riskReasons[0]) || 'An toàn'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {tx.status === 'COMPLETED' ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-[11px]">
                          ✓ Tự động
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 font-bold text-[11px]">
                          🚨 Lỗi / Thất bại
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5">
                      {tx.status !== 'COMPLETED' ? (
                        <button
                          type="button"
                          disabled={updatingCode === tx.transactionCode}
                          onClick={() => handleUpdateStatus(tx.transactionCode, 'COMPLETED')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer disabled:opacity-50"
                        >
                          ↻ Kích hoạt lại
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingCode === tx.transactionCode}
                          onClick={() => handleUpdateStatus(tx.transactionCode, 'FAILED')}
                          className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-rose-50 text-gray-600 hover:text-rose-600 dark:bg-slate-800 dark:hover:bg-rose-950/60 dark:text-slate-300 dark:hover:text-rose-300 font-semibold text-[11px] cursor-pointer disabled:opacity-50"
                        >
                          Báo lỗi
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
