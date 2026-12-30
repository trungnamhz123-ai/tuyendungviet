'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { VipStatsSummary, VipTransactionRecord } from '@/lib/vip/transactionsStore';
import { exportToExcel } from '@/lib/export/excelExport';

export default function AdminVipRisksPage() {
  const [transactions, setTransactions] = useState<VipTransactionRecord[]>([]);
  const [stats, setStats] = useState<VipStatsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<'ALERT' | 'FAILED' | 'HIGH_RISK' | 'ALL'>('ALERT');
  const [updatingCode, setUpdatingCode] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/vip-transactions');
      const json = await res.json();
      if (json?.success && json.data) {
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
    return transactions.filter((tx) => {
      if (filterMode === 'FAILED') return tx.status === 'FAILED' || tx.status === 'REJECTED';
      if (filterMode === 'HIGH_RISK') return tx.riskLevel === 'HIGH';
      if (filterMode === 'ALERT') {
        return tx.status === 'FAILED' || tx.status === 'REJECTED' || tx.riskLevel !== 'LOW';
      }
      return true;
    });
  }, [transactions, filterMode]);

  const handleExportRisksExcel = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    exportToExcel(`bao-cao-rui-ro-giao-dich-${dateStamp}.xls`, [
      {
        name: 'Tong_quan_rui_ro',
        headers: ['Chỉ số cảnh báo', 'Giá trị'],
        rows: [
          ['Giao dịch lỗi / thất bại', stats?.failedCount || 0],
          ['Giá trị giao dịch lỗi (VNĐ)', stats?.failedAmount || 0],
          ['Cảnh báo rủi ro cao', stats?.highRiskCount || 0],
          ['Cảnh báo rủi ro trung bình', stats?.mediumRiskCount || 0],
          ['Số dòng đang lọc', filtered.length],
        ],
      },
      {
        name: 'Danh_sach_canh_bao',
        headers: [
          'Mã giao dịch',
          'Email',
          'Gói VIP',
          'Số tiền (VNĐ)',
          'Phương thức',
          'Trạng thái',
          'Mức rủi ro',
          'Điểm rủi ro',
          'Thời gian',
        ],
        rows: filtered.map((tx) => [
          tx.transactionCode,
          tx.userEmail,
          tx.packageName,
          tx.finalPrice,
          tx.paymentMethod,
          tx.status,
          tx.riskLevel || 'LOW',
          tx.riskScore ?? 0,
          tx.createdAt ? new Date(tx.createdAt).toLocaleString('vi-VN') : '',
        ]),
      },
    ]);
    setToast('Đã xuất báo cáo rủi ro giao dịch Excel (.xls)');
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-extrabold text-xs rounded-full mb-2 border border-rose-200 dark:border-rose-800">
            AI RISK FORECAST &amp; PAYMENT ALERTS
          </span>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">
            Dự báo Rủi ro &amp; Xử lý Giao dịch Lỗi
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            Nạp VIP thông thường được kích hoạt tự động 100%; trang này tập trung giám sát cảnh báo rủi ro AI và các giao dịch lỗi/thất bại.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportRisksExcel}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            📥 Xuất Excel
          </button>
          <button
            type="button"
            onClick={loadData}
            className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer"
          >
            ↻ Quét lại rủi ro
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-600 text-white text-xs font-bold shadow-lg">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-rose-100 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Giao dịch lỗi / thất bại</p>
          <p className="text-2xl font-black text-rose-600 mt-1">{stats?.failedCount || 0} GD</p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            Giá trị lỗi: {(stats?.failedAmount || 0).toLocaleString('vi-VN')}đ
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Cảnh báo Rủi ro Cao</p>
          <p className="text-2xl font-black text-amber-600 mt-1">{stats?.highRiskCount || 0} GD</p>
          <p className="text-[11px] text-gray-400 mt-0.5">Điểm rủi ro &ge; 70/100</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Cảnh báo Rủi ro Trung bình</p>
          <p className="text-2xl font-black text-indigo-600 mt-1">{stats?.mediumRiskCount || 0} GD</p>
          <p className="text-[11px] text-gray-400 mt-0.5">Điểm rủi ro 40–69/100</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex flex-wrap gap-2 text-xs">
          {[
            { key: 'ALERT', label: '⚠️ Cần chú ý (Lỗi + Rủi ro)' },
            { key: 'FAILED', label: '🚨 Chỉ giao dịch Lỗi' },
            { key: 'HIGH_RISK', label: '🔴 Rủi ro cao' },
            { key: 'ALL', label: 'Tất cả giao dịch' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterMode(tab.key as typeof filterMode)}
              className={`px-3.5 py-1.5 rounded-xl font-bold cursor-pointer ${
                filterMode === tab.key
                  ? 'bg-pink-600 text-white'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-gray-400">Đang tải danh sách cảnh báo rủi ro...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-gray-400">
            Không có giao dịch lỗi hoặc cảnh báo rủi ro nào trong mục này.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/70 dark:bg-slate-950 border-b border-gray-100 dark:border-slate-800 text-[11px] font-bold text-gray-400 uppercase">
                  <th className="py-3.5 px-4">Mã GD</th>
                  <th className="py-3.5 px-4">Tài khoản</th>
                  <th className="py-3.5 px-4">Số tiền</th>
                  <th className="py-3.5 px-4">Điểm &amp; Lý do rủi ro</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Xử lý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filtered.map((tx) => (
                  <tr key={tx.transactionCode}>
                    <td className="py-3.5 px-4 font-mono font-bold text-pink-600">{tx.transactionCode}</td>
                    <td className="py-3.5 px-4 font-semibold text-gray-900 dark:text-white">{tx.userEmail}</td>
                    <td className="py-3.5 px-4 font-black text-emerald-600">
                      {tx.finalPrice.toLocaleString('vi-VN')}đ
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
                        {tx.riskLevel} ({tx.riskScore}/100)
                      </span>
                      <div className="text-[11px] text-gray-500 dark:text-slate-400 mt-1">
                        {(tx.riskReasons || []).join(' · ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {tx.status === 'COMPLETED' ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-[11px]">
                          ✓ Tự động
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 font-bold text-[11px]">
                          🚨 Lỗi
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {tx.status !== 'COMPLETED' ? (
                        <button
                          type="button"
                          disabled={updatingCode === tx.transactionCode}
                          onClick={() => handleUpdateStatus(tx.transactionCode, 'COMPLETED')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                        >
                          ↻ Kích hoạt lại
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingCode === tx.transactionCode}
                          onClick={() => handleUpdateStatus(tx.transactionCode, 'FAILED')}
                          className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-rose-50 text-gray-600 hover:text-rose-600 dark:bg-slate-800 dark:hover:bg-rose-950/60 dark:text-slate-300 dark:hover:text-rose-300 font-semibold text-[11px] cursor-pointer"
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
