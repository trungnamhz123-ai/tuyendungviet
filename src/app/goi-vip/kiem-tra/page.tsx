'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ThemeToggle, BrandLogo, NotificationBell } from '@/components/common';
import { PublicNavLinks } from '@/components/layout/PublicNavLinks';
import { UserAccountMenu } from '@/components/layout/UserAccountMenu';
import { FooterLinksSection } from '@/features/jobs/components/FooterLinksSection';
import { authStorage } from '@/core/storage/auth.storage';
import { User } from '@/types/common';
import { VipTransactionRecord } from '@/lib/vip/transactionsStore';
import { RECRUITER_PACKAGES, RecruiterPackageId } from '@/lib/recruiter/packages';

interface ActiveVipSummary {
  transactionCode: string;
  packageId: string;
  packageName: string;
  cycleLabel: string;
  paymentMethod: string;
  finalPrice: number;
  activatedAt: string;
  expiresAt: string;
  remainingDays: number;
  isActive: boolean;
}

export default function KiemTraGoiVipPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeVip, setActiveVip] = useState<ActiveVipSummary | null>(null);
  const [activePackages, setActivePackages] = useState<ActiveVipSummary[]>([]);
  const [history, setHistory] = useState<VipTransactionRecord[]>([]);
  const [cancellingCode, setCancellingCode] = useState<string | null>(null);
  const [cancelConfirmPkg, setCancelConfirmPkg] = useState<{
    transactionCode: string;
    packageName: string;
  } | null>(null);
  const [autoRenew, setAutoRenew] = useState(true);
  const [defaultMethod, setDefaultMethod] = useState<'vnpay' | 'vietqr' | 'card'>('vnpay');

  // VAT Billing Info
  const [editingVat, setEditingVat] = useState(false);
  const [vatInfo, setVatInfo] = useState({
    entityName: '',
    taxCode: '0315829410',
    email: '',
  });

  // Refund Wallet & Linked Bank Account state
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [bankAccount, setBankAccount] = useState<{
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  } | null>(null);
  const [walletTransactions, setWalletTransactions] = useState<
    Array<{
      id: string;
      type: string;
      amount: number;
      description: string;
      status: string;
      bankInfo?: string;
      createdAt: string;
    }>
  >([]);
  const [editingBank, setEditingBank] = useState(false);
  const [bankForm, setBankForm] = useState({
    bankName: 'Vietcombank',
    accountNumber: '',
    accountHolder: '',
  });
  const [savingWallet, setSavingWallet] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3500);
  };

  const loadVipStatus = useCallback(async (email?: string) => {
    if (!email) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [res, walletRes] = await Promise.all([
        fetch(`/api/vip-transactions?email=${encodeURIComponent(email)}`),
        fetch(`/api/wallet?email=${encodeURIComponent(email)}`),
      ]);
      const json = await res.json();
      if (json?.success && json.data) {
        setActiveVip(json.data.activeVip || null);
        setActivePackages(Array.isArray(json.data.activePackages) ? json.data.activePackages : []);
        setHistory(json.data.userTransactions || []);
      }
      const walletJson = await walletRes.json();
      if (walletJson?.success && walletJson.data) {
        setWalletBalance(Number(walletJson.data.walletBalance || 0));
        setBankAccount(walletJson.data.bankAccount || null);
        if (walletJson.data.bankAccount) {
          setBankForm({
            bankName: walletJson.data.bankAccount.bankName || 'Vietcombank',
            accountNumber: walletJson.data.bankAccount.accountNumber || '',
            accountHolder: walletJson.data.bankAccount.accountHolder || '',
          });
        }
        setWalletTransactions(Array.isArray(walletJson.data.walletTransactions) ? walletJson.data.walletTransactions : []);
      }
    } catch { } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const rec = authStorage.getUser('recruiter');
    const cand = authStorage.getUser('candidate');
    const current = rec || cand || null;
    setUser(current);
    if (current) {
      setVatInfo({
        entityName: current.name || current.email.split('@')[0],
        taxCode: '0315829410',
        email: current.email,
      });
    }
    loadVipStatus(current?.email);
  }, [loadVipStatus]);

  const matchedPkg = (() => {
    if (!activeVip) return null;
    if (activeVip.packageId in RECRUITER_PACKAGES) {
      return RECRUITER_PACKAGES[activeVip.packageId as RecruiterPackageId];
    }
    const idLower = String(activeVip.packageId || '').toLowerCase();
    const nameLower = String(activeVip.packageName || '').toLowerCase();
    return (
      Object.values(RECRUITER_PACKAGES).find(
        (p) =>
          idLower.includes(p.id.toLowerCase()) ||
          nameLower.includes(p.id.toLowerCase()) ||
          nameLower.includes(p.name.toLowerCase())
      ) || null
    );
  })();

  const isRecruiter = user?.role === 'Recruiter';

  const candTier = (() => {
    const id = String(activeVip?.packageId || '').toLowerCase();
    const name = String(activeVip?.packageName || '').toLowerCase();
    if (id.includes('ultimate') || name.includes('ultimate')) return 'ultimate';
    if (id.includes('pro') || name.includes('pro')) return 'pro';
    if (id.includes('trial') || name.includes('thử') || name.includes('7')) return 'trial';
    return 'pro';
  })();

  const quotaCards = !activeVip
    ? []
    : isRecruiter && matchedPkg
      ? [
          {
            icon: '📢',
            badge: matchedPkg.maxActiveJobs === null ? 'KHÔNG GIỚI HẠN' : `TỐI ĐA ${matchedPkg.maxActiveJobs} TIN`,
            title: 'Tin tuyển dụng đồng thời',
            usage: `Gói hỗ trợ ${matchedPkg.maxActiveJobs === null ? 'không giới hạn' : `${matchedPkg.maxActiveJobs} tin`} đang mở`,
            pct: matchedPkg.maxActiveJobs === null ? 80 : 60,
          },
          {
            icon: '🚀',
            badge: `HỆ SỐ ${matchedPkg.priorityWeight}X`,
            title: 'Ưu tiên xếp hạng AI',
            usage: `Hệ số hiển thị ${matchedPkg.priorityWeight}x trên trang chủ`,
            pct: Math.min(100, Math.round((matchedPkg.priorityWeight / 2.5) * 100)),
          },
          {
            icon: '⚡',
            badge: matchedPkg.pushTopPerDay > 0 ? `${matchedPkg.pushTopPerDay} LẦN / NGÀY` : 'TIÊU CHUẨN',
            title: 'Tự động đẩy Top giờ vàng',
            usage: matchedPkg.pushTopPerDay > 0 ? `Đẩy top ${matchedPkg.pushTopPerDay} lần mỗi ngày` : 'Chưa kích hoạt đẩy top',
            pct: matchedPkg.pushTopPerDay > 0 ? 75 : 20,
          },
          {
            icon: '💎',
            badge: matchedPkg.talentUnlockLimit > 0 ? `${matchedPkg.talentUnlockLimit} HỒ SƠ` : 'CHƯA MỞ',
            title: 'Mở khóa hồ sơ Talent Pool',
            usage: matchedPkg.talentUnlockLimit > 0 ? `Hạn mức mở ${matchedPkg.talentUnlockLimit} CV ứng viên` : 'Nâng cấp VIP để mở khóa CV',
            pct: matchedPkg.talentUnlockLimit > 0 ? 70 : 15,
          },
        ]
      : candTier === 'ultimate'
        ? [
            {
              icon: '✨',
              badge: 'ULTIMATE · KHÔNG GIỚI HẠN',
              title: 'Chấm điểm & Tối ưu CV AI',
              usage: 'Phân tích CV & chấm điểm khớp JD không giới hạn',
              pct: 95,
            },
            {
              icon: '📄',
              badge: 'KHÔNG GIỚI HẠN',
              title: 'Xuất file PDF chuẩn ATS',
              usage: 'Xuất mọi mẫu CV cao cấp chuẩn ATS không giới hạn',
              pct: 90,
            },
            {
              icon: '💎',
              badge: 'ƯU TIÊN TỐI ĐA',
              title: 'Việc làm ưu tiên & Huy hiệu Ultimate',
              usage: 'Đẩy hồ sơ lên đầu danh sách Nhà tuyển dụng',
              pct: 92,
            },
            {
              icon: '🎯',
              badge: 'AI MATCHING PRO',
              title: 'Gợi ý việc làm phù hợp (>= 40%)',
              usage: 'Phỏng vấn thử AI không giới hạn & ưu tiên khớp việc',
              pct: 96,
            },
          ]
        : candTier === 'trial'
          ? [
              {
                icon: '✨',
                badge: 'DÙNG THỬ · 3 LƯỢT',
                title: 'Chấm điểm & Tối ưu CV AI',
                usage: 'Tối đa 3 lượt phân tích CV khớp JD trong 7 ngày',
                pct: 35,
              },
              {
                icon: '📄',
                badge: '2 BẢN / TUẦN',
                title: 'Xuất file PDF chuẩn ATS',
                usage: 'Xuất tối đa 2 bản CV chuẩn ATS',
                pct: 40,
              },
              {
                icon: '💎',
                badge: 'TRẢI NGHIỆM 7 NGÀY',
                title: 'Huy hiệu Ứng viên VIP Dùng Thử',
                usage: 'Hiển thị huy hiệu VIP trong 7 ngày dùng thử',
                pct: 45,
              },
              {
                icon: '🎯',
                badge: 'AI MATCHING',
                title: 'Gợi ý việc làm phù hợp',
                usage: 'Khớp nối việc làm cơ bản trong kỳ dùng thử',
                pct: 50,
              },
            ]
          : [
              {
                icon: '✨',
                badge: 'PRO · 20 LƯỢT / THÁNG',
                title: 'Chấm điểm & Tối ưu CV AI',
                usage: 'Tối đa 20 lượt phân tích CV thật & chấm điểm khớp JD',
                pct: 65,
              },
              {
                icon: '📄',
                badge: 'KHÔNG GIỚI HẠN',
                title: 'Xuất file PDF chuẩn ATS',
                usage: 'Xuất CV 1 trang chuẩn ATS không giới hạn',
                pct: 60,
              },
              {
                icon: '💎',
                badge: 'ĐẶC QUYỀN PRO',
                title: 'Việc làm ưu tiên & Huy hiệu VIP Pro',
                usage: 'Nổi bật hồ sơ trước Nhà tuyển dụng',
                pct: 70,
              },
              {
                icon: '🎯',
                badge: 'AI MATCHING',
                title: 'Gợi ý việc làm phù hợp (>= 40%)',
                usage: 'Khớp nối thông minh theo kỹ năng thực tế',
                pct: 78,
              },
            ];

  const [sendingVatCode, setSendingVatCode] = useState<string | null>(null);

  const handleSaveVat = (e: React.FormEvent) => {
    e.preventDefault();
    setEditingVat(false);
    showToast('Đã lưu thông tin xuất hóa đơn VAT điện tử.');
  };

  const handleSaveBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email) return;
    setSavingWallet(true);
    try {
      const res = await fetch('/api/wallet', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          bankName: bankForm.bankName,
          accountNumber: bankForm.accountNumber,
          accountHolder: bankForm.accountHolder,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        showToast(json?.message || 'Không thể lưu tài khoản ngân hàng.');
        return;
      }
      setBankAccount(json.data?.bankAccount || null);
      setEditingBank(false);
      showToast('Đã liên kết tài khoản ngân hàng nhận tiền hoàn thành công!');
    } catch {
      showToast('Lỗi kết nối khi lưu tài khoản ngân hàng.');
    } finally {
      setSavingWallet(false);
    }
  };

  const handleWithdrawWallet = async () => {
    if (!user?.email || walletBalance <= 0) return;
    setSavingWallet(true);
    try {
      const res = await fetch('/api/wallet', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          action: 'withdraw',
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        showToast(json?.message || 'Không thể rút tiền từ ví.');
        return;
      }
      setWalletBalance(Number(json.data?.walletBalance || 0));
      setWalletTransactions(Array.isArray(json.data?.walletTransactions) ? json.data.walletTransactions : []);
      showToast(json.message || 'Đã rút tiền hoàn về tài khoản ngân hàng!');
    } catch {
      showToast('Lỗi kết nối khi rút tiền về ngân hàng.');
    } finally {
      setSavingWallet(false);
    }
  };

  const handleSendVatEmail = async (tx: VipTransactionRecord) => {
    if (!user?.email) return;
    const targetEmail = (vatInfo.email || user.email).trim();
    if (!targetEmail) {
      showToast('Vui lòng cập nhật Email nhận hóa đơn VAT trước khi gửi.');
      return;
    }
    setSendingVatCode(tx.transactionCode);
    try {
      const res = await fetch('/api/vip-transactions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_vat_invoice',
          transactionCode: tx.transactionCode,
          userEmail: user.email,
          vatEmail: targetEmail,
          entityName: vatInfo.entityName,
          taxCode: vatInfo.taxCode,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        showToast(json?.message || 'Không thể gửi email hóa đơn VAT.');
        return;
      }
      showToast(`Đã xuất & gửi hóa đơn VAT về ${targetEmail}!`);
    } catch {
      showToast('Lỗi kết nối khi gửi email hóa đơn VAT.');
    } finally {
      setSendingVatCode(null);
    }
  };

  const handlePrintInvoice = (tx: VipTransactionRecord) => {
    showToast(`Đang mở bản xem trước hóa đơn ${tx.transactionCode}...`);
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleCancelPackage = (transactionCode: string, packageName: string) => {
    if (!user?.email) return;
    setCancelConfirmPkg({ transactionCode, packageName });
  };

  const confirmCancelPackage = async () => {
    if (!user?.email || !cancelConfirmPkg) return;
    const { transactionCode, packageName } = cancelConfirmPkg;

    setCancellingCode(transactionCode);
    try {
      const res = await fetch('/api/vip-transactions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cancel',
          transactionCode,
          userEmail: user.email,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        showToast(json?.message || 'Không thể hủy gói VIP.');
        return;
      }
      setActiveVip(json.data?.activeVip || null);
      setActivePackages(Array.isArray(json.data?.activePackages) ? json.data.activePackages : []);
      setHistory(Array.isArray(json.data?.userTransactions) ? json.data.userTransactions : []);
      setCancelConfirmPkg(null);
      showToast(`Đã hủy gói "${packageName}" thành công (không hoàn tiền).`);
    } catch {
      showToast('Có lỗi xảy ra khi hủy gói VIP.');
    } finally {
      setCancellingCode(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f9f9ff] dark:bg-[#0f131c] text-gray-900 dark:text-[#dfe2ee] font-sans flex flex-col transition-colors">
      {/* TopNavBar */}
      <header className="sticky top-0 z-50 bg-white/85 dark:bg-[#1c2028]/85 backdrop-blur-xl shadow-xs border-b border-pink-100/60 dark:border-[#5b4041]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 lg:gap-6 min-w-0">
            <BrandLogo
              variant={isRecruiter ? 'recruiter' : 'candidate'}
              subtitle={isRecruiter ? 'Recruiter Hub' : 'Cổng Ứng Viên'}
            />
            {isRecruiter ? (
              <nav className="hidden lg:flex items-center gap-1 p-1 bg-rose-50/70 dark:bg-slate-800/80 rounded-full border border-pink-100/70 dark:border-slate-700 shrink-0">
                <Link
                  href="/tuyen-dung"
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-pink-600 whitespace-nowrap"
                >
                  Tổng quan
                </Link>
                <Link
                  href="/tuyen-dung?tab=jobs"
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-pink-600 whitespace-nowrap"
                >
                  Quản lý tin đăng
                </Link>
                <Link
                  href="/tuyen-dung?tab=create"
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-pink-600 whitespace-nowrap"
                >
                  Đăng tin mới
                </Link>
                <Link
                  href="/tuyen-dung?tab=applications"
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-pink-600 whitespace-nowrap"
                >
                  Hồ sơ ứng viên
                </Link>
                <Link
                  href="/tuyen-dung?tab=profile"
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-pink-600 whitespace-nowrap"
                >
                  Thông tin Doanh nghiệp
                </Link>
                <Link
                  href="/goi-vip/kiem-tra"
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-pink-600 text-white shadow-sm whitespace-nowrap"
                >
                  👑 Quản lý Gói VIP
                </Link>
              </nav>
            ) : (
              <PublicNavLinks />
            )}
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle showLabel={false} />
            <NotificationBell email={user?.email ?? null} />
            <UserAccountMenu
              loginRedirectPath="/goi-vip/kiem-tra"
              userOverride={user}
              onLogoutComplete={() => {
                setUser(null);
                setActiveVip(null);
                setActivePackages([]);
                setHistory([]);
              }}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Page Header & Breadcrumb */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-gray-500 dark:text-[#e3bdbf] text-xs font-semibold">
              <Link
                href={isRecruiter ? '/goi-vip/doanh-nghiep' : '/goi-vip/ung-vien'}
                className="hover:text-[#b10e6b] dark:hover:text-[#ffb2b7] transition-colors"
              >
                Gói VIP &amp; Bảng giá
              </Link>
              <span>›</span>
              <span className="text-[#b10e6b] dark:text-[#ffb2b7]">Quản Lý Gói VIP &amp; Hội Viên</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-[#dfe2ee] tracking-tight">
              Quản Lý Gói VIP &amp; Hội Viên
            </h1>
            <p className="text-sm text-gray-600 dark:text-[#e3bdbf] max-w-2xl">
              Theo dõi trạng thái gói hội viên, hạn mức quyền lợi AI và lịch sử thanh toán của tài khoản{' '}
              <strong className="text-gray-900 dark:text-white">{user?.email || 'của bạn'}</strong>.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => loadVipStatus(user?.email)}
              className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#262a33] border border-pink-100 dark:border-[#5b4041]/40 text-xs font-bold hover:border-[#b10e6b] cursor-pointer"
            >
              ↻ Làm mới
            </button>
            <Link
              href={isRecruiter ? '/goi-vip/doanh-nghiep' : '/goi-vip/ung-vien'}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#b10e6b] to-[#ff516a] text-white text-xs font-bold shadow-md hover:opacity-95"
            >
              <span>Xem tất cả gói VIP</span>
              <span>→</span>
            </Link>
          </div>
        </section>

        {!user ? (
          <section className="rounded-3xl bg-white dark:bg-[#1c2028]/80 border border-pink-100 dark:border-[#ffb2b7]/30 p-8 text-center space-y-3">
            <h2 className="text-lg font-extrabold">Bạn chưa đăng nhập tài khoản</h2>
            <p className="text-xs text-gray-500 dark:text-[#e3bdbf]">
              Vui lòng đăng nhập để kiểm tra trạng thái gói VIP và lịch sử thanh toán.
            </p>
            <Link
              href="/login?from=/goi-vip/kiem-tra"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#b10e6b] text-white text-xs font-bold"
            >
              Đăng nhập ngay →
            </Link>
          </section>
        ) : loading ? (
          <section className="rounded-3xl bg-white dark:bg-[#1c2028]/80 border border-pink-100 dark:border-[#5b4041]/30 p-10 text-center text-xs text-gray-400">
            Đang tải dữ liệu gói VIP của tài khoản...
          </section>
        ) : (
          <>
            {/* Active Plan Card */}
            {activeVip ? (
              <section className="relative rounded-3xl bg-white dark:bg-[#1c2028]/80 backdrop-blur-xl border border-pink-200 dark:border-[#ffb2b7]/40 p-6 md:p-8 shadow-xl overflow-hidden">
                <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#ff516a]/15 blur-3xl pointer-events-none" />
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-50 dark:bg-[#ff516a]/20 border border-pink-200 dark:border-[#ffb2b7]/40 text-[#b10e6b] dark:text-[#ffb2b7] text-xs font-bold">
                        <span className="w-2 h-2 rounded-full bg-[#ff516a] animate-pulse" />
                        {activeVip.isActive ? 'Đang hoạt động' : 'Đã hết hạn'}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-gray-100 dark:bg-[#262a33] border border-gray-200 dark:border-[#5b4041]/40 text-gray-600 dark:text-[#e3bdbf] text-xs font-semibold">
                        Chu kỳ: {activeVip.cycleLabel}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                        Còn {activeVip.remainingDays} ngày
                      </span>
                    </div>

                    <div>
                      <div className="flex items-baseline gap-3 flex-wrap">
                        <h2 className="text-2xl font-extrabold text-gray-900 dark:text-[#dfe2ee]">
                          {activeVip.packageName}
                        </h2>
                        <span className="text-xl font-black text-[#b10e6b] dark:text-[#ffb2b7]">
                          {activeVip.finalPrice.toLocaleString('vi-VN')}đ
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-2 text-xs text-gray-600 dark:text-[#e3bdbf]">
                        <div>
                          📅 Ngày kích hoạt:{' '}
                          <strong className="text-gray-900 dark:text-white">
                            {new Date(activeVip.activatedAt).toLocaleDateString('vi-VN')}
                          </strong>
                        </div>
                        <div>
                          🔄 Hết hạn / Gia hạn tiếp theo:{' '}
                          <strong className="text-gray-900 dark:text-white">
                            {new Date(activeVip.expiresAt).toLocaleDateString('vi-VN')}
                          </strong>
                        </div>
                        <div>
                          🧾 Mã GD:{' '}
                          <strong className="font-mono text-[#b10e6b] dark:text-[#ffb2b7]">
                            {activeVip.transactionCode}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Auto-renew Toggle */}
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={autoRenew}
                        onClick={() => {
                          setAutoRenew((prev) => !prev);
                          showToast(!autoRenew ? 'Đã bật tự động gia hạn gói VIP.' : 'Đã tắt tự động gia hạn gói VIP.');
                        }}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          autoRenew ? 'bg-[#ff516a]' : 'bg-gray-300 dark:bg-[#31353e]'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                            autoRenew ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                      <span className="text-xs font-bold">Tự động gia hạn (Auto-renew)</span>
                      <span className={`text-xs font-semibold ${autoRenew ? 'text-[#b10e6b] dark:text-[#ffb2b7]' : 'text-gray-400'}`}>
                        {autoRenew ? 'Đang bật' : 'Đã tắt'}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 shrink-0">
                    <Link
                      href="/goi-vip"
                      className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#b10e6b] via-[#ff516a] to-[#aa0266] text-white text-xs font-bold shadow-lg hover:opacity-95 text-center"
                    >
                      👑 Nâng cấp / Gia hạn gói
                    </Link>
                    <Link
                      href={isRecruiter ? '/tuyen-dung' : '/goi-y-ai'}
                      className="px-4 py-3 rounded-xl bg-gray-100 dark:bg-[#262a33] border border-gray-200 dark:border-[#5b4041]/40 text-xs font-bold hover:border-[#b10e6b] text-center"
                    >
                      {isRecruiter ? 'Mở Bàn làm việc NTD' : 'Dùng Gợi ý AI ngay'}
                    </Link>
                    {!isRecruiter && (
                      <Link
                        href="/goi-y-ai?mode=interview"
                        className="px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md text-center"
                      >
                        🎙️ Phỏng vấn thử AI ngay →
                      </Link>
                    )}
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-3xl bg-white dark:bg-[#1c2028]/80 border border-pink-100 dark:border-[#5b4041]/40 p-8 text-center space-y-3">
                <div className="text-3xl">👑</div>
                <h2 className="text-lg font-extrabold">Tài khoản chưa có gói VIP đang hoạt động</h2>
                <p className="text-xs text-gray-500 dark:text-[#e3bdbf]">
                  Hãy chọn một gói VIP phù hợp để kích hoạt các đặc quyền nâng cao ngay lập tức.
                </p>
                <Link
                  href="/goi-vip"
                  className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#b10e6b] to-[#ff516a] text-white text-xs font-bold"
                >
                  Xem Bảng Giá Gói VIP →
                </Link>
              </section>
            )}

            {/* Active Valid Packages List */}
            <section className="rounded-2xl bg-white dark:bg-[#1c2028]/75 border border-pink-100 dark:border-[#5b4041]/30 p-6 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold flex items-center gap-2">
                    <span>📦</span> Danh Sách Gói VIP Đã Mua Còn Hạn ({activePackages.length})
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-[#e3bdbf] mt-0.5">
                    Các gói VIP đang còn hiệu lực của tài khoản. Bạn có thể chủ động hủy gói bất kỳ lúc nào.
                  </p>
                </div>
                <Link
                  href="/goi-vip"
                  className="text-xs font-bold text-[#b10e6b] dark:text-[#ffb2b7] hover:underline self-start sm:self-auto"
                >
                  + Mua thêm gói VIP
                </Link>
              </div>

              {activePackages.length === 0 ? (
                <div className="p-6 rounded-xl bg-gray-50 dark:bg-[#181c24]/70 border border-dashed border-gray-200 dark:border-[#5b4041]/30 text-center text-xs text-gray-500 dark:text-[#e3bdbf]">
                  Hiện tại bạn không có gói VIP nào còn hạn sử dụng.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activePackages.map((pkg) => (
                    <div
                      key={pkg.transactionCode}
                      className="rounded-xl p-4 bg-pink-50/50 dark:bg-[#181c24] border border-pink-200/80 dark:border-[#5b4041]/40 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-extrabold text-gray-900 dark:text-white">
                              {pkg.packageName}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                              Còn {pkg.remainingDays} ngày
                            </span>
                          </div>
                          <p className="text-[11px] font-mono text-gray-500 dark:text-[#e3bdbf] mt-1">
                            Mã GD: {pkg.transactionCode} · Chu kỳ: {pkg.cycleLabel}
                          </p>
                        </div>
                        <span className="text-sm font-black text-[#b10e6b] dark:text-[#ffb2b7] shrink-0">
                          {pkg.finalPrice.toLocaleString('vi-VN')}đ
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-pink-100 dark:border-[#5b4041]/30 text-[11px] text-gray-500 dark:text-[#e3bdbf]">
                        <span>
                          Hết hạn:{' '}
                          <strong className="text-gray-800 dark:text-white">
                            {new Date(pkg.expiresAt).toLocaleDateString('vi-VN')}
                          </strong>
                        </span>
                        <button
                          type="button"
                          disabled={cancellingCode === pkg.transactionCode}
                          onClick={() => handleCancelPackage(pkg.transactionCode, pkg.packageName)}
                          className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-600 hover:text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {cancellingCode === pkg.transactionCode ? 'Đang hủy...' : '✕ Hủy gói'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Usage & Quotas Bento 4 Cards (Chỉ hiển thị khi đang có gói VIP hoạt động) */}
            {activeVip ? (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold">
                    Thống Kê Mức Độ Sử Dụng Quyền Lợi ({activeVip.packageName})
                  </h3>
                  <span className="text-xs text-gray-500 dark:text-[#e3bdbf]">
                    Chu kỳ hiện tại: {new Date(activeVip.activatedAt).toLocaleDateString('vi-VN')} –{' '}
                    {new Date(activeVip.expiresAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {quotaCards.map((card, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-white dark:bg-[#1c2028]/75 border border-pink-100 dark:border-[#5b4041]/30 p-5 flex flex-col justify-between gap-4 hover:border-[#b10e6b] dark:hover:border-[#ffb2b7]/50 transition-all shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-10 h-10 rounded-xl bg-pink-50 dark:bg-[#ff516a]/15 border border-pink-200 dark:border-[#ffb2b7]/30 flex items-center justify-center text-lg">
                          {card.icon}
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-gray-100 dark:bg-[#262a33] text-[#b10e6b] dark:text-[#ffb2b7] text-[10px] font-extrabold">
                          {card.badge}
                        </span>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold">{card.title}</h4>
                        <p className="text-xs text-gray-500 dark:text-[#e3bdbf] mt-1">{card.usage}</p>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-gray-100 dark:bg-[#31353e] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#ff516a] to-[#aa0266]"
                          style={{ width: `${card.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <section className="rounded-2xl bg-white dark:bg-[#1c2028]/75 border border-dashed border-pink-200 dark:border-[#5b4041]/50 p-6 text-center space-y-2 shadow-xs">
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                  Thống Kê Mức Độ Sử Dụng Quyền Lợi
                </h3>
                <p className="text-xs text-gray-500 dark:text-[#e3bdbf]">
                  Bạn chưa có gói VIP nào đang hoạt động nên chưa có thanh tiến độ sử dụng quyền lợi.
                </p>
              </section>
            )}

            {/* Ví Tiền Hoàn & Liên Kết Tài Khoản Ngân Hàng */}
            <section id="wallet" className="scroll-mt-24 rounded-2xl bg-white dark:bg-[#1c2028]/75 border border-emerald-200/80 dark:border-[#5b4041]/40 p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-[#5b4041]/30 pb-4">
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
                    <span>💰</span> Ví Tiền Hoàn &amp; Tài Khoản Ngân Hàng
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-[#e3bdbf] mt-0.5">
                    Tiền hoàn từ gói VIP bị lỗi hoặc do Quản trị viên hoàn trả sẽ được chuyển vào Ví này. Nếu chưa liên kết ngân hàng, số dư được lưu giữ an toàn tại Ví.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="px-4 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-right">
                    <span className="block text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase">
                      Số dư khả dụng
                    </span>
                    <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                      {walletBalance.toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                  {bankAccount?.accountNumber && walletBalance > 0 && (
                    <button
                      type="button"
                      disabled={savingWallet}
                      onClick={handleWithdrawWallet}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      {savingWallet ? 'Đang chuyển...' : '💸 Rút về ngân hàng'}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Cột trái: Tài khoản ngân hàng nhận tiền hoàn */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold flex items-center gap-1.5">
                      <span>🏦</span> Tài khoản ngân hàng nhận tiền hoàn
                    </h4>
                    {bankAccount?.accountNumber && !editingBank && (
                      <button
                        type="button"
                        onClick={() => setEditingBank(true)}
                        className="text-xs font-bold text-[#b10e6b] dark:text-[#ffb2b7] hover:underline cursor-pointer"
                      >
                        ✏️ Đổi tài khoản
                      </button>
                    )}
                  </div>

                  {bankAccount?.accountNumber && !editingBank ? (
                    <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#181c24] border border-emerald-200 dark:border-emerald-800/50 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-gray-900 dark:text-white">{bankAccount.bankName}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                          ✓ Đã liên kết
                        </span>
                      </div>
                      <div className="font-mono font-bold text-sm text-gray-800 dark:text-slate-200">
                        {bankAccount.accountNumber}
                      </div>
                      <div className="text-gray-500 dark:text-[#e3bdbf]">
                        Chủ tài khoản: <strong className="text-gray-800 dark:text-white">{bankAccount.accountHolder}</strong>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSaveBankAccount} className="p-4 rounded-xl bg-amber-50/40 dark:bg-[#181c24] border border-amber-200/80 dark:border-[#5b4041]/40 space-y-3 text-xs">
                      {!bankAccount?.accountNumber && (
                        <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                          ⚠️ Bạn chưa liên kết tài khoản ngân hàng. Nếu có tiền hoàn, hệ thống sẽ giữ tiền tại Ví cho tới khi bạn điền tài khoản nhận tiền.
                        </p>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-gray-500 mb-1">Ngân hàng</label>
                          <select
                            value={bankForm.bankName}
                            onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0a0e16] border border-gray-200 dark:border-[#5b4041]/40 font-semibold"
                          >
                            <option value="Vietcombank">Vietcombank</option>
                            <option value="Techcombank">Techcombank</option>
                            <option value="MB Bank">MB Bank</option>
                            <option value="BIDV">BIDV</option>
                            <option value="VietinBank">VietinBank</option>
                            <option value="ACB">ACB</option>
                            <option value="VPBank">VPBank</option>
                            <option value="TPBank">TPBank</option>
                            <option value="Sacombank">Sacombank</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-gray-500 mb-1">Số tài khoản</label>
                          <input
                            type="text"
                            required
                            value={bankForm.accountNumber}
                            onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                            placeholder="VD: 1029384756"
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0a0e16] border border-gray-200 dark:border-[#5b4041]/40 font-mono"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-500 mb-1">Tên chủ tài khoản (không dấu)</label>
                        <input
                          type="text"
                          required
                          value={bankForm.accountHolder}
                          onChange={(e) => setBankForm({ ...bankForm, accountHolder: e.target.value })}
                          placeholder="VD: TRAN TRUNG NAM"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0a0e16] border border-gray-200 dark:border-[#5b4041]/40 uppercase"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        {editingBank && (
                          <button
                            type="button"
                            onClick={() => setEditingBank(false)}
                            className="px-3.5 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                          >
                            Hủy
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={savingWallet}
                          className="px-4 py-2 rounded-xl bg-[#b10e6b] hover:bg-[#930958] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {savingWallet ? 'Đang lưu...' : '🏦 Lưu tài khoản nhận tiền'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Cột phải: Biến động Ví tiền hoàn */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold flex items-center gap-1.5">
                    <span>📒</span> Lịch sử biến động Ví hoàn tiền
                  </h4>
                  {walletTransactions.length === 0 ? (
                    <div className="p-5 rounded-xl bg-gray-50 dark:bg-[#181c24] border border-gray-200 dark:border-[#5b4041]/30 text-xs text-gray-500 dark:text-[#e3bdbf] text-center">
                      Chưa có giao dịch hoàn tiền hoặc rút tiền nào trong Ví.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {walletTransactions.map((wtx) => (
                        <div
                          key={wtx.id}
                          className="p-3 rounded-xl bg-gray-50 dark:bg-[#181c24] border border-gray-200 dark:border-[#5b4041]/30 text-xs flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-gray-900 dark:text-white truncate">{wtx.description}</div>
                            <div className="text-[11px] text-gray-500 dark:text-[#e3bdbf]">
                              {new Date(wtx.createdAt).toLocaleString('vi-VN')}
                              {wtx.bankInfo ? ` · ${wtx.bankInfo}` : ''}
                            </div>
                          </div>
                          <div
                            className={`font-black shrink-0 ${
                              wtx.type === 'WITHDRAW'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {wtx.type === 'WITHDRAW' ? '-' : '+'}
                            {wtx.amount.toLocaleString('vi-VN')}đ
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* 2-Column: Payment Methods & VAT Billing Info */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Payment Methods */}
              <div className="rounded-2xl bg-white dark:bg-[#1c2028]/75 border border-pink-100 dark:border-[#5b4041]/30 p-6 flex flex-col justify-between gap-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold flex items-center gap-2">
                    <span>💳</span> Phương thức thanh toán
                  </h3>
                  <Link href="/goi-vip" className="text-xs font-bold text-[#b10e6b] dark:text-[#ffb2b7] hover:underline">
                    + Đổi khi thanh toán
                  </Link>
                </div>

                <div className="space-y-3 text-xs">
                  {[
                    { id: 'vnpay', badge: 'VNPAY', title: 'Cổng VNPAY Sandbox (NCB / QR)', desc: 'Kết nối xác thực OTP tự động' },
                    { id: 'vietqr', badge: 'VietQR', title: 'Chuyển khoản VietQR 24/7', desc: 'Quét mã ngân hàng tự động cộng gói' },
                    { id: 'card', badge: 'VISA', title: 'Thẻ Quốc tế / ATM Napas', desc: 'Hỗ trợ Visa, Mastercard & thẻ nội địa' },
                  ].map((m) => {
                    const isDef = defaultMethod === m.id;
                    return (
                      <div
                        key={m.id}
                        className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                          isDef
                            ? 'bg-pink-50/60 dark:bg-[#262a33]/80 border-[#b10e6b] dark:border-[#ffb2b7]/50'
                            : 'bg-gray-50 dark:bg-[#181c24] border-gray-200 dark:border-[#5b4041]/30'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-8 rounded-lg bg-white dark:bg-[#0a0e16] border border-gray-200 dark:border-[#5b4041]/40 flex items-center justify-center font-extrabold text-[11px]">
                            {m.badge}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold">{m.title}</span>
                              {isDef && (
                                <span className="px-2 py-0.5 rounded-full bg-[#b10e6b]/15 text-[#b10e6b] dark:text-[#ffb2b7] text-[10px] font-bold">
                                  Mặc định
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-gray-500 dark:text-[#e3bdbf]">{m.desc}</p>
                          </div>
                        </div>
                        {!isDef && (
                          <button
                            type="button"
                            onClick={() => {
                              setDefaultMethod(m.id as 'vnpay' | 'vietqr' | 'card');
                              showToast(`Đã đặt ${m.badge} làm phương thức mặc định.`);
                            }}
                            className="text-[11px] font-bold text-gray-500 dark:text-[#e3bdbf] hover:text-[#b10e6b] cursor-pointer shrink-0"
                          >
                            Đặt mặc định
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* VAT Billing Info */}
              <div className="rounded-2xl bg-white dark:bg-[#1c2028]/75 border border-pink-100 dark:border-[#5b4041]/30 p-6 flex flex-col justify-between gap-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold flex items-center gap-2">
                    <span>🧾</span> Thông tin xuất hóa đơn VAT
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingVat((p) => !p)}
                    className="px-3.5 py-1.5 rounded-lg bg-gray-100 dark:bg-[#262a33] border border-gray-200 dark:border-[#5b4041]/40 text-xs font-bold hover:border-[#b10e6b] cursor-pointer"
                  >
                    {editingVat ? 'Đóng' : 'Chỉnh sửa'}
                  </button>
                </div>

                {editingVat ? (
                  <form onSubmit={handleSaveVat} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-bold mb-1">Tên cá nhân / Doanh nghiệp</label>
                      <input
                        type="text"
                        value={vatInfo.entityName}
                        onChange={(e) => setVatInfo({ ...vatInfo, entityName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-[#181c24] border border-gray-200 dark:border-[#5b4041]/50"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Mã số thuế</label>
                      <input
                        type="text"
                        value={vatInfo.taxCode}
                        onChange={(e) => setVatInfo({ ...vatInfo, taxCode: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-[#181c24] border border-gray-200 dark:border-[#5b4041]/50 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Email nhận hóa đơn điện tử</label>
                      <input
                        type="email"
                        value={vatInfo.email}
                        onChange={(e) => setVatInfo({ ...vatInfo, email: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-[#181c24] border border-gray-200 dark:border-[#5b4041]/50"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#b10e6b] text-white font-bold cursor-pointer"
                    >
                      Lưu thông tin VAT
                    </button>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50 dark:bg-[#181c24]/80 border border-gray-200/70 dark:border-[#5b4041]/25 text-xs">
                    <div>
                      <span className="text-gray-500 dark:text-[#e3bdbf] block">Tên cá nhân / Doanh nghiệp</span>
                      <span className="font-bold text-sm mt-0.5 block">{vatInfo.entityName || 'Chưa cập nhật'}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-[#e3bdbf] block">Mã số thuế</span>
                      <span className="font-mono font-bold text-sm mt-0.5 block">{vatInfo.taxCode}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-gray-500 dark:text-[#e3bdbf] block">Email nhận hóa đơn điện tử</span>
                      <span className="font-bold text-sm text-[#b10e6b] dark:text-[#ffb2b7] mt-0.5 block">
                        {vatInfo.email}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Billing History Table */}
            <section className="rounded-2xl bg-white dark:bg-[#1c2028]/75 border border-pink-100 dark:border-[#5b4041]/30 overflow-hidden shadow-xs">
              <div className="p-6 border-b border-gray-100 dark:border-[#5b4041]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <span>🕒</span> Lịch Sử Giao Dịch &amp; Hóa Đơn
                </h3>
                <span className="text-xs text-gray-500 dark:text-[#e3bdbf]">
                  Tổng {history.length} giao dịch của tài khoản
                </span>
              </div>

              {history.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400">Chưa có giao dịch nạp VIP nào.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-[#181c24]/80 text-gray-500 dark:text-[#e3bdbf] font-bold border-b border-gray-100 dark:border-[#5b4041]/20">
                        <th className="py-3.5 px-6">Mã giao dịch</th>
                        <th className="py-3.5 px-6">Ngày thanh toán</th>
                        <th className="py-3.5 px-6">Gói dịch vụ</th>
                        <th className="py-3.5 px-6">Phương thức</th>
                        <th className="py-3.5 px-6">Số tiền</th>
                        <th className="py-3.5 px-6">Trạng thái</th>
                        <th className="py-3.5 px-6 text-right">Hóa đơn</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-[#5b4041]/20">
                      {history.map((tx) => (
                        <tr key={tx.transactionCode} className="hover:bg-pink-50/40 dark:hover:bg-[#262a33]/40 transition-colors">
                          <td className="py-4 px-6 font-mono font-bold text-gray-900 dark:text-white">
                            {tx.transactionCode}
                          </td>
                          <td className="py-4 px-6 text-gray-500 dark:text-[#e3bdbf]">
                            {new Date(tx.createdAt).toLocaleString('vi-VN')}
                          </td>
                          <td className="py-4 px-6 font-semibold">{tx.packageName}</td>
                          <td className="py-4 px-6 uppercase font-bold text-[11px]">{tx.paymentMethod}</td>
                          <td className="py-4 px-6 font-extrabold text-[#b10e6b] dark:text-[#ffb2b7]">
                            {tx.finalPrice.toLocaleString('vi-VN')}đ
                          </td>
                          <td className="py-4 px-6">
                            {tx.status === 'COMPLETED' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-[#262a33] border border-emerald-200 dark:border-[#ffb2b7]/30 text-emerald-700 dark:text-[#ffb2b7] text-[10px] font-bold">
                                Thành công
                              </span>
                            ) : tx.status === 'CANCELLED' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/40 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                                Đã hủy gói
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-[#93000a]/40 border border-rose-200 dark:border-[#ffb4ab]/30 text-rose-700 dark:text-[#ffb4ab] text-[10px] font-bold">
                                Lỗi / Thất bại
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              {tx.status === 'COMPLETED' && (
                                <button
                                  type="button"
                                  disabled={sendingVatCode === tx.transactionCode}
                                  onClick={() => handleSendVatEmail(tx)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-pink-50 dark:bg-[#262a33] border border-pink-200 dark:border-[#ffb2b7]/40 text-[#b10e6b] dark:text-[#ffb2b7] hover:bg-pink-100 text-xs font-bold cursor-pointer disabled:opacity-50"
                                >
                                  <span>📧</span>
                                  <span>{sendingVatCode === tx.transactionCode ? 'Đang gửi...' : 'Gửi VAT'}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handlePrintInvoice(tx)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-[#262a33] border border-gray-200 dark:border-[#5b4041]/40 hover:border-[#b10e6b] text-xs font-bold cursor-pointer"
                              >
                                <span>⬇</span>
                                <span>Tải PDF</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        <FooterLinksSection />
      </main>

      {cancelConfirmPkg && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-rose-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-extrabold uppercase mb-1">
                  Xác nhận hủy gói VIP
                </span>
                <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">
                  Hủy gói &ldquo;{cancelConfirmPkg.packageName}&rdquo;?
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                  Mã giao dịch: <span className="font-mono font-bold">{cancelConfirmPkg.transactionCode}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelConfirmPkg(null)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-200 leading-relaxed">
              ⚠️ <strong>Lưu ý quan trọng (Không hoàn tiền):</strong> Khi bạn tự hủy gói{' '}
              <strong>{cancelConfirmPkg.packageName}</strong>, gói sẽ <strong>ngừng hiệu lực ngay lập tức</strong> và hệ thống{' '}
              <strong>KHÔNG hoàn tiền</strong> cho phần thời gian còn lại.
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setCancelConfirmPkg(null)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                Giữ lại gói
              </button>
              <button
                type="button"
                disabled={cancellingCode === cancelConfirmPkg.transactionCode}
                onClick={confirmCancelPackage}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
              >
                {cancellingCode === cancelConfirmPkg.transactionCode
                  ? 'Đang hủy...'
                  : 'Tôi hiểu (Không hoàn tiền) & Hủy gói'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-2.5 rounded-full shadow-2xl text-xs font-bold">
          ✅ {toastMsg}
        </div>
      )}
    </div>
  );
}
