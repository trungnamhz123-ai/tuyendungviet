'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BrandLogo, ThemeToggle, NotificationBell } from '@/components/common';
import { UserAccountMenu } from '@/components/layout/UserAccountMenu';
import { FooterLinksSection } from '@/features/jobs/components/FooterLinksSection';
import { authStorage } from '@/core/storage/auth.storage';
import {
  DEFAULT_PAYMENT_GATEWAY_CONFIG,
  DEFAULT_VOUCHER_CONFIG,
  PaymentGatewayConfig,
  VoucherCodeItem,
} from '@/lib/recruiter/packages';
import { User } from '@/types/common';

type PaymentTab = 'qr' | 'wallet' | 'card';
type WalletOption = 'momo' | 'zalopay' | 'vnpay';

const VOUCHERS: Record<string, number> = {
  VIP2025: 50000,
  TDV50: 50000,
  TDV100: 100000,
};

function ThanhToanContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const packageId = searchParams.get('packageId') || 'CAND_VIP_PRO';
  const packageName = searchParams.get('packageName') || 'VIP PRO AI';
  const cycleLabel = searchParams.get('cycle') || 'Hàng tháng • Tự động gia hạn';
  const basePrice = Number(searchParams.get('price') || 199000);
  const originalPrice = Number(searchParams.get('originalPrice') || basePrice);
  const deductedFee = Number(searchParams.get('deductedFee') || Math.max(0, originalPrice - basePrice));

  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [gatewayCfg, setGatewayCfg] = useState<PaymentGatewayConfig>(DEFAULT_PAYMENT_GATEWAY_CONFIG);
  const [activeTab, setActiveTab] = useState<PaymentTab>('qr');
  const [selectedWallet, setSelectedWallet] = useState<WalletOption>('momo');

  // Card fields + inline validation
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('');

  // VAT fields
  const [needVat, setNeedVat] = useState(false);
  const [vatCompany, setVatCompany] = useState('');
  const [vatTax, setVatTax] = useState('');
  const [vatEmail, setVatEmail] = useState('');

  // Voucher
  const [showVoucherBox, setShowVoucherBox] = useState(DEFAULT_VOUCHER_CONFIG.showVoucherBox);
  const [liveVouchers, setLiveVouchers] = useState<VoucherCodeItem[]>(DEFAULT_VOUCHER_CONFIG.vouchers);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const [voucherMsg, setVoucherMsg] = useState<{ text: string; ok: boolean } | null>(null);

  // Errors & status
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [transferCode] = useState(() => `TDV${Date.now().toString().slice(-6)}`);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3500);
  };

  useEffect(() => {
    const cookies = typeof document !== 'undefined' ? document.cookie : '';
    const hasRecCookie = /(?:^|;\s*)(?:recruiter_user_role|user_role)=Recruiter(?:;|$)/.test(cookies);
    const hasAdminCookie = /(?:^|;\s*)(?:admin_user_role|user_role)=Admin(?:;|$)/.test(cookies);
    const current =
      authStorage.getUser() ||
      (hasRecCookie ? authStorage.getUser('recruiter') : null) ||
      (hasAdminCookie ? authStorage.getUser('admin') : null) ||
      null;
    setUser(current);
    setAuthChecked(true);
    if (current?.email) {
      setVatEmail(current.email);
    }

    fetch('/api/admin/governance')
      .then((r) => r.json())
      .then((json) => {
        const rawGw = json?.data?.paymentGatewayConfig || json?.data?.paymentGateway;
        if (json?.success && rawGw) {
          const merged = { ...DEFAULT_PAYMENT_GATEWAY_CONFIG, ...rawGw };
          setGatewayCfg(merged);

          const hasAnyWallet = Boolean(merged.enableMomo || merged.enableZalopay || merged.enableVnpay);
          if (merged.enableVietqr) {
            setActiveTab('qr');
          } else if (hasAnyWallet) {
            setActiveTab('wallet');
          } else if (merged.enableCard) {
            setActiveTab('card');
          }

          if (merged.enableVnpay) setSelectedWallet('vnpay');
          else if (merged.enableZalopay) setSelectedWallet('zalopay');
          else if (merged.enableMomo) setSelectedWallet('momo');

          if (!merged.allowVatInvoice) setNeedVat(false);
        }
        if (json?.success && json.data?.voucherConfig) {
          const vCfg = json.data.voucherConfig;
          const visible = Boolean(vCfg.showVoucherBox ?? true);
          setShowVoucherBox(visible);
          setLiveVouchers(Array.isArray(vCfg.vouchers) ? vCfg.vouchers : DEFAULT_VOUCHER_CONFIG.vouchers);
          if (!visible) {
            setVoucherDiscount(0);
          }
        }
      })
      .catch(() => {});
  }, []);

  const finalAmount = Math.max(0, basePrice - voucherDiscount);

  const handleCopy = (text: string, key: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleApplyVoucher = () => {
    const normalized = voucherCode.trim().toUpperCase();
    if (!normalized) {
      setVoucherMsg({ text: 'Vui lòng nhập mã giảm giá.', ok: false });
      return;
    }
    const found = liveVouchers.find((v) => v.code === normalized && v.isActive);
    if (!found) {
      setVoucherDiscount(0);
      setVoucherMsg({ text: 'Mã giảm giá không hợp lệ hoặc đã hết hạn.', ok: false });
      return;
    }
    const applied = Math.min(found.discountVnd, basePrice);
    setVoucherDiscount(applied);
    setVoucherMsg({
      text: `Áp dụng mã ${normalized} thành công (-${applied.toLocaleString('vi-VN')}đ)!`,
      ok: true,
    });
  };

  const clearError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const handleConfirmPayment = async () => {
    const errors: Record<string, string> = {};

    if (activeTab === 'card') {
      if (cardNumber.replace(/\s+/g, '').length < 12) {
        errors.cardNumber = 'Vui lòng nhập số thẻ hợp lệ (tối thiểu 12 số).';
      }
      if (!cardExpiry.trim()) {
        errors.cardExpiry = 'Vui lòng nhập ngày hết hạn (MM/YY).';
      }
      if (cardCvv.trim().length < 3) {
        errors.cardCvv = 'Vui lòng nhập mã bảo mật CVV (3–4 số).';
      }
      if (!cardHolder.trim()) {
        errors.cardHolder = 'Vui lòng nhập tên chủ thẻ in trên thẻ.';
      }
    }

    if (needVat) {
      if (!vatCompany.trim()) {
        errors.vatCompany = 'Vui lòng nhập tên cá nhân / doanh nghiệp.';
      }
      if (!vatTax.trim()) {
        errors.vatTax = 'Vui lòng nhập mã số thuế.';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      showToast('Vui lòng điền đầy đủ các thông tin bắt buộc được đánh dấu đỏ.');
      return;
    }
    setFieldErrors({});

    if (!user?.email) {
      showToast('Vui lòng đăng nhập tài khoản trước khi xác nhận thanh toán.');
      router.push(`/login?from=${encodeURIComponent('/thanh-toan')}`);
      return;
    }

    setProcessing(true);
    const vatNote = needVat ? `VAT: ${vatCompany} - MST ${vatTax}` : '';
    const voucherNote = voucherDiscount > 0 ? `Voucher -${voucherDiscount.toLocaleString('vi-VN')}đ` : '';
    const combinedNote = [vatNote, voucherNote].filter(Boolean).join(' | ');

    try {
      if (activeTab === 'wallet') {
        const endpoint =
          selectedWallet === 'vnpay'
            ? '/api/vnpay/create-payment'
            : selectedWallet === 'momo'
            ? '/api/payments/momo/create'
            : '/api/payments/zalopay/create';

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userEmail: user.email,
            userName: user.name || user.email.split('@')[0],
            role: user.role === 'Recruiter' ? 'Recruiter' : 'Candidate',
            packageId,
            packageName,
            cycleLabel,
            originalPrice,
            deductedFee: deductedFee + voucherDiscount,
            finalPrice: finalAmount,
            note: combinedNote,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json?.success || !json.paymentUrl) {
          showToast(json?.message || 'Không thể khởi tạo cổng thanh toán.');
          return;
        }
        window.location.href = json.paymentUrl;
        return;
      }

      const method = activeTab === 'card' ? 'card' : 'vietqr';
      const res = await fetch('/api/vip-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: user.email,
          userName: user.name || user.email.split('@')[0],
          role: user.role === 'Recruiter' ? 'Recruiter' : 'Candidate',
          packageId,
          packageName,
          cycleLabel,
          originalPrice,
          deductedFee: deductedFee + voucherDiscount,
          finalPrice: finalAmount,
          paymentMethod: method,
          vatInfo: needVat
            ? {
                needVat: true,
                entityName: vatCompany.trim(),
                taxCode: vatTax.trim(),
                email: vatEmail.trim() || user.email,
              }
            : undefined,
          note:
            activeTab === 'card'
              ? `Card (*${cardNumber.replace(/\s+/g, '').slice(-4)})${combinedNote ? ` · ${combinedNote}` : ''}`
              : `VietQR (${transferCode})${combinedNote ? ` · ${combinedNote}` : ''}`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        showToast(json?.message || 'Thanh toán không thành công.');
        return;
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('vip_status_changed'));
      }
      showToast(
        json.vatEmailSent
          ? `Thanh toán thành công! Đã gửi hóa đơn VAT về ${vatEmail.trim() || user.email}.`
          : 'Thanh toán thành công! Đang chuyển tới trang Quản Lý VIP...'
      );
      setTimeout(() => {
        router.push('/goi-vip/kiem-tra');
      }, 900);
    } catch {
      showToast('Có lỗi kết nối khi xử lý thanh toán.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fdf7fb] dark:bg-slate-950 text-gray-900 dark:text-slate-100 font-sans flex flex-col antialiased transition-colors">
      {/* TopNavBar */}
      <header className="sticky top-0 z-50 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-pink-100 dark:border-slate-800 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex items-center justify-between h-16 w-full gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <BrandLogo
              variant={user?.role === 'Recruiter' ? 'recruiter' : 'candidate'}
              subtitle="Cổng Thanh Toán"
            />
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle showLabel={false} />
            <NotificationBell email={user?.email ?? null} />
            <UserAccountMenu
              loginRedirectPath="/thanh-toan"
              userOverride={user}
              onLogoutComplete={() => setUser(null)}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-10">
        {/* Breadcrumb & Page Header */}
        <div className="mb-8">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-gray-500 dark:text-slate-400 text-xs mb-3"
          >
            <Link href="/goi-vip" className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors">
              Gói VIP
            </Link>
            <span>›</span>
            <Link href="/goi-vip/kiem-tra" className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors">
              Quản Lý Gói VIP
            </Link>
            <span>›</span>
            <span className="text-pink-600 dark:text-pink-400 font-bold">Cổng Thanh Toán</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-extrabold text-gray-900 dark:text-white mb-2 tracking-tight">
                Cổng Thanh Toán An Toàn
              </h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300">
                Hoàn tất thanh toán để kích hoạt ngay đặc quyền{' '}
                <span className="text-pink-600 dark:text-pink-400 font-bold">{packageName}</span>.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 text-xs font-bold self-start md:self-auto shadow-xs">
              <span>🛡️</span>
              <span>Phiên giao dịch được mã hóa đầu cuối</span>
            </div>
          </div>
        </div>

        {/* 2-Column Checkout Layout */}
        {!authChecked ? (
          <div className="bg-white/95 dark:bg-slate-900/90 border border-pink-100 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-gray-500">
            Đang kiểm tra trạng thái đăng nhập...
          </div>
        ) : !user ? (
          <div className="max-w-xl mx-auto bg-white/95 dark:bg-slate-900/90 border border-pink-200 dark:border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-pink-50 dark:bg-slate-800 text-pink-600 dark:text-pink-400 flex items-center justify-center text-3xl mx-auto">
              🔒
            </div>
            <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">
              Vui lòng đăng nhập để thanh toán
            </h2>
            <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
              Bạn cần đăng nhập tài khoản trước khi thực hiện nạp tiền và kích hoạt gói{' '}
              <strong className="text-pink-600 dark:text-pink-400">{packageName}</strong>.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link
                href={`/login?from=${encodeURIComponent(`/thanh-toan?${searchParams.toString()}`)}`}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-sm font-bold shadow-md"
              >
                🔑 Đăng nhập ngay
              </Link>
              <Link
                href="/goi-vip"
                className="px-5 py-3 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-sm font-bold"
              >
                ← Quay lại Gói VIP
              </Link>
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Payment Method Selection */}
            <section className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-xl border border-pink-100 dark:border-slate-800 rounded-2xl p-5 md:p-7 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-extrabold text-gray-900 dark:text-white flex items-center gap-2.5">
                  <span>💳</span>
                  <span>Chọn phương thức thanh toán</span>
                </h2>
              </div>

              {gatewayCfg.maintenanceNotice && (
                <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-200">
                  📢 {gatewayCfg.maintenanceNotice}
                </div>
              )}

              {/* Payment Method Tabs filtered by Admin config */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6" role="tablist">
                {[
                  {
                    id: 'qr' as PaymentTab,
                    icon: '🔳',
                    title: 'Chuyển khoản QR',
                    sub: 'VietQR / Ngân hàng 24/7',
                    enabled: gatewayCfg.enableVietqr,
                  },
                  {
                    id: 'wallet' as PaymentTab,
                    icon: '📱',
                    title: 'Ví điện tử',
                    sub: [
                      gatewayCfg.enableMomo ? 'MoMo' : '',
                      gatewayCfg.enableZalopay ? 'ZaloPay' : '',
                      gatewayCfg.enableVnpay ? 'VNPay' : '',
                    ]
                      .filter(Boolean)
                      .join(', ') || 'Đang tạm đóng',
                    enabled: Boolean(gatewayCfg.enableMomo || gatewayCfg.enableZalopay || gatewayCfg.enableVnpay),
                  },
                  {
                    id: 'card' as PaymentTab,
                    icon: '💳',
                    title: 'Thẻ Quốc tế',
                    sub: 'Visa / Mastercard / JCB',
                    enabled: gatewayCfg.enableCard,
                  },
                ]
                  .filter((tab) => tab.enabled)
                  .map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        setFieldErrors({});
                      }}
                      className={`group relative flex flex-col items-start p-4 rounded-xl text-left transition-all cursor-pointer ${
                        isActive
                          ? 'border-2 border-pink-500 bg-pink-50/70 dark:bg-rose-950/30 shadow-xs'
                          : 'border border-pink-100 dark:border-slate-800 bg-pink-50/20 dark:bg-slate-800/40 hover:border-pink-300 dark:hover:border-pink-700'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-2">
                        <span className="text-xl">{tab.icon}</span>
                        {isActive && (
                          <span className="w-5 h-5 rounded-full bg-pink-500 text-white text-[11px] font-black flex items-center justify-center">
                            ✓
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-bold text-gray-900 dark:text-white">{tab.title}</span>
                      <span className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">{tab.sub}</span>
                    </button>
                  );
                })}
              </div>

              {/* Panel 1: VietQR */}
              {activeTab === 'qr' && (
                <div className="bg-pink-50/40 dark:bg-slate-800/60 border border-pink-100 dark:border-slate-700/70 rounded-xl p-5 md:p-6">
                  <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
                    <div className="flex flex-col items-center shrink-0">
                      <div className="p-3 rounded-xl bg-white shadow-md border-2 border-pink-300">
                        <img
                          alt="Mã QR Thanh Toán VietQR"
                          className="w-44 h-44 object-contain rounded-lg"
                          src={`https://img.vietqr.io/image/${encodeURIComponent(
                            gatewayCfg.vietqrBankId || 'VCB'
                          )}-${encodeURIComponent(
                            (gatewayCfg.vietqrAccountNo || '1029384756').replace(/\s+/g, '')
                          )}-compact2.png?amount=${finalAmount}&addInfo=${encodeURIComponent(
                            transferCode
                          )}&accountName=${encodeURIComponent(
                            gatewayCfg.vietqrAccountName || 'CTY CP TUYEN DUNG VIET'
                          )}`}
                        />
                      </div>
                      <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-pink-100 dark:bg-rose-950/60 border border-pink-200 dark:border-rose-800">
                        <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
                        <span className="text-xs font-bold text-pink-600 dark:text-pink-400">
                          Đang chờ quét mã...
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 w-full space-y-3.5 text-sm">
                      <div className="flex items-center justify-between pb-2.5 border-b border-pink-100 dark:border-slate-700">
                        <span className="text-gray-500 dark:text-slate-400">Ngân hàng</span>
                        <span className="font-bold text-gray-900 dark:text-white">
                          {gatewayCfg.vietqrBankName || gatewayCfg.vietqrBankId || 'Vietcombank'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pb-2.5 border-b border-pink-100 dark:border-slate-700">
                        <span className="text-gray-500 dark:text-slate-400">Số tài khoản</span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold font-mono text-gray-900 dark:text-white tracking-wider">
                            {gatewayCfg.vietqrAccountNo || '1029384756'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(gatewayCfg.vietqrAccountNo || '1029384756', 'acc')}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-pink-200 dark:border-slate-700 text-pink-600 dark:text-pink-400 text-xs font-bold cursor-pointer"
                          >
                            {copiedKey === 'acc' ? 'Đã chép' : 'Sao chép'}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pb-2.5 border-b border-pink-100 dark:border-slate-700">
                        <span className="text-gray-500 dark:text-slate-400">Chủ tài khoản</span>
                        <span className="font-bold text-gray-900 dark:text-white">
                          {gatewayCfg.vietqrAccountName || 'CTY CP TUYEN DUNG VIET'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500 dark:text-slate-400">Nội dung chuyển khoản</span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold font-mono text-pink-600 dark:text-pink-400">
                            {transferCode}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(transferCode, 'note')}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-pink-200 dark:border-slate-700 text-pink-600 dark:text-pink-400 text-xs font-bold cursor-pointer"
                          >
                            {copiedKey === 'note' ? 'Đã chép' : 'Sao chép'}
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-slate-400 pt-1">
                        Mở ứng dụng ngân hàng bất kỳ, chọn quét mã QR để hệ thống tự động điền chính xác số tiền và nội dung chuyển khoản.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Panel 2: E-Wallet */}
              {activeTab === 'wallet' && (
                <div className="bg-pink-50/40 dark:bg-slate-800/60 border border-pink-100 dark:border-slate-700/70 rounded-xl p-5 md:p-6">
                  <p className="text-sm text-gray-600 dark:text-slate-300 mb-4">
                    Chọn ví điện tử bạn muốn sử dụng để thanh toán nhanh:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { id: 'momo' as WalletOption, label: 'MoMo', tag: 'Siêu tốc', enabled: gatewayCfg.enableMomo },
                      { id: 'zalopay' as WalletOption, label: 'ZaloPay', tag: 'Miễn phí GD', enabled: gatewayCfg.enableZalopay },
                      { id: 'vnpay' as WalletOption, label: 'VNPay Sandbox', tag: '40+ Ngân hàng', enabled: gatewayCfg.enableVnpay },
                    ]
                      .filter((w) => w.enabled)
                      .map((w) => (
                      <label
                        key={w.id}
                        className={`cursor-pointer flex items-center gap-3 p-4 rounded-xl border transition-all ${
                          selectedWallet === w.id
                            ? 'bg-pink-50 dark:bg-rose-950/40 border-2 border-pink-500'
                            : 'bg-white dark:bg-slate-900 border-pink-100 dark:border-slate-700 hover:border-pink-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="ewallet"
                          checked={selectedWallet === w.id}
                          onChange={() => setSelectedWallet(w.id)}
                          className="text-pink-600 focus:ring-pink-500"
                        />
                        <div>
                          <span className="block text-sm font-bold text-gray-900 dark:text-white">
                            {w.label}
                          </span>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-pink-100 dark:bg-rose-950/60 text-pink-600 dark:text-pink-300 text-[10px] font-bold">
                            {w.tag}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Panel 3: International Card */}
              {activeTab === 'card' && (
                <div className="bg-pink-50/40 dark:bg-slate-800/60 border border-pink-100 dark:border-slate-700/70 rounded-xl p-5 md:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm text-gray-600 dark:text-slate-300">
                      Hỗ trợ thẻ tín dụng &amp; ghi nợ quốc tế
                    </span>
                    <div className="flex items-center gap-2">
                      {['VISA', 'Mastercard', 'JCB'].map((b) => (
                        <span
                          key={b}
                          className="px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 text-[10px] font-bold"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 text-xs sm:text-sm">
                    <div>
                      <label
                        className={`block font-bold mb-1.5 ${
                          fieldErrors.cardNumber ? 'text-red-600 dark:text-red-400' : ''
                        }`}
                        htmlFor="card-number"
                      >
                        Số thẻ
                      </label>
                      <input
                        id="card-number"
                        type="text"
                        value={cardNumber}
                        onChange={(e) => {
                          setCardNumber(e.target.value);
                          clearError('cardNumber');
                        }}
                        placeholder="4532 •••• •••• 8910"
                        className={`w-full rounded-xl border px-4 py-3 font-mono transition-colors ${
                          fieldErrors.cardNumber
                            ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                            : 'bg-white dark:bg-slate-900 border-pink-100 dark:border-slate-700'
                        }`}
                      />
                      {fieldErrors.cardNumber && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
                          {fieldErrors.cardNumber}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          className={`block font-bold mb-1.5 ${
                            fieldErrors.cardExpiry ? 'text-red-600 dark:text-red-400' : ''
                          }`}
                          htmlFor="card-expiry"
                        >
                          Ngày hết hạn
                        </label>
                        <input
                          id="card-expiry"
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => {
                            setCardExpiry(e.target.value);
                            clearError('cardExpiry');
                          }}
                          placeholder="MM / YY"
                          maxLength={7}
                          className={`w-full rounded-xl border px-4 py-3 font-mono transition-colors ${
                            fieldErrors.cardExpiry
                              ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                              : 'bg-white dark:bg-slate-900 border-pink-100 dark:border-slate-700'
                          }`}
                        />
                        {fieldErrors.cardExpiry && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
                            {fieldErrors.cardExpiry}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          className={`block font-bold mb-1.5 ${
                            fieldErrors.cardCvv ? 'text-red-600 dark:text-red-400' : ''
                          }`}
                          htmlFor="card-cvv"
                        >
                          Mã bảo mật (CVV)
                        </label>
                        <input
                          id="card-cvv"
                          type="password"
                          value={cardCvv}
                          onChange={(e) => {
                            setCardCvv(e.target.value);
                            clearError('cardCvv');
                          }}
                          placeholder="•••"
                          maxLength={4}
                          className={`w-full rounded-xl border px-4 py-3 font-mono transition-colors ${
                            fieldErrors.cardCvv
                              ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                              : 'bg-white dark:bg-slate-900 border-pink-100 dark:border-slate-700'
                          }`}
                        />
                        {fieldErrors.cardCvv && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
                            {fieldErrors.cardCvv}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        className={`block font-bold mb-1.5 ${
                          fieldErrors.cardHolder ? 'text-red-600 dark:text-red-400' : ''
                        }`}
                        htmlFor="card-holder"
                      >
                        Tên chủ thẻ (in trên thẻ)
                      </label>
                      <input
                        id="card-holder"
                        type="text"
                        value={cardHolder}
                        onChange={(e) => {
                          setCardHolder(e.target.value.toUpperCase());
                          clearError('cardHolder');
                        }}
                        placeholder="NGUYEN VAN A"
                        className={`w-full rounded-xl border px-4 py-3 uppercase transition-colors ${
                          fieldErrors.cardHolder
                            ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                            : 'bg-white dark:bg-slate-900 border-pink-100 dark:border-slate-700'
                        }`}
                      />
                      {fieldErrors.cardHolder && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
                          {fieldErrors.cardHolder}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* VAT Electronic Invoice Section */}
            {gatewayCfg.allowVatInvoice && (
            <section className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-xl border border-pink-100 dark:border-slate-800 rounded-2xl p-5 md:p-7 shadow-sm">
              <label className="flex items-center justify-between cursor-pointer select-none">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={needVat}
                    onChange={(e) => setNeedVat(e.target.checked)}
                    className="w-5 h-5 rounded accent-pink-600"
                  />
                  <div>
                    <span className="block text-base font-extrabold text-gray-900 dark:text-white">
                      Thông tin xuất hóa đơn VAT điện tử
                    </span>
                    <span className="block text-xs text-gray-500 dark:text-slate-400">
                      Tùy chọn — Hóa đơn điện tử sẽ được gửi qua email trong 24 giờ
                    </span>
                  </div>
                </div>
                <span className="text-xl">🧾</span>
              </label>

              {needVat && (
                <div className="mt-5 pt-5 border-t border-pink-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="md:col-span-2">
                    <label
                      className={`block font-bold mb-1.5 ${
                        fieldErrors.vatCompany ? 'text-red-600 dark:text-red-400' : ''
                      }`}
                    >
                      Tên cá nhân / Doanh nghiệp
                    </label>
                    <input
                      type="text"
                      value={vatCompany}
                      onChange={(e) => {
                        setVatCompany(e.target.value);
                        clearError('vatCompany');
                      }}
                      placeholder="Công ty Cổ phần Công nghệ Tuyển Dụng Việt"
                      className={`w-full rounded-xl border px-4 py-2.5 ${
                        fieldErrors.vatCompany
                          ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                          : 'bg-pink-50/30 dark:bg-slate-800 border-pink-100 dark:border-slate-700'
                      }`}
                    />
                    {fieldErrors.vatCompany && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
                        {fieldErrors.vatCompany}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      className={`block font-bold mb-1.5 ${
                        fieldErrors.vatTax ? 'text-red-600 dark:text-red-400' : ''
                      }`}
                    >
                      Mã số thuế
                    </label>
                    <input
                      type="text"
                      value={vatTax}
                      onChange={(e) => {
                        setVatTax(e.target.value);
                        clearError('vatTax');
                      }}
                      placeholder="0101234567"
                      className={`w-full rounded-xl border px-4 py-2.5 font-mono ${
                        fieldErrors.vatTax
                          ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                          : 'bg-pink-50/30 dark:bg-slate-800 border-pink-100 dark:border-slate-700'
                      }`}
                    />
                    {fieldErrors.vatTax && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
                        {fieldErrors.vatTax}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block font-bold mb-1.5">Email nhận hóa đơn</label>
                    <input
                      type="email"
                      value={vatEmail}
                      onChange={(e) => setVatEmail(e.target.value)}
                      placeholder="ketoan@company.vn"
                      className="w-full rounded-xl bg-pink-50/30 dark:bg-slate-800 border border-pink-100 dark:border-slate-700 px-4 py-2.5"
                    />
                  </div>
                </div>
              )}
            </section>
            )}
          </div>

          {/* Right Column (4 cols - Sticky Order Summary) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-xl border border-pink-200 dark:border-pink-800/40 rounded-2xl p-5 md:p-6 shadow-xl">
              <h2 className="text-lg font-extrabold text-gray-900 dark:text-white mb-5">Tóm tắt đơn hàng</h2>

              <div className="p-4 rounded-xl bg-pink-50/60 dark:bg-slate-800/80 border border-pink-100 dark:border-slate-700 mb-5">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">👑</span>
                    <span className="text-base font-extrabold text-gray-900 dark:text-white">{packageName}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-pink-500 text-white text-[10px] font-bold">
                    Phổ biến nhất
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Chu kỳ: {cycleLabel}</p>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-3 pb-4 border-b border-pink-100 dark:border-slate-800 mb-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 dark:text-slate-400">Giá gốc</span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    {originalPrice.toLocaleString('vi-VN')}đ
                  </span>
                </div>
                {deductedFee > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-slate-400">Khấu trừ nâng cấp</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      -{deductedFee.toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 dark:text-slate-400">Giảm giá Voucher</span>
                  <span
                    className={`font-bold ${
                      voucherDiscount > 0 ? 'text-pink-600 dark:text-pink-400' : 'text-gray-500 dark:text-slate-400'
                    }`}
                  >
                    {voucherDiscount > 0 ? `-${voucherDiscount.toLocaleString('vi-VN')}đ` : '0đ'}
                  </span>
                </div>
              </div>

              {/* Voucher Input (controlled by Admin showVoucherBox toggle) */}
              {showVoucherBox && (
                <div className="mb-5">
                  <label className="block text-xs font-bold text-gray-600 dark:text-slate-400 mb-2">
                    Mã giảm giá / Voucher
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value)}
                      placeholder="Nhập mã ưu đãi..."
                      className="flex-1 min-w-0 rounded-xl bg-pink-50/40 dark:bg-slate-800 border border-pink-100 dark:border-slate-700 px-3.5 py-2.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleApplyVoucher}
                      className="px-4 py-2.5 rounded-xl bg-pink-50 dark:bg-slate-800 hover:bg-pink-100 dark:hover:bg-slate-700 border border-pink-200 dark:border-slate-700 text-pink-600 dark:text-pink-400 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Áp dụng
                    </button>
                  </div>
                  {voucherMsg && (
                    <p
                      className={`mt-1.5 text-xs font-semibold ${
                        voucherMsg.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {voucherMsg.text}
                    </p>
                  )}
                </div>
              )}

              {/* Total */}
              <div className="flex items-center justify-between py-3 mb-5 border-t border-pink-100 dark:border-slate-800">
                <span className="text-sm font-bold text-gray-900 dark:text-white">Tổng thanh toán</span>
                <span className="text-2xl font-black text-pink-600 dark:text-pink-400">
                  {finalAmount.toLocaleString('vi-VN')}đ
                </span>
              </div>

              {/* Primary CTA */}
              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmPayment}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-pink-200 dark:shadow-none transition-all active:scale-95 cursor-pointer disabled:opacity-60"
              >
                <span>🔒</span>
                <span>
                  {processing
                    ? 'Đang xử lý giao dịch...'
                    : `Thanh toán ngay (${finalAmount.toLocaleString('vi-VN')}đ)`}
                </span>
              </button>

              <p className="mt-2.5 text-[11px] text-center text-gray-500 dark:text-slate-400">
                Trạng thái sau xác nhận:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {activeTab === 'qr' ? 'Chờ đối soát / Kích hoạt trong 1–3 phút' : 'Kích hoạt tức thì qua cổng thanh toán'}
                </strong>
              </p>

              {/* Trust Badges */}
              <div className="mt-5 pt-4 border-t border-pink-100 dark:border-slate-800 grid grid-cols-1 gap-2.5 text-xs text-gray-500 dark:text-slate-400">
                <div className="flex items-center gap-2.5">
                  <span>🛡️</span>
                  <span>Bảo mật chuẩn PCI-DSS</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span>🔐</span>
                  <span>Mã hóa SSL 256-bit</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span>⚡</span>
                  <span>Kích hoạt tức thì 24/7</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
        )}
      </main>

      <FooterLinksSection />

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-2.5 rounded-full shadow-2xl text-xs font-bold">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default function ThanhToanPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fdf7fb] dark:bg-slate-950 flex items-center justify-center text-sm text-gray-500">
          Đang tải cổng thanh toán...
        </div>
      }
    >
      <ThanhToanContent />
    </Suspense>
  );
}
