'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { exportToExcel } from '@/lib/export/excelExport';

interface AdminWalletRow {
  userId: string;
  email: string;
  role: string;
  displayName: string;
  walletBalance: number;
  bankAccount: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  } | null;
  walletTransactions: Array<{
    id: string;
    type: string;
    amount: number;
    description: string;
    status: string;
    bankInfo?: string;
    createdAt: string;
  }>;
}

export default function AdminWalletsPage() {
  const [wallets, setWallets] = useState<AdminWalletRow[]>([]);
  const [summary, setSummary] = useState({
    totalUsers: 0,
    totalWalletBalance: 0,
    usersWithBalanceCount: 0,
    bankLinkedCount: 0,
    totalRefunded: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'HAS_BALANCE' | 'NO_BANK' | 'HAS_BANK'>('ALL');

  const [creditModalEmail, setCreditModalEmail] = useState<string | null>(null);
  const [creditAmount, setCreditAmount] = useState('50000');
  const [creditReason, setCreditReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadWallets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/wallets', { cache: 'no-store' });
      const json = await res.json();
      if (json?.success && json.data) {
        setWallets(json.data.wallets || []);
        setSummary(json.data.summary || summary);
      }
    } catch {
      // Keep previous
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadWallets();
  }, [loadWallets]);

  const handleCreditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creditModalEmail) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/wallets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'credit',
          email: creditModalEmail,
          amount: Number(creditAmount || 0),
          reason: creditReason,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        showToast(`✅ ${json.message}`);
        setCreditModalEmail(null);
        setCreditReason('');
        loadWallets();
      } else {
        showToast(`❌ ${json?.message || 'Không thể cộng tiền vào ví.'}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminPayout = async (email: string) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/wallets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'payout', email }),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        showToast(`💸 ${json.message}`);
        loadWallets();
      } else {
        showToast(`❌ ${json?.message || 'Không thể giải ngân.'}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wallets.filter((w) => {
      const matchSearch =
        !q ||
        w.email.toLowerCase().includes(q) ||
        w.displayName.toLowerCase().includes(q) ||
        (w.bankAccount?.accountNumber || '').includes(q);
      const matchFilter =
        filterMode === 'ALL' ||
        (filterMode === 'HAS_BALANCE' && w.walletBalance > 0) ||
        (filterMode === 'NO_BANK' && !w.bankAccount?.accountNumber) ||
        (filterMode === 'HAS_BANK' && Boolean(w.bankAccount?.accountNumber));
      return matchSearch && matchFilter;
    });
  }, [wallets, search, filterMode]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs rounded-full mb-2 border border-emerald-200 dark:border-emerald-800">
            WALLET &amp; REFUND RECONCILIATION
          </span>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            Quản Lý Ví Tiền Hoàn &amp; Đối Soát Rút Tiền
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            Theo dõi số dư ví hoàn tiền của Ứng viên &amp; Nhà tuyển dụng, cộng tiền hỗ trợ sự cố và giải ngân về tài khoản ngân hàng đã liên kết.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const dateStamp = new Date().toISOString().slice(0, 10);
              exportToExcel(`quan-ly-vi-hoan-tien-${dateStamp}.xls`, [
                {
                  name: 'Danh_sach_vi',
                  headers: ['Email', 'Vai trò', 'Số dư Ví (VNĐ)', 'Ngân hàng', 'Số tài khoản', 'Chủ tài khoản'],
                  rows: filtered.map((w) => [
                    w.email,
                    w.role,
                    w.walletBalance,
                    w.bankAccount?.bankName || 'Chưa liên kết',
                    w.bankAccount?.accountNumber || '',
                    w.bankAccount?.accountHolder || '',
                  ]),
                },
              ]);
              showToast('📥 Đã xuất Excel danh sách Ví tiền hoàn!');
            }}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            📥 Xuất Excel
          </button>
          <button
            type="button"
            onClick={loadWallets}
            className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer"
          >
            ↻ Làm mới
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Tổng số dư lưu tại Ví</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">
            {summary.totalWalletBalance.toLocaleString('vi-VN')}đ
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Tài khoản đang có số dư</p>
          <p className="text-2xl font-black text-pink-600 mt-1">{summary.usersWithBalanceCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Đã liên kết ngân hàng</p>
          <p className="text-2xl font-black text-indigo-600 mt-1">{summary.bankLinkedCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <p className="text-xs font-semibold text-gray-500">Tổng tiền đã hoàn</p>
          <p className="text-2xl font-black text-amber-600 mt-1">
            {summary.totalRefunded.toLocaleString('vi-VN')}đ
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200/80 dark:border-slate-800 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo email, tên tài khoản hoặc số tài khoản ngân hàng..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs"
          />
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value as any)}
            className="px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold"
          >
            <option value="ALL">Tất cả tài khoản</option>
            <option value="HAS_BALANCE">Đang có số dư (&gt; 0đ)</option>
            <option value="HAS_BANK">Đã liên kết ngân hàng</option>
            <option value="NO_BANK">Chưa liên kết ngân hàng</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800/80 border-b border-gray-200 dark:border-slate-700 text-[11px] font-bold text-gray-500 uppercase whitespace-nowrap">
                <th className="py-3 px-4">Tài khoản</th>
                <th className="py-3 px-4">Vai trò</th>
                <th className="py-3 px-4">Số dư Ví</th>
                <th className="py-3 px-4">Tài khoản ngân hàng</th>
                <th className="py-3 px-4 text-right">Thao tác Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-400">
                    Đang tải dữ liệu ví người dùng...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-400">
                    Không có tài khoản nào phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((w) => (
                  <tr key={w.userId} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 dark:text-white">{w.email}</div>
                      <div className="text-[11px] text-gray-500">{w.displayName}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-semibold">
                      {w.role === 'Recruiter' ? '🏢 Nhà tuyển dụng' : '👤 Ứng viên'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-black text-emerald-600">
                      {w.walletBalance.toLocaleString('vi-VN')}đ
                    </td>
                    <td className="py-3 px-4">
                      {w.bankAccount?.accountNumber ? (
                        <div>
                          <div className="font-bold text-gray-800 dark:text-slate-200">
                            {w.bankAccount.bankName} · {w.bankAccount.accountNumber}
                          </div>
                          <div className="text-[11px] text-gray-500">{w.bankAccount.accountHolder}</div>
                        </div>
                      ) : (
                        <span className="text-amber-600 font-semibold">Chưa liên kết (giữ tại Ví)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCreditModalEmail(w.email)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-600 hover:text-white font-bold cursor-pointer"
                        >
                          ➕ Cộng tiền hoàn
                        </button>
                        {w.walletBalance > 0 && w.bankAccount?.accountNumber && (
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleAdminPayout(w.email)}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer disabled:opacity-50"
                          >
                            💸 Giải ngân
                          </button>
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

      {creditModalEmail && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreditSubmit}
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-emerald-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
              ➕ Cộng tiền hoàn vào Ví: {creditModalEmail}
            </h3>
            <div className="text-xs space-y-3">
              <div>
                <label className="block font-bold mb-1">Số tiền cộng (VNĐ)</label>
                <input
                  type="number"
                  min={1000}
                  required
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Lý do hoàn tiền (ghi Audit Log)</label>
                <input
                  type="text"
                  required
                  value={creditReason}
                  onChange={(e) => setCreditReason(e.target.value)}
                  placeholder="VD: Hoàn phí giao dịch lỗi hệ thống..."
                  className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreditModalEmail(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Đang xử lý...' : 'Xác nhận cộng tiền'}
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-2.5 rounded-full shadow-2xl text-xs font-bold">
          {toast}
        </div>
      )}
    </div>
  );
}
