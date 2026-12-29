'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  RecruiterPackageConfig,
  RecruiterPackageId,
  CandidatePackageConfig,
  CandidatePackageId,
  PaymentGatewayConfig,
  DEFAULT_PAYMENT_GATEWAY_CONFIG,
  VoucherCodeItem,
} from '@/lib/recruiter/packages';

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<RecruiterPackageConfig[]>([]);
  const [candidatePackages, setCandidatePackages] = useState<CandidatePackageConfig[]>([]);
  const [gatewayCfg, setGatewayCfg] = useState<PaymentGatewayConfig>(DEFAULT_PAYMENT_GATEWAY_CONFIG);
  const [loading, setLoading] = useState(true);

  const [fromPkg, setFromPkg] = useState<RecruiterPackageId>('VIP_TRIAL_7D');
  const [toPkg, setToPkg] = useState<RecruiterPackageId>('VIP_MONTHLY_30D');
  const [isEkycVerified, setIsEkycVerified] = useState(true);

  const [editingPkg, setEditingPkg] = useState<RecruiterPackageConfig | null>(null);
  const [pkgHighlightsText, setPkgHighlightsText] = useState('');
  const [pkgEditReason, setPkgEditReason] = useState('');
  const [savingPkg, setSavingPkg] = useState(false);

  const [editingCandPkg, setEditingCandPkg] = useState<CandidatePackageConfig | null>(null);
  const [candHighlightsText, setCandHighlightsText] = useState('');
  const [candEditReason, setCandEditReason] = useState('');
  const [savingCand, setSavingCand] = useState(false);

  const [gatewayReason, setGatewayReason] = useState('');
  const [savingGateway, setSavingGateway] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Voucher Management state
  const [showVoucherBox, setShowVoucherBox] = useState(true);
  const [vouchers, setVouchers] = useState<VoucherCodeItem[]>([]);
  const [editingVoucherCode, setEditingVoucherCode] = useState<string | null>(null);
  const [newVoucherCode, setNewVoucherCode] = useState('');
  const [newVoucherDiscount, setNewVoucherDiscount] = useState(50000);
  const [newVoucherDesc, setNewVoucherDesc] = useState('');
  const [savingVoucher, setSavingVoucher] = useState(false);

  const [banner, setBanner] = useState<{ status: string; summary: string; auditNote: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/governance');
      const json = await res.json();
      if (json?.success && json.data) {
        setPackages(json.data.packages || []);
        setCandidatePackages(json.data.candidatePackages || []);
        if (json.data.paymentGatewayConfig) {
          setGatewayCfg(json.data.paymentGatewayConfig);
        }
        if (json.data.voucherConfig) {
          setShowVoucherBox(Boolean(json.data.voucherConfig.showVoucherBox ?? true));
          setVouchers(Array.isArray(json.data.voucherConfig.vouchers) ? json.data.voucherConfig.vouchers : []);
        }
      }
    } catch { } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTogglePayment = async (
    targetType: 'recruiter' | 'candidate',
    packageId: RecruiterPackageId | CandidatePackageId,
    nextEnabled: boolean
  ) => {
    setTogglingId(packageId);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggle_package_payment',
          targetType,
          packageId,
          isPaymentEnabled: nextEnabled,
          reason: nextEnabled ? `Mở thanh toán cho gói ${packageId}` : `Tạm đóng thanh toán gói ${packageId}`,
        }),
      });
      const json = await res.json();
      setBanner({
        status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
        summary: json.summary,
        auditNote: json.auditNote || '',
      });
      if (json.packages) setPackages(json.packages);
      if (json.candidatePackages) setCandidatePackages(json.candidatePackages);
    } finally {
      setTogglingId(null);
    }
  };

  const openPackageEditor = (pkg: RecruiterPackageConfig) => {
    setEditingPkg({ ...pkg, isPaymentEnabled: pkg.isPaymentEnabled !== false });
    setPkgHighlightsText((pkg.highlights || []).join('\n'));
    setPkgEditReason('');
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    setSavingPkg(true);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_package',
          packageId: editingPkg.id,
          name: editingPkg.name,
          priceVnd: editingPkg.priceVnd,
          priceLabel: editingPkg.priceLabel,
          badgeLabel: editingPkg.badgeLabel,
          priorityWeight: editingPkg.priorityWeight,
          maxActiveJobs: editingPkg.maxActiveJobs,
          pushTopPerDay: editingPkg.pushTopPerDay,
          talentUnlockLimit: editingPkg.talentUnlockLimit,
          aiJdLimit: editingPkg.aiJdLimit,
          aiCvScoringLimit: editingPkg.aiCvScoringLimit,
          requiresVerifiedBusiness: editingPkg.requiresVerifiedBusiness,
          isPaymentEnabled: editingPkg.isPaymentEnabled !== false,
          highlights: pkgHighlightsText.split('\n').map((l) => l.trim()).filter(Boolean),
          expiryBehavior: editingPkg.expiryBehavior,
          reason: pkgEditReason || `Cập nhật thông tin gói ${editingPkg.id}`,
        }),
      });
      const json = await res.json();
      setBanner({
        status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
        summary: json.summary,
        auditNote: json.auditNote || '',
      });
      if (json.packages) setPackages(json.packages);
      if (json.success) {
        setEditingPkg(null);
        setPkgEditReason('');
      }
    } finally {
      setSavingPkg(false);
    }
  };

  const openCandEditor = (pkg: CandidatePackageConfig) => {
    setEditingCandPkg({ ...pkg });
    setCandHighlightsText((pkg.highlights || []).join('\n'));
    setCandEditReason('');
  };

  const handleSaveCandPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCandPkg) return;
    setSavingCand(true);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_candidate_package',
          packageId: editingCandPkg.id,
          name: editingCandPkg.name,
          badgeLabel: editingCandPkg.badgeLabel,
          monthlyPriceVnd: editingCandPkg.monthlyPriceVnd,
          annualDiscountPct: editingCandPkg.annualDiscountPct,
          isPaymentEnabled: editingCandPkg.isPaymentEnabled,
          highlights: candHighlightsText.split('\n').map((l) => l.trim()).filter(Boolean),
          reason: candEditReason || `Cập nhật gói ứng viên ${editingCandPkg.name}`,
        }),
      });
      const json = await res.json();
      setBanner({
        status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
        summary: json.summary,
        auditNote: json.auditNote || '',
      });
      if (json.candidatePackages) setCandidatePackages(json.candidatePackages);
      if (json.success) {
        setEditingCandPkg(null);
        setCandEditReason('');
      }
    } finally {
      setSavingCand(false);
    }
  };

  const handleSaveGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGateway(true);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_payment_gateway',
          ...gatewayCfg,
          reason: gatewayReason || 'Cập nhật cấu hình cổng thanh toán & đóng/mở kênh nạp',
        }),
      });
      const json = await res.json();
      setBanner({
        status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
        summary: json.summary,
        auditNote: json.auditNote || '',
      });
      if (json.paymentGatewayConfig) setGatewayCfg(json.paymentGatewayConfig);
      if (json.success) setGatewayReason('');
    } finally {
      setSavingGateway(false);
    }
  };

  const handleResetPackages = async () => {
    const res = await fetch('/api/admin/governance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reset_packages',
        reason: 'Khôi phục bảng giá, điều kiện và trạng thái mở bán về mặc định.',
      }),
    });
    const json = await res.json();
    setBanner({
      status: json.status || 'SUCCESS',
      summary: json.summary,
      auditNote: json.auditNote || '',
    });
    if (json.packages) setPackages(json.packages);
    if (json.candidatePackages) setCandidatePackages(json.candidatePackages);
  };

  const handleVerifyUpgrade = async () => {
    const res = await fetch('/api/admin/governance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'verify_upgrade_deduction',
        fromPackage: fromPkg,
        toPackage: toPkg,
        isBusinessVerified: isEkycVerified,
      }),
    });
    const json = await res.json();
    setBanner({
      status: json.status || 'BLOCKED',
      summary: json.summary,
      auditNote: json.auditNote || '',
    });
  };

  const handleVoucherAction = async (payload: Record<string, unknown>) => {
    setSavingVoucher(true);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_voucher_config',
          ...payload,
        }),
      });
      const json = await res.json();
      if (json?.success && json.voucherConfig) {
        setShowVoucherBox(Boolean(json.voucherConfig.showVoucherBox));
        setVouchers(Array.isArray(json.voucherConfig.vouchers) ? json.voucherConfig.vouchers : []);
        setBanner({
          status: json.status || 'SUCCESS',
          summary: json.summary || 'Đã cập nhật mã giảm giá.',
          auditNote: json.auditNote || '',
        });
      }
    } finally {
      setSavingVoucher(false);
    }
  };

  const handleSaveVoucherForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVoucherCode.trim()) return;
    await handleVoucherAction({
      addVoucher: {
        originalCode: editingVoucherCode || undefined,
        code: newVoucherCode.trim().toUpperCase(),
        discountVnd: newVoucherDiscount,
        description: newVoucherDesc.trim(),
      },
      reason: editingVoucherCode
        ? `Chỉnh sửa mã giảm giá ${editingVoucherCode} -> ${newVoucherCode.trim().toUpperCase()} (-${newVoucherDiscount.toLocaleString('vi-VN')}đ)`
        : `Tạo mã giảm giá ${newVoucherCode.trim().toUpperCase()} (-${newVoucherDiscount.toLocaleString('vi-VN')}đ)`,
    });
    setEditingVoucherCode(null);
    setNewVoucherCode('');
    setNewVoucherDiscount(50000);
    setNewVoucherDesc('');
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            Quản lý Gói dịch vụ, Đóng / Mở Gói &amp; Cổng nạp VIP
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
            Đóng/mở khả năng thanh toán từng gói (Nhà tuyển dụng &amp; Ứng viên), cập nhật giá niêm yết và cấu hình tài khoản VNPAY / VietQR
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetPackages}
          className="px-4 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer self-start"
        >
          Khôi phục mặc định
        </button>
      </div>

      {banner && (
        <div role="status" className="p-4 rounded-xl bg-zinc-900 text-zinc-100 border border-zinc-800 text-xs space-y-1">
          <div>
            <strong>Trạng thái:</strong>{' '}
            <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-medium">{banner.status}</span>
          </div>
          <div><strong>Kết quả:</strong> {banner.summary}</div>
          {banner.auditNote && <div className="text-zinc-300">{banner.auditNote}</div>}
        </div>
      )}

      {/* SECTION 1: 4 RECRUITER PACKAGES */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          1. Gói dịch vụ Nhà tuyển dụng (Đóng / mở thanh toán &amp; chỉnh sửa)
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 space-y-3">
                <div className="h-4 w-32 bg-zinc-200 dark:bg-zinc-800 rounded" />
                <div className="h-6 w-48 bg-zinc-200 dark:bg-zinc-800 rounded" />
                <div className="h-4 w-full bg-zinc-100 dark:bg-zinc-800/70 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {packages.map((pkg) => {
              const isOpen = pkg.isPaymentEnabled !== false;
              return (
                <div
                  key={pkg.id}
                  className={`bg-white dark:bg-zinc-900 p-5 rounded-xl border flex flex-col justify-between space-y-4 transition-colors duration-150 ${
                    isOpen
                      ? 'border-zinc-200/80 dark:border-zinc-800'
                      : 'border-rose-200 dark:border-rose-900/60 opacity-90'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-rose-600 dark:text-rose-400">{pkg.id}</span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-md border ${
                            isOpen
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
                              : 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isOpen ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          <span>{isOpen ? 'Đang mở' : 'Đã đóng'}</span>
                        </span>
                        <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400 tabular-nums">
                          {pkg.priorityWeight}x
                        </span>
                      </div>
                    </div>
                    <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{pkg.name}</div>
                    <div className="text-xl font-semibold text-rose-600 dark:text-rose-400 tabular-nums">{pkg.priceLabel}</div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                      {pkg.maxActiveJobs === null ? 'Tin đăng: Không giới hạn' : `Tối đa ${pkg.maxActiveJobs} tin`} · Đẩy top {pkg.pushTopPerDay}/ngày · Mở {pkg.talentUnlockLimit} CV
                    </div>
                    <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                      {pkg.requiresVerifiedBusiness ? 'Bắt buộc xác thực eKYC / MST' : 'Không yêu cầu eKYC'}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={togglingId === pkg.id}
                      onClick={() => handleTogglePayment('recruiter', pkg.id, !isOpen)}
                      className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer disabled:opacity-50 ${
                        isOpen
                          ? 'bg-zinc-50 hover:bg-rose-50 text-zinc-700 hover:text-rose-700 border-zinc-200 hover:border-rose-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
                          : 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600'
                      }`}
                    >
                      {isOpen ? 'Đóng thanh toán' : 'Mở thanh toán'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openPackageEditor(pkg)}
                      className="py-2 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 border border-zinc-200/80 dark:border-zinc-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
                    >
                      Chỉnh sửa gói
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: CANDIDATE VIP PACKAGES */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          2. Gói VIP Ứng viên (Đóng / mở thanh toán &amp; chỉnh sửa)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {candidatePackages.map((cpkg) => {
            const isOpen = cpkg.isPaymentEnabled !== false;
            return (
              <div
                key={cpkg.id}
                className={`bg-white dark:bg-zinc-900 p-5 rounded-xl border flex flex-col justify-between space-y-4 transition-colors duration-150 ${
                  isOpen ? 'border-zinc-200/80 dark:border-zinc-800' : 'border-rose-200 dark:border-rose-900/60 opacity-90'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-medium text-rose-600 dark:text-rose-400">{cpkg.id}</span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-md border ${
                        isOpen
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
                          : 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isOpen ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <span>{isOpen ? 'Đang mở' : 'Đã đóng'}</span>
                    </span>
                  </div>
                  <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    {cpkg.name} <span className="text-xs font-normal text-zinc-600 dark:text-zinc-400">({cpkg.badgeLabel})</span>
                  </div>
                  <div className="text-xl font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    {cpkg.monthlyPriceVnd.toLocaleString('vi-VN')} VNĐ / tháng{' '}
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">(Giảm năm {cpkg.annualDiscountPct}%)</span>
                  </div>
                  <ul className="text-xs text-zinc-600 dark:text-zinc-400 space-y-0.5">
                    {cpkg.highlights.map((h, idx) => (
                      <li key={idx}>• {h}</li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={togglingId === cpkg.id}
                    onClick={() => handleTogglePayment('candidate', cpkg.id, !isOpen)}
                    className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer disabled:opacity-50 ${
                      isOpen
                        ? 'bg-zinc-50 hover:bg-rose-50 text-zinc-700 hover:text-rose-700 border-zinc-200 hover:border-rose-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
                        : 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600'
                    }`}
                  >
                    {isOpen ? 'Đóng thanh toán' : 'Mở thanh toán'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openCandEditor(cpkg)}
                    className="py-2 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 border border-zinc-200/80 dark:border-zinc-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
                  >
                    Chỉnh sửa gói
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 3: PAYMENT GATEWAY CONFIG & CHANNELS */}
      <form
        onSubmit={handleSaveGateway}
        className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-sm space-y-5"
      >
        <div>
          <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
            3. Cấu hình Thông tin Cổng Thanh Toán &amp; Đóng / Mở Kênh Nạp
          </h2>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
            Tùy chỉnh tài khoản ngân hàng nhận tiền VietQR, thông tin Merchant VNPAY và bật/tắt từng phương thức thanh toán trên trang Gói VIP.
          </p>
        </div>

        {/* Toggle Payment Channels */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            { key: 'enableVnpay', label: '🛡️ Cổng VNPAY Sandbox', checked: gatewayCfg.enableVnpay },
            { key: 'enableMomo', label: '🟣 Ví MoMo Sandbox', checked: gatewayCfg.enableMomo },
            { key: 'enableZalopay', label: '🔵 Ví ZaloPay Sandbox', checked: gatewayCfg.enableZalopay },
            { key: 'enableVietqr', label: '📱 Quét mã VietQR', checked: gatewayCfg.enableVietqr },
            { key: 'enableAtm', label: '🏦 Thẻ ATM / Napas', checked: gatewayCfg.enableAtm },
            { key: 'enableCard', label: '💳 Thẻ Quốc tế Visa/Master', checked: gatewayCfg.enableCard },
          ].map((ch) => (
            <label
              key={ch.key}
              className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer ${
                ch.checked
                  ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                  : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 opacity-75'
              }`}
            >
              <span className="font-bold text-gray-900 dark:text-white">{ch.label}</span>
              <input
                type="checkbox"
                checked={ch.checked}
                onChange={(e) =>
                  setGatewayCfg((prev) => ({ ...prev, [ch.key]: e.target.checked }))
                }
                className="w-4 h-4 accent-emerald-600 rounded"
              />
            </label>
          ))}
        </div>

        {/* Bank & VNPAY Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Mã Ngân hàng VietQR (VD: MB, VCB, TCB, ACB)</label>
            <input
              type="text"
              value={gatewayCfg.vietqrBankId}
              onChange={(e) => setGatewayCfg({ ...gatewayCfg, vietqrBankId: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Tên Ngân hàng hiển thị</label>
            <input
              type="text"
              value={gatewayCfg.vietqrBankName}
              onChange={(e) => setGatewayCfg({ ...gatewayCfg, vietqrBankName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Số tài khoản thụ hưởng</label>
            <input
              type="text"
              value={gatewayCfg.vietqrAccountNo}
              onChange={(e) => setGatewayCfg({ ...gatewayCfg, vietqrAccountNo: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Tên Chủ tài khoản</label>
            <input
              type="text"
              value={gatewayCfg.vietqrAccountName}
              onChange={(e) => setGatewayCfg({ ...gatewayCfg, vietqrAccountName: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 uppercase"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Tiền tố nội dung CK (VD: TDV)</label>
            <input
              type="text"
              value={gatewayCfg.transferPrefix}
              onChange={(e) => setGatewayCfg({ ...gatewayCfg, transferPrefix: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Mã Website VNPAY (vnp_TmnCode)</label>
            <input
              type="text"
              value={gatewayCfg.vnpayTmnCode}
              onChange={(e) => setGatewayCfg({ ...gatewayCfg, vnpayTmnCode: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Thông báo trên cổng nạp (tuỳ chọn)</label>
            <input
              type="text"
              value={gatewayCfg.maintenanceNotice}
              onChange={(e) => setGatewayCfg({ ...gatewayCfg, maintenanceNotice: e.target.value })}
              placeholder="VD: Ưu đãi hoàn 10% khi thanh toán qua VNPAY..."
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Lý do cập nhật (Audit Log)</label>
            <input
              type="text"
              value={gatewayReason}
              onChange={(e) => setGatewayReason(e.target.value)}
              placeholder="VD: Đổi STK nhận tiền / Bảo trì kênh thẻ quốc tế..."
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={gatewayCfg.allowVatInvoice}
              onChange={(e) => setGatewayCfg({ ...gatewayCfg, allowVatInvoice: e.target.checked })}
              className="w-4 h-4 accent-pink-600 rounded"
            />
            <span>Cho phép người dùng yêu cầu xuất hóa đơn VAT điện tử khi nạp VIP</span>
          </label>

          <button
            type="submit"
            disabled={savingGateway}
            className="px-6 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {savingGateway ? 'Đang lưu...' : '💾 Lưu Cấu hình Cổng Thanh Toán'}
          </button>
        </div>
      </form>

      {/* SECTION 4: Deduction Check */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 space-y-3">
        <h2 className="text-sm font-extrabold uppercase text-gray-700 dark:text-slate-200">
          4. Kiểm tra đối soát khấu trừ nâng cấp gói tháng (100% phí Trial)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            value={fromPkg}
            onChange={(e) => setFromPkg(e.target.value as RecruiterPackageId)}
            className="px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-semibold"
          >
            {packages.map((p) => (
              <option key={p.id} value={p.id}>Từ: {p.id} ({p.priceLabel})</option>
            ))}
          </select>
          <select
            value={toPkg}
            onChange={(e) => setToPkg(e.target.value as RecruiterPackageId)}
            className="px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-semibold"
          >
            {packages.map((p) => (
              <option key={p.id} value={p.id}>Lên: {p.id} ({p.priceLabel})</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={isEkycVerified}
            onChange={(e) => setIsEkycVerified(e.target.checked)}
            className="w-4 h-4 accent-pink-600 rounded"
          />
          <span>Doanh nghiệp đã xác thực eKYC / MST</span>
        </label>
        <button
          type="button"
          onClick={handleVerifyUpgrade}
          className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-bold cursor-pointer"
        >
          Xác nhận đối soát nâng cấp
        </button>
      </div>

      {/* Quản lý & Chỉnh sửa Mã Giảm Giá / Voucher */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100 dark:border-slate-800 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <span>🎟️</span>
              <span>Quản Lý &amp; Chỉnh Sửa Mã Giảm Giá / Voucher</span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
              Tạo mới, chỉnh sửa, xóa mã giảm giá và bật/tắt hiển thị ô nhập mã giảm giá ở Cổng Thanh Toán.
            </p>
          </div>

          <button
            type="button"
            disabled={savingVoucher}
            onClick={() =>
              handleVoucherAction({
                showVoucherBox: !showVoucherBox,
                reason: !showVoucherBox
                  ? 'Bật hiển thị ô mã giảm giá ở Cổng thanh toán'
                  : 'Ẩn ô mã giảm giá ở Cổng thanh toán',
              })
            }
            className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              showVoucherBox
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                : 'bg-gray-100 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300'
            }`}
          >
            <span
              className={`w-8 h-4.5 rounded-full relative inline-flex items-center transition-colors p-0.5 ${
                showVoucherBox ? 'bg-emerald-500 justify-end' : 'bg-gray-400 justify-start'
              }`}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-white shadow" />
            </span>
            <span>{showVoucherBox ? 'Đang HIỆN mã giảm giá' : 'Đang ẨN mã giảm giá'}</span>
          </button>
        </div>

        <form onSubmit={handleSaveVoucherForm} className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
          <div className="sm:col-span-3">
            <label className="block font-bold mb-1">
              {editingVoucherCode ? `Đang sửa mã: ${editingVoucherCode}` : 'Mã giảm giá'}
            </label>
            <input
              type="text"
              value={newVoucherCode}
              onChange={(e) => setNewVoucherCode(e.target.value.toUpperCase())}
              placeholder="VD: SALE2025"
              required
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono uppercase"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block font-bold mb-1">Số tiền giảm (VNĐ)</label>
            <input
              type="number"
              min={1000}
              step={1000}
              value={newVoucherDiscount}
              onChange={(e) => setNewVoucherDiscount(Math.max(1000, Number(e.target.value) || 1000))}
              required
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block font-bold mb-1">Mô tả ngắn</label>
            <input
              type="text"
              value={newVoucherDesc}
              onChange={(e) => setNewVoucherDesc(e.target.value)}
              placeholder="Ưu đãi dành cho..."
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            />
          </div>
          <div className="sm:col-span-2 flex items-end gap-1.5">
            <button
              type="submit"
              disabled={savingVoucher}
              className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-bold shadow-xs hover:opacity-95 cursor-pointer disabled:opacity-60"
            >
              {editingVoucherCode ? '💾 Lưu sửa' : '+ Tạo mã'}
            </button>
            {editingVoucherCode && (
              <button
                type="button"
                onClick={() => {
                  setEditingVoucherCode(null);
                  setNewVoucherCode('');
                  setNewVoucherDiscount(50000);
                  setNewVoucherDesc('');
                }}
                className="py-2 px-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
                title="Hủy sửa"
              >
                ✕
              </button>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {vouchers.map((v) => (
            <div
              key={v.code}
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                v.isActive
                  ? 'bg-pink-50/40 dark:bg-slate-800/80 border-pink-200 dark:border-slate-700'
                  : 'bg-gray-50 dark:bg-slate-900 border-gray-200 dark:border-slate-800 opacity-70'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-pink-600 dark:text-pink-400">{v.code}</span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    -{v.discountVnd.toLocaleString('vi-VN')}đ
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate mt-0.5">
                  {v.description || 'Mã giảm giá VIP'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={savingVoucher}
                  onClick={() => {
                    setEditingVoucherCode(v.code);
                    setNewVoucherCode(v.code);
                    setNewVoucherDiscount(v.discountVnd);
                    setNewVoucherDesc(v.description || '');
                  }}
                  className="px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold cursor-pointer hover:bg-indigo-100"
                  title="Chỉnh sửa mã"
                >
                  ✏️ Sửa
                </button>
                <button
                  type="button"
                  disabled={savingVoucher}
                  onClick={() =>
                    handleVoucherAction({
                      toggleCode: v.code,
                      reason: `${v.isActive ? 'Tắt' : 'Bật'} mã giảm giá ${v.code}`,
                    })
                  }
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                    v.isActive
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-gray-200 text-gray-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {v.isActive ? 'Đang bật' : 'Đã tắt'}
                </button>
                <button
                  type="button"
                  disabled={savingVoucher}
                  onClick={() =>
                    handleVoucherAction({
                      deleteCode: v.code,
                      reason: `Xóa mã giảm giá ${v.code}`,
                    })
                  }
                  className="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-[10px] font-bold cursor-pointer hover:bg-rose-600 hover:text-white"
                  title="Xóa mã"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Modal Edit Recruiter Package */}
      {editingPkg && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePackage}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-3xl p-6 border border-pink-100 dark:border-slate-700 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-pink-600">{editingPkg.id}</span>
                <h3 className="text-lg font-black text-gray-900 dark:text-white">
                  Chỉnh sửa Thông tin, Giá &amp; Trạng thái Gói NTD
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Tên gói hiển thị</label>
                <input
                  type="text"
                  value={editingPkg.name}
                  onChange={(e) => setEditingPkg({ ...editingPkg, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Nhãn Badge</label>
                <input
                  type="text"
                  value={editingPkg.badgeLabel}
                  onChange={(e) => setEditingPkg({ ...editingPkg, badgeLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Giá niêm yết (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  step="10000"
                  value={editingPkg.priceVnd}
                  onChange={(e) => {
                    const price = Number(e.target.value);
                    setEditingPkg({
                      ...editingPkg,
                      priceVnd: price,
                      priceLabel: `${price.toLocaleString('vi-VN')} VNĐ / ${editingPkg.durationDays === 7 ? '7 ngày' : 'tháng'}`,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Nhãn giá niêm yết</label>
                <input
                  type="text"
                  value={editingPkg.priceLabel}
                  onChange={(e) => setEditingPkg({ ...editingPkg, priceLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Hệ số ưu tiên</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={editingPkg.priorityWeight}
                  onChange={(e) => setEditingPkg({ ...editingPkg, priorityWeight: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Số tin tối đa (trống = không giới hạn)</label>
                <input
                  type="number"
                  min="0"
                  value={editingPkg.maxActiveJobs ?? ''}
                  onChange={(e) =>
                    setEditingPkg({
                      ...editingPkg,
                      maxActiveJobs: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  placeholder="Không giới hạn"
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Đẩy top / ngày</label>
                <input
                  type="number"
                  min="0"
                  value={editingPkg.pushTopPerDay}
                  onChange={(e) => setEditingPkg({ ...editingPkg, pushTopPerDay: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Giới hạn mở hồ sơ</label>
                <input
                  type="number"
                  min="0"
                  value={editingPkg.talentUnlockLimit}
                  onChange={(e) => setEditingPkg({ ...editingPkg, talentUnlockLimit: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 text-xs font-bold">
              <label className="flex items-center gap-2 cursor-pointer text-emerald-700 dark:text-emerald-400">
                <input
                  type="checkbox"
                  checked={editingPkg.isPaymentEnabled !== false}
                  onChange={(e) => setEditingPkg({ ...editingPkg, isPaymentEnabled: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span>Cho phép mở thanh toán gói này trên trang Gói VIP</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPkg.requiresVerifiedBusiness}
                  onChange={(e) => setEditingPkg({ ...editingPkg, requiresVerifiedBusiness: e.target.checked })}
                  className="w-4 h-4 accent-pink-600 rounded"
                />
                <span>Bắt buộc xác thực eKYC / MST</span>
              </label>
            </div>

            <div className="text-xs">
              <label className="block font-bold mb-1">Quyền lợi niêm yết (mỗi dòng 1 mục)</label>
              <textarea
                rows={3}
                value={pkgHighlightsText}
                onChange={(e) => setPkgHighlightsText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
              />
            </div>

            <div className="text-xs">
              <label className="block font-bold mb-1">Lý do điều chỉnh (Audit Log)</label>
              <input
                type="text"
                value={pkgEditReason}
                onChange={(e) => setPkgEditReason(e.target.value)}
                placeholder="VD: Điều chỉnh giá khuyến mãi / Tạm khóa gói..."
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingPkg}
                className="px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingPkg ? 'Đang lưu...' : 'Lưu & Đồng bộ ngay'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Edit Candidate Package */}
      {editingCandPkg && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCandPackage}
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl p-6 border border-indigo-100 dark:border-slate-700 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-indigo-600">{editingCandPkg.id}</span>
                <h3 className="text-lg font-black text-gray-900 dark:text-white">
                  Chỉnh sửa Gói VIP Ứng Viên
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingCandPkg(null)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Tên gói</label>
                <input
                  type="text"
                  value={editingCandPkg.name}
                  onChange={(e) => setEditingCandPkg({ ...editingCandPkg, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Nhãn Badge</label>
                <input
                  type="text"
                  value={editingCandPkg.badgeLabel}
                  onChange={(e) => setEditingCandPkg({ ...editingCandPkg, badgeLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Giá theo tháng (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={editingCandPkg.monthlyPriceVnd}
                  onChange={(e) => setEditingCandPkg({ ...editingCandPkg, monthlyPriceVnd: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">% Giảm giá khi mua theo Năm</label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={editingCandPkg.annualDiscountPct}
                  onChange={(e) => setEditingCandPkg({ ...editingCandPkg, annualDiscountPct: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 font-bold cursor-pointer text-emerald-700 dark:text-emerald-400">
              <input
                type="checkbox"
                checked={editingCandPkg.isPaymentEnabled}
                onChange={(e) => setEditingCandPkg({ ...editingCandPkg, isPaymentEnabled: e.target.checked })}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
              <span>Cho phép mở thanh toán gói này</span>
            </label>

            <div>
              <label className="block font-bold mb-1">Quyền lợi gói (mỗi dòng 1 mục)</label>
              <textarea
                rows={3}
                value={candHighlightsText}
                onChange={(e) => setCandHighlightsText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label className="block font-bold mb-1">Lý do điều chỉnh</label>
              <input
                type="text"
                value={candEditReason}
                onChange={(e) => setCandEditReason(e.target.value)}
                placeholder="VD: Điều chỉnh ưu đãi gói ứng viên..."
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCandPkg(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 font-bold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingCand}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {savingCand ? 'Đang lưu...' : 'Lưu gói Ứng viên'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
