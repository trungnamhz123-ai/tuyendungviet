'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ThemeToggle, BrandLogo, NotificationBell } from '@/components/common';
import { PublicNavLinks } from '@/components/layout/PublicNavLinks';
import { FooterLinksSection } from '@/features/jobs/components/FooterLinksSection';
import { authStorage } from '@/core/storage/auth.storage';
import { User } from '@/types/common';
import {
  RECRUITER_PACKAGE_LIST,
  RecruiterPackageConfig,
  CANDIDATE_PACKAGE_LIST,
  CandidatePackageConfig,
  DEFAULT_PAYMENT_GATEWAY_CONFIG,
  PaymentGatewayConfig,
} from '@/lib/recruiter/packages';

interface CheckoutSelection {
  id: string;
  name: string;
  originalPrice: number;
  deductedFee: number;
  finalPrice: number;
  cycleLabel: string;
  requiresEkyc?: boolean;
}

const FAQS = [
  {
    q: 'Nâng cấp từ gói Dùng thử 7 ngày lên gói Tháng có được khấu trừ phí không?',
    a: 'Có. Hệ thống tự động khấu trừ 100% phí gói Dùng thử 7 ngày cùng hạng (300.000 VNĐ với Cơ bản hoặc 900.000 VNĐ với VIP) khi doanh nghiệp nâng cấp lên gói tháng 30 ngày tương ứng.',
  },
  {
    q: 'Tại sao gói VIP yêu cầu xác thực doanh nghiệp (eKYC / MST)?',
    a: 'Để bảo vệ ứng viên và đảm bảo uy tín huy hiệu VIP trên Trang chủ, doanh nghiệp cần hoàn tất xác thực Mã số thuế / Giấy phép kinh doanh trước khi kích hoạt VIP_TRIAL_7D hoặc VIP_MONTHLY_30D.',
  },
  {
    q: 'Sau khi hết hạn gói dùng thử hoặc gói tháng, dữ liệu hồ sơ có bị mất không?',
    a: 'Không. Toàn bộ hồ sơ CV ứng viên đã nhận vẫn được giữ nguyên; tin đăng sẽ tự động chuyển về trạng thái ẩn hoặc giới hạn tiêu chuẩn cho tới khi bạn gia hạn.',
  },
  {
    q: 'Hệ thống có xuất hóa đơn VAT điện tử cho doanh nghiệp không?',
    a: 'Có. Tuyển Dụng Việt hỗ trợ xuất hóa đơn điện tử hợp lệ theo thông tin Mã số thuế của doanh nghiệp sau khi đối soát thanh toán thành công.',
  },
];

export function VipPackagesView({
  lockedSegment,
}: {
  lockedSegment?: 'recruiter' | 'candidate';
} = {}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [segment, setSegment] = useState<'recruiter' | 'candidate'>(lockedSegment || 'candidate');

  useEffect(() => {
    if (lockedSegment) {
      setSegment(lockedSegment);
    }
  }, [lockedSegment]);

  useEffect(() => {
    const syncUser = () => {
      const cookies = typeof document !== 'undefined' ? document.cookie : '';
      const hasRecCookie = /(?:^|;\s*)(?:recruiter_user_role|user_role)=Recruiter(?:;|$)/.test(cookies);
      const rawRec = hasRecCookie ? authStorage.getUser('recruiter') : null;
      const cand = authStorage.getUser('candidate');
      const current =
        lockedSegment === 'recruiter'
          ? rawRec || cand || null
          : cand || rawRec || null;
      setUser(current);
      if (!lockedSegment && cand) {
        setSegment('candidate');
      } else if (!lockedSegment && rawRec) {
        setSegment('recruiter');
      }
    };
    syncUser();
    window.addEventListener('auth_changed', syncUser);
    window.addEventListener('auth_logout', syncUser);
    return () => {
      window.removeEventListener('auth_changed', syncUser);
      window.removeEventListener('auth_logout', syncUser);
    };
  }, [lockedSegment]);

  const handleLogout = async () => {
    const wasRecruiter = user?.role === 'Recruiter';
    const portal = wasRecruiter ? 'recruiter' : 'candidate';
    try {
      await fetch(`/api/auth/logout?portal=${portal}`, { method: 'POST' });
    } catch {}
    authStorage.clearAuth(portal);
    document.cookie = `${portal}_auth_token=; path=/; max-age=0`;
    document.cookie = `${portal}_user_role=; path=/; max-age=0`;
    document.cookie = 'auth_token=; path=/; max-age=0';
    document.cookie = 'user_role=; path=/; max-age=0';
    localStorage.removeItem('active_role');
    setUser(null);
    setUserMenuOpen(false);
    router.push(wasRecruiter ? '/tuyen-dung' : '/tim-viec');
  };
  const [hasTrialUpgradeDiscount, setHasTrialUpgradeDiscount] = useState(false);
  const [hasActiveVip, setHasActiveVip] = useState(false);
  const [purchasedPackages, setPurchasedPackages] = useState<string[]>([]);
  const [activeVipInfo, setActiveVipInfo] = useState<{
    packageName: string;
    remainingDays: number;
    expiresAt?: string;
  } | null>(null);
  const [pendingUpgrade, setPendingUpgrade] = useState<{
    targetName: string;
    checkoutUrl: string;
  } | null>(null);
  const [activePackages, setActivePackages] = useState<
    Array<{
      transactionCode: string;
      packageId: string;
      packageName: string;
      cycleLabel: string;
      finalPrice: number;
      expiresAt: string;
      remainingDays: number;
    }>
  >([]);
  const [cancellingCode, setCancellingCode] = useState<string | null>(null);
  const [enableTrialDeduction, setEnableTrialDeduction] = useState(true);
  const [livePackages, setLivePackages] = useState<RecruiterPackageConfig[]>(RECRUITER_PACKAGE_LIST);
  const [liveCandidatePackages, setLiveCandidatePackages] = useState<CandidatePackageConfig[]>(CANDIDATE_PACKAGE_LIST);
  const [gatewayCfg, setGatewayCfg] = useState<PaymentGatewayConfig>(DEFAULT_PAYMENT_GATEWAY_CONFIG);
  const [isAnnualCandidate, setIsAnnualCandidate] = useState(false);

  useEffect(() => {
    fetch('/api/admin/governance')
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data) {
          if (Array.isArray(json.data.packages) && json.data.packages.length > 0) {
            setLivePackages(json.data.packages);
          }
          if (Array.isArray(json.data.candidatePackages) && json.data.candidatePackages.length > 0) {
            setLiveCandidatePackages(json.data.candidatePackages);
          }
          if (json.data.paymentGatewayConfig) {
            setGatewayCfg(json.data.paymentGatewayConfig);
          }
          if (json.data.aiRankingConfig?.enableTrialDeduction !== undefined) {
            setEnableTrialDeduction(Boolean(json.data.aiRankingConfig.enableTrialDeduction));
          }
        }
      })
      .catch(() => { });
  }, []);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [checkout, setCheckout] = useState<CheckoutSelection | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'vnpay' | 'momo' | 'zalopay' | 'vietqr' | 'atm' | 'card'>('vnpay');
  const [vnpBankCode, setVnpBankCode] = useState<'NCB' | 'VNPAYQR' | 'INTCARD'>('NCB');
  const [processing, setProcessing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Payment gateway states
  const [transferCode, setTransferCode] = useState('TDV886868');
  const [countdownSec, setCountdownSec] = useState(900);
  const [qrImgFailed, setQrImgFailed] = useState(false);
  const [selectedBank, setSelectedBank] = useState('Vietcombank');
  const [atmCardNumber, setAtmCardNumber] = useState('');
  const [atmCardHolder, setAtmCardHolder] = useState('');
  const [atmIssueDate, setAtmIssueDate] = useState('');
  const [intlCardNumber, setIntlCardNumber] = useState('');
  const [intlCardHolder, setIntlCardHolder] = useState('');
  const [intlExpiry, setIntlExpiry] = useState('');
  const [intlCvv, setIntlCvv] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [needVatInvoice, setNeedVatInvoice] = useState(false);
  const [vatCompanyName, setVatCompanyName] = useState('');
  const [vatTaxCode, setVatTaxCode] = useState('');
  const [vatEmail, setVatEmail] = useState('');
  const [receipt, setReceipt] = useState<{
    transactionCode: string;
    packageName: string;
    cycleLabel: string;
    finalPrice: number;
    paymentMethod: 'vnpay' | 'momo' | 'zalopay' | 'vietqr' | 'atm' | 'card';
    createdAt: string;
  } | null>(null);

  // Handle VNPAY / MoMo / ZaloPay Sandbox callback redirect
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const vnpStatus = params.get('vnp_status');
    const payStatus = params.get('pay_status');
    const status = vnpStatus || payStatus;
    if (!status) return;

    const provider = (params.get('pay_provider') || (vnpStatus ? 'vnpay' : 'vnpay')) as 'vnpay' | 'momo' | 'zalopay';
    const providerLabel = provider === 'momo' ? 'MoMo' : provider === 'zalopay' ? 'ZaloPay' : 'VNPAY';
    const tx = params.get('tx') || '';
    const pkg = params.get('pkg') || 'Gói VIP';
    const cycle = params.get('cycle') || '30 ngày';
    const amount = Number(params.get('amount') || '0');
    const code = params.get('code') || '99';

    if (status === 'success') {
      setCheckout({
        id: pkg,
        name: pkg,
        originalPrice: amount,
        deductedFee: 0,
        finalPrice: amount,
        cycleLabel: cycle,
      });
      setReceipt({
        transactionCode: tx,
        packageName: pkg,
        cycleLabel: cycle,
        finalPrice: amount,
        paymentMethod: provider,
        createdAt: new Date().toISOString(),
      });
      showToast(`Thanh toán ${providerLabel} thành công! Gói ${pkg} đã kích hoạt tự động — Mã GD: ${tx}`);
    } else {
      showToast(
        `Giao dịch ${providerLabel} không thành công (Mã phản hồi: ${code} — Mã GD: ${tx}). Hệ thống đã tự động báo QTV kiểm tra rủi ro.`
      );
    }

    window.history.replaceState({}, '', '/goi-vip');
  }, []);

  useEffect(() => {
    if (!user?.email) {
      setHasActiveVip(false);
      setPurchasedPackages([]);
      setActiveVipInfo(null);
      setActivePackages([]);
      return;
    }
    fetch(`/api/vip-transactions?email=${encodeURIComponent(user.email)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data) {
          setHasActiveVip(Boolean(json.data.hasActiveVip));
          if (json.data.activeVip) {
            setActiveVipInfo({
              packageName: json.data.activeVip.packageName,
              remainingDays: json.data.activeVip.remainingDays,
              expiresAt: json.data.activeVip.expiresAt,
            });
          } else {
            setActiveVipInfo(null);
          }
          const activeList = Array.isArray(json.data.activePackages) ? json.data.activePackages : [];
          setActivePackages(activeList);
          const owned: string[] = [];
          for (const pkg of activeList) {
            if (pkg.packageId) owned.push(String(pkg.packageId));
            if (pkg.packageName) owned.push(String(pkg.packageName));
          }
          setPurchasedPackages(owned);
        }
      })
      .catch(() => {});
  }, [user?.email, receipt]);

  const isPackageOwned = (pkgId: string, pkgName: string) =>
    purchasedPackages.some(
      (item) => item === pkgId || item === pkgName || item.startsWith(`${pkgId} `) || item.startsWith(`${pkgId} —`)
    );

  const handleCancelPackage = async (transactionCode: string, packageName: string) => {
    if (!user?.email) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Bạn có chắc chắn muốn hủy gói "${packageName}" (${transactionCode}) không?`)
    ) {
      return;
    }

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
        setToastMsg(json?.message || 'Không thể hủy gói VIP.');
        return;
      }

      const nextActive = Array.isArray(json.data?.activePackages) ? json.data.activePackages : [];
      setActivePackages(nextActive);
      setHasActiveVip(Boolean(json.data?.hasActiveVip));
      setActiveVipInfo(
        json.data?.activeVip
          ? {
              packageName: json.data.activeVip.packageName,
              remainingDays: json.data.activeVip.remainingDays,
            }
          : null
      );
      const owned: string[] = [];
      for (const pkg of nextActive) {
        if (pkg.packageId) owned.push(String(pkg.packageId));
        if (pkg.packageName) owned.push(String(pkg.packageName));
      }
      setPurchasedPackages(owned);
      setToastMsg(`Đã hủy gói "${packageName}" thành công.`);
    } catch {
      setToastMsg('Có lỗi xảy ra khi hủy gói VIP.');
    } finally {
      setCancellingCode(null);
    }
  };

  useEffect(() => {
    if (!checkout || receipt) return;
    const timer = setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [checkout, receipt]);

  const formatCountdown = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const copyToClipboard = (value: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    showToast(`Đã sao chép ${label}: ${value}`);
  };

  const prepareNewTopupSession = () => {
    setReceipt(null);
    setQrImgFailed(false);
    setCountdownSec(900);
    const prefix = (gatewayCfg.transferPrefix || 'TDV').toUpperCase();
    setTransferCode(`${prefix}${Math.floor(100000 + Math.random() * 900000)}`);
    if (gatewayCfg.enableVnpay) setPaymentMethod('vnpay');
    else if (gatewayCfg.enableMomo) setPaymentMethod('momo');
    else if (gatewayCfg.enableZalopay) setPaymentMethod('zalopay');
    else if (gatewayCfg.enableVietqr) setPaymentMethod('vietqr');
    else if (gatewayCfg.enableAtm) setPaymentMethod('atm');
    else if (gatewayCfg.enableCard) setPaymentMethod('card');
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3500);
  };

  const getRecruiterFinalPrice = (pkg: RecruiterPackageConfig) => {
    if (!enableTrialDeduction || !hasTrialUpgradeDiscount || pkg.durationDays !== 30) {
      return { original: pkg.priceVnd, deducted: 0, final: pkg.priceVnd };
    }
    const trialPkgId = pkg.tier === 'VIP' ? 'VIP_TRIAL_7D' : 'STD_TRIAL_7D';
    const trialFee = livePackages.find((p) => p.id === trialPkgId)?.priceVnd ?? (pkg.tier === 'VIP' ? 900_000 : 300_000);
    return {
      original: pkg.priceVnd,
      deducted: trialFee,
      final: Math.max(0, pkg.priceVnd - trialFee),
    };
  };

  const handleOpenRecruiterCheckout = (pkg: RecruiterPackageConfig) => {
    if (!user?.email) {
      showToast('Vui lòng đăng nhập tài khoản Nhà Tuyển Dụng trước khi mua gói VIP.');
      router.push(`/login?from=${encodeURIComponent('/goi-vip/doanh-nghiep')}`);
      return;
    }
    if (pkg.isPaymentEnabled === false) {
      showToast(`Gói ${pkg.name} hiện đang tạm đóng thanh toán bởi Quản trị viên.`);
      return;
    }
    const pricing = getRecruiterFinalPrice(pkg);
    const params = new URLSearchParams({
      packageId: pkg.id,
      packageName: `${pkg.id} — ${pkg.name}`,
      price: String(pricing.final),
      originalPrice: String(pricing.original),
      deductedFee: String(pricing.deducted),
      cycle: `${pkg.durationDays} ngày`,
    });
    const checkoutUrl = `/thanh-toan?${params.toString()}`;
    if (activeVipInfo) {
      setPendingUpgrade({
        targetName: pkg.name,
        checkoutUrl,
      });
      return;
    }
    router.push(checkoutUrl);
  };

  const handleOpenCandidateCheckout = (cpkg: CandidatePackageConfig) => {
    if (!user?.email) {
      showToast('Vui lòng đăng nhập tài khoản Ứng Viên trước khi mua gói VIP.');
      router.push(`/login?from=${encodeURIComponent('/goi-vip/ung-vien')}`);
      return;
    }
    if (!cpkg.isPaymentEnabled) {
      showToast(`Gói ${cpkg.name} hiện đang tạm đóng thanh toán bởi Quản trị viên.`);
      return;
    }
    const discountRatio = (100 - cpkg.annualDiscountPct) / 100;
    const finalPrice = isAnnualCandidate
      ? Math.round(cpkg.monthlyPriceVnd * 12 * discountRatio)
      : cpkg.monthlyPriceVnd;
    const params = new URLSearchParams({
      packageId: cpkg.id,
      packageName: cpkg.name,
      price: String(finalPrice),
      originalPrice: String(finalPrice),
      deductedFee: '0',
      cycle: isAnnualCandidate ? `1 Năm (Tiết kiệm ${cpkg.annualDiscountPct}%)` : '1 Tháng',
    });
    const checkoutUrl = `/thanh-toan?${params.toString()}`;
    if (activeVipInfo) {
      setPendingUpgrade({
        targetName: cpkg.name,
        checkoutUrl,
      });
      return;
    }
    router.push(checkoutUrl);
  };

  const handleConfirmPayment = async () => {
    if (!checkout) return;
    const errors: Record<string, string> = {};
    if (paymentMethod === 'atm') {
      if (atmCardNumber.replace(/\s+/g, '').length < 12) {
        errors.atmCardNumber = 'Vui lòng nhập số thẻ ATM (tối thiểu 12 số).';
      }
      if (!atmCardHolder.trim()) {
        errors.atmCardHolder = 'Vui lòng nhập tên chủ thẻ.';
      }
      if (!atmIssueDate.trim()) {
        errors.atmIssueDate = 'Vui lòng nhập ngày phát hành.';
      }
    }
    if (paymentMethod === 'card') {
      if (intlCardNumber.replace(/\s+/g, '').length < 12) {
        errors.intlCardNumber = 'Vui lòng nhập số thẻ quốc tế (tối thiểu 12 số).';
      }
      if (!intlCardHolder.trim()) {
        errors.intlCardHolder = 'Vui lòng nhập tên in trên thẻ.';
      }
      if (!intlExpiry.trim()) {
        errors.intlExpiry = 'Vui lòng nhập ngày hết hạn.';
      }
      if (intlCvv.trim().length < 3) {
        errors.intlCvv = 'Vui lòng nhập mã CVV / CVC.';
      }
    }
    if (needVatInvoice) {
      if (!vatCompanyName.trim()) {
        errors.vatCompanyName = 'Vui lòng nhập tên công ty / đơn vị.';
      }
      if (!vatTaxCode.trim()) {
        errors.vatTaxCode = 'Vui lòng nhập mã số thuế.';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      showToast('Vui lòng điền đầy đủ các thông tin bắt buộc được đánh dấu đỏ.');
      return;
    }
    setFieldErrors({});

    if (!user?.email) {
      showToast('Vui lòng đăng nhập tài khoản trước khi thực hiện nạp gói VIP.');
      return;
    }

    const vatDetail = needVatInvoice ? `VAT: ${vatCompanyName} - MST ${vatTaxCode}` : '';

    // Luồng Cổng Thanh Toán VNPAY / MoMo / ZaloPay Sandbox Demo
    if (paymentMethod === 'vnpay' || paymentMethod === 'momo' || paymentMethod === 'zalopay') {
      setProcessing(true);
      try {
        const endpoint =
          paymentMethod === 'vnpay'
            ? '/api/vnpay/create-payment'
            : paymentMethod === 'momo'
            ? '/api/payments/momo/create'
            : '/api/payments/zalopay/create';
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userEmail: user.email,
            userName: user.name || user.email.split('@')[0],
            role: user.role === 'Candidate' ? 'Candidate' : 'Recruiter',
            packageId: checkout.id,
            packageName: checkout.name,
            cycleLabel: checkout.cycleLabel,
            originalPrice: checkout.originalPrice,
            deductedFee: checkout.deductedFee,
            finalPrice: checkout.finalPrice,
            bankCode: vnpBankCode,
            note: vatDetail,
          }),
        });
        const json = await res.json();
        if (json?.success && json.paymentUrl) {
          window.location.href = json.paymentUrl;
          return;
        }
        showToast(json?.message || `Không thể khởi tạo cổng ${paymentMethod.toUpperCase()}.`);
      } catch {
        showToast(`Lỗi kết nối tới cổng thanh toán ${paymentMethod.toUpperCase()}.`);
      } finally {
        setProcessing(false);
      }
      return;
    }

    const methodDetail =
      paymentMethod === 'vietqr'
        ? `VietQR (${transferCode})`
        : paymentMethod === 'atm'
        ? `ATM ${selectedBank} (*${atmCardNumber.replace(/\s+/g, '').slice(-4)})`
        : `Card (*${intlCardNumber.replace(/\s+/g, '').slice(-4)})`;
    const fullNote = vatDetail ? `${methodDetail} | ${vatDetail}` : methodDetail;

    setProcessing(true);
    try {
      const res = await fetch('/api/vip-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: user.email,
          userName: user.name || user.email.split('@')[0],
          role: user.role === 'Candidate' ? 'Candidate' : 'Recruiter',
          packageId: checkout.id,
          packageName: checkout.name,
          cycleLabel: checkout.cycleLabel,
          originalPrice: checkout.originalPrice,
          deductedFee: checkout.deductedFee,
          finalPrice: checkout.finalPrice,
          paymentMethod,
          note: fullNote,
        }),
      });
      const json = await res.json();
      if (json?.success && json.data?.transactionCode) {
        if (json.data.status === 'FAILED' || json.data.status === 'REJECTED') {
          setCheckout(null);
          showToast(
            `Giao dịch ${json.data.transactionCode} thất bại (${json.data.failureReason || 'Lỗi thanh toán'}). Hệ thống đã gửi cảnh báo tới QTV để hỗ trợ.`
          );
        } else {
          setReceipt({
            transactionCode: json.data.transactionCode,
            packageName: checkout.name,
            cycleLabel: checkout.cycleLabel,
            finalPrice: checkout.finalPrice,
            paymentMethod,
            createdAt: json.data.createdAt || new Date().toISOString(),
          });
          showToast(
            `Thanh toán thành công! Gói ${checkout.name} đã kích hoạt tự động — Mã GD: ${json.data.transactionCode}.`
          );
        }
      } else {
        showToast(json?.message || 'Không thể ghi nhận giao dịch nạp VIP.');
      }
    } catch {
      showToast('Lỗi kết nối khi gửi yêu cầu thanh toán.');
    } finally {
      setProcessing(false);
    }
  };

  const isRecruiterAccount = user?.role === 'Recruiter';
  const isCandidateAccount = user?.role === 'Candidate';
  const isRoleMismatch =
    (isCandidateAccount && segment === 'recruiter') ||
    (isRecruiterAccount && segment === 'candidate');

  return (
    <div className="min-h-screen bg-[#f9f9ff] dark:bg-slate-950 font-sans text-gray-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* ── HEADER ── */}
      <header className="sticky top-0 z-50 bg-white/85 dark:bg-slate-900/90 backdrop-blur-xl shadow-xs border-b border-pink-100/60 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between gap-2 xl:gap-4">
          <div className="flex items-center gap-2 xl:gap-5 min-w-0 flex-1">
            <div className="shrink-0">
              <BrandLogo
                variant={segment === 'recruiter' ? 'recruiter' : 'candidate'}
                subtitle={segment === 'recruiter' ? 'Recruiter Hub' : 'Cổng Ứng Viên'}
              />
            </div>
            {segment === 'recruiter' ? (
              <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 p-1 bg-rose-50/70 dark:bg-slate-800/80 rounded-full border border-pink-100/70 dark:border-slate-700 min-w-0 max-w-full overflow-x-auto">
                <Link
                  href="/tuyen-dung"
                  className="shrink-0 px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-pink-600 whitespace-nowrap"
                >
                  Tổng quan
                </Link>
                <Link
                  href="/tuyen-dung?tab=jobs"
                  className="shrink-0 px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-pink-600 whitespace-nowrap"
                >
                  Quản lý tin đăng
                </Link>
                <Link
                  href="/tuyen-dung?tab=create"
                  className="shrink-0 px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-pink-600 whitespace-nowrap"
                >
                  Đăng tin mới
                </Link>
                <Link
                  href="/tuyen-dung?tab=applications"
                  className="shrink-0 px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-pink-600 whitespace-nowrap"
                >
                  Hồ sơ ứng viên
                </Link>
                <Link
                  href="/tuyen-dung?tab=profile"
                  className="shrink-0 px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-pink-600 whitespace-nowrap"
                >
                  Thông tin Doanh nghiệp
                </Link>
                <Link
                  href="/goi-vip/doanh-nghiep"
                  className="shrink-0 px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-bold bg-pink-600 text-white shadow-sm whitespace-nowrap"
                >
                  👑 Gói VIP NTD
                </Link>
              </nav>
            ) : (
              <PublicNavLinks />
            )}
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle showLabel={false} />
            <NotificationBell email={user?.email ?? null} />

            {!user ? (
              <>
                <Link
                  href="/tuyen-dung"
                  className="hidden md:inline-flex items-center gap-1 px-4 py-2 rounded-full bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold shadow-sm"
                >
                  Nhà tuyển dụng →
                </Link>
                <Link
                  href="/login?from=/goi-vip"
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-700 dark:text-slate-200 hover:bg-pink-50 dark:hover:bg-slate-800"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/login?tab=register&from=/goi-vip"
                  className="hidden sm:inline-flex px-4 py-2 rounded-full bg-gradient-to-r from-[#b10e6b] to-pink-500 text-white text-xs font-bold shadow-sm"
                >
                  Đăng ký
                </Link>
              </>
            ) : (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-full hover:bg-pink-50 dark:hover:bg-slate-800 transition-colors border border-pink-100 dark:border-slate-700 cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#b10e6b] to-pink-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                      {user.email.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-xs font-bold text-gray-800 dark:text-slate-100 hidden sm:block max-w-[120px] truncate">
                      {user.email.split('@')[0]}
                    </span>
                    <span className="text-xs text-gray-400">▾</span>
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-pink-100 dark:border-slate-800 py-1.5 z-50 overflow-hidden">
                      <div className="px-4 py-2.5 border-b border-pink-50 dark:border-slate-800 bg-rose-50/40 dark:bg-slate-800/60">
                        <p className="text-[10px] font-black uppercase text-[#b10e6b] dark:text-pink-400">
                          {user.role === 'Recruiter' ? '🏢 Nhà tuyển dụng' : '👤 Ứng viên'}
                        </p>
                        <p className="text-xs font-bold text-gray-800 dark:text-slate-100 truncate">{user.email}</p>
                      </div>
                      {user.role === 'Recruiter' ? (
                        <>
                          <Link
                            href="/tuyen-dung"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                          >
                            <span>🏢</span>
                            <span>Bàn làm việc NTD</span>
                          </Link>
                          <Link
                            href="/tuyen-dung?tab=create"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                          >
                            <span>📝</span>
                            <span>Đăng tin tuyển dụng mới</span>
                          </Link>
                          <Link
                            href="/tuyen-dung?tab=jobs"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                          >
                            <span>📋</span>
                            <span>Quản lý tin tuyển dụng</span>
                          </Link>
                          <Link
                            href="/tuyen-dung?tab=applications"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                          >
                            <span>📑</span>
                            <span>Hồ sơ ứng tuyển đã nhận</span>
                          </Link>
                          <Link
                            href="/tuyen-dung?tab=profile"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                          >
                            <span>🛡️</span>
                            <span>Hồ sơ Doanh nghiệp &amp; eKYC</span>
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link
                            href="/profile"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                          >
                            <span>👤</span>
                            <span>Hồ sơ &amp; CV của tôi</span>
                          </Link>
                          <Link
                            href="/tao-cv"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                          >
                            <span>✨</span>
                            <span>Tạo CV Online (AI)</span>
                          </Link>
                          <Link
                            href="/goi-y-ai"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                          >
                            <span>⚡</span>
                            <span>Gợi ý việc làm AI</span>
                          </Link>
                        </>
                      )}
                      <Link
                        href="/tim-viec"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                      >
                        <span>💼</span>
                        <span>Việc làm</span>
                      </Link>
                      {hasActiveVip && (
                        <Link
                          href="/goi-vip/kiem-tra"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center justify-between gap-2 px-4 py-2 text-xs font-bold text-[#b10e6b] bg-pink-50/70 dark:bg-pink-950/30 hover:bg-pink-100"
                        >
                          <span className="flex items-center gap-2.5">
                            <span>👑</span>
                            <span>Kiểm tra gói VIP</span>
                          </span>
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px]">
                            Active
                          </span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold border-t border-pink-50 dark:border-slate-800 mt-1 cursor-pointer"
                      >
                        <span>🚪</span>
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {isRoleMismatch ? (
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-16 flex items-center justify-center">
          <div className="w-full rounded-3xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-slate-800 p-8 sm:p-10 text-center space-y-4 shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center text-3xl mx-auto">
              🔒
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">
              {isCandidateAccount
                ? 'Không thể xem Gói VIP Dành Cho Doanh Nghiệp'
                : 'Không thể xem Gói VIP Dành Cho Ứng Viên'}
            </h1>
            <p className="text-sm text-gray-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
              {isCandidateAccount
                ? 'Bạn đang đăng nhập bằng tài khoản Ứng viên. Hệ thống chỉ cho phép xem và đăng ký các gói VIP dành cho Ứng viên.'
                : 'Bạn đang đăng nhập bằng tài khoản Nhà Tuyển Dụng. Hệ thống chỉ cho phép xem và đăng ký các gói VIP dành cho Doanh nghiệp.'}
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link
                href={isCandidateAccount ? '/goi-vip/ung-vien' : '/goi-vip/doanh-nghiep'}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#b10e6b] to-pink-500 text-white text-xs sm:text-sm font-bold shadow-md hover:opacity-95"
              >
                {isCandidateAccount ? '👤 Chuyển tới Gói VIP Ứng Viên →' : '🏢 Chuyển tới Gói VIP Doanh Nghiệp →'}
              </Link>
              <Link
                href={isCandidateAccount ? '/tim-viec' : '/tuyen-dung'}
                className="px-5 py-3 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs sm:text-sm font-bold"
              >
                Quay lại trang chính
              </Link>
            </div>
          </div>
        </main>
      ) : (
      <main className="flex-1 w-full relative overflow-hidden">
        {/* Ambient Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[340px] bg-gradient-to-b from-pink-300/20 via-rose-200/10 to-transparent blur-[110px] rounded-full pointer-events-none" />

        {/* 1. HERO & SEGMENT TOGGLE */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 pb-12 text-center">
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-100/80 dark:bg-pink-950/60 text-[#b10e6b] dark:text-pink-300 text-xs font-extrabold uppercase tracking-wider shadow-xs">
              <span>👑</span>
              <span>
                {segment === 'recruiter'
                  ? 'GÓI VIP DOANH NGHIỆP • NHÀ TUYỂN DỤNG'
                  : 'GÓI VIP ỨNG VIÊN • HỘI VIÊN TÌM VIỆC AI'}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-gray-900 dark:text-white">
              {segment === 'recruiter' ? (
                <>
                  Gói VIP Dành Cho{' '}
                  <span className="bg-gradient-to-r from-[#b10e6b] via-[#d23284] to-rose-500 bg-clip-text text-transparent">
                    Doanh Nghiệp Tuyển Dụng
                  </span>
                </>
              ) : (
                <>
                  Gói VIP Dành Cho{' '}
                  <span className="bg-gradient-to-r from-[#b10e6b] via-[#d23284] to-rose-500 bg-clip-text text-transparent">
                    Ứng Viên Tìm Việc AI
                  </span>
                </>
              )}
            </h1>

            <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
              {segment === 'recruiter'
                ? '4 gói dịch vụ chuyên biệt giúp Doanh nghiệp đẩy top tin tuyển dụng, mở khóa hồ sơ Talent Pool và tối ưu tuyển dụng bằng AI.'
                : 'Đặc quyền hội viên dành riêng cho Ứng viên: chấm điểm CV AI không giới hạn, xuất PDF chuẩn ATS và ưu tiên hiển thị trước Nhà tuyển dụng.'}
            </p>

            {/* Sub-toggle */}
            {segment === 'recruiter' ? (
              <div className="pt-2 flex items-center justify-center gap-3">
                <label className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white dark:bg-slate-900 border border-pink-200 dark:border-slate-700 text-xs font-bold cursor-pointer shadow-xs">
                  <input
                    type="checkbox"
                    checked={hasTrialUpgradeDiscount}
                    onChange={(e) => setHasTrialUpgradeDiscount(e.target.checked)}
                    className="w-4 h-4 accent-[#b10e6b] rounded"
                  />
                  <span>Áp dụng khấu trừ 100% phí gói Dùng thử 7 ngày khi lên Gói tháng</span>
                </label>
              </div>
            ) : (
              <div className="pt-2 flex items-center justify-center gap-3 text-xs font-bold">
                <span className={!isAnnualCandidate ? 'text-[#b10e6b]' : 'text-gray-500'}>Thanh toán theo tháng</span>
                <button
                  type="button"
                  onClick={() => setIsAnnualCandidate((p) => !p)}
                  className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                    isAnnualCandidate ? 'bg-[#b10e6b]' : 'bg-gray-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      isAnnualCandidate ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
                <span className={isAnnualCandidate ? 'text-[#b10e6b]' : 'text-gray-500'}>
                  Thanh toán theo năm <span className="ml-1 px-2 py-0.5 rounded-full bg-pink-100 text-[#b10e6b]">-25%</span>
                </span>
              </div>
            )}
          </div>
        </section>

        {/* 2. PRICING CARDS & ACTIVE PACKAGES LIST */}
        {activePackages.length > 0 && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-8">
            <div className="p-5 rounded-3xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 text-emerald-900 dark:text-emerald-200">
                  <span className="text-xl">👑</span>
                  <div>
                    <div className="font-extrabold text-sm">
                      Danh sách gói VIP đã mua còn hạn ({activePackages.length})
                    </div>
                    <div className="text-emerald-700 dark:text-emerald-300">
                      Tài khoản <strong>{user?.email}</strong> · Đang kích hoạt{' '}
                      <strong>{activeVipInfo?.packageName}</strong> (còn {activeVipInfo?.remainingDays ?? 0} ngày)
                    </div>
                  </div>
                </div>
                <Link
                  href="/goi-vip/kiem-tra"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Chi tiết &amp; Hóa đơn →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {activePackages.map((pkg) => (
                  <div
                    key={pkg.transactionCode}
                    className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between gap-3 text-xs shadow-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-slate-900 dark:text-white truncate">
                          {pkg.packageName}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                          Còn {pkg.remainingDays} ngày
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Mã: <span className="font-mono">{pkg.transactionCode}</span> · Hết hạn{' '}
                        {new Date(pkg.expiresAt).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={cancellingCode === pkg.transactionCode}
                      onClick={() => handleCancelPackage(pkg.transactionCode, pkg.packageName)}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-600 hover:text-white font-bold shrink-0 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {cancellingCode === pkg.transactionCode ? 'Đang hủy...' : 'Hủy gói'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {segment === 'recruiter' ? (
          <>
            <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-14">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-stretch">
                {livePackages.map((pkg) => {
                  const isVipMonthly = pkg.id === 'VIP_MONTHLY_30D';
                  const isVipTrial = pkg.id === 'VIP_TRIAL_7D';
                  const pricing = getRecruiterFinalPrice(pkg);
                  const isOwned = isPackageOwned(pkg.id, pkg.name);

                  return (
                    <div
                      key={pkg.id}
                      className={`relative rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 ${
                        isOwned
                          ? 'bg-emerald-50/40 dark:bg-slate-900 border-2 border-emerald-500 shadow-xl'
                          : isVipMonthly
                          ? 'bg-gradient-to-b from-pink-50 via-white to-rose-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950/30 border-2 border-[#b10e6b] shadow-2xl xl:-translate-y-2'
                          : isVipTrial
                          ? 'bg-white dark:bg-slate-900 border-2 border-pink-200 dark:border-pink-900/60 shadow-lg'
                          : 'bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 shadow-md'
                      }`}
                    >
                      {isOwned ? (
                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-emerald-600 text-white px-4 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-md whitespace-nowrap">
                          ✓ ĐÃ MUA GÓI NÀY
                        </div>
                      ) : isVipMonthly ? (
                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#b10e6b] to-rose-500 text-white px-4 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-md whitespace-nowrap">
                          ★ PHỔ BIẾN NHẤT • KHUYÊN DÙNG
                        </div>
                      ) : null}

                      <div>
                        <div className="flex items-center justify-between mb-3 pt-1">
                          <span
                            className={`font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                              pkg.tier === 'VIP'
                                ? 'bg-pink-100 dark:bg-pink-950/60 text-[#b10e6b] dark:text-pink-300'
                                : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300'
                            }`}
                          >
                            {pkg.id}
                          </span>
                          <span className="text-xs font-bold text-gray-500 dark:text-slate-400">
                            Hệ số {pkg.priorityWeight}x
                          </span>
                        </div>

                        <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">{pkg.name}</h3>

                        <div className="my-5">
                          {pricing.deducted > 0 && (
                            <div className="text-xs text-gray-400 line-through font-semibold">
                              {pricing.original.toLocaleString('vi-VN')} VNĐ
                            </div>
                          )}
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl sm:text-3xl font-black text-[#b10e6b] dark:text-pink-400">
                              {pricing.final.toLocaleString('vi-VN')}đ
                            </span>
                            <span className="text-xs text-gray-500">/ {pkg.durationDays} ngày</span>
                          </div>
                          {pricing.deducted > 0 && (
                            <p className="text-[11px] font-bold text-emerald-600 mt-1">
                              Đã khấu trừ {pricing.deducted.toLocaleString('vi-VN')}đ phí dùng thử 7 ngày
                            </p>
                          )}
                        </div>

                        <div className="space-y-2.5 mb-6 text-xs">
                          <div className="font-bold text-gray-500 uppercase text-[10px] tracking-wider">Quyền lợi gói:</div>
                          {pkg.highlights.map((h, i) => (
                            <div key={i} className="flex items-start gap-2 text-gray-700 dark:text-slate-300">
                              <span className="text-[#b10e6b] font-bold">✓</span>
                              <span>{h}</span>
                            </div>
                          ))}
                          {pkg.requiresVerifiedBusiness && (
                            <div className="pt-1 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                              🔒 Bắt buộc xác thực eKYC / MST
                            </div>
                          )}
                        </div>
                      </div>

                      {isOwned ? (
                        <Link
                          href="/goi-vip/kiem-tra"
                          className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white text-center shadow-md"
                        >
                          ✓ Đã mua gói này — Xem chi tiết →
                        </Link>
                      ) : pkg.isPaymentEnabled === false ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold bg-gray-100 dark:bg-slate-800 text-gray-400 border border-gray-200 dark:border-slate-700 cursor-not-allowed"
                        >
                          ⏸ Tạm ngưng nhận thanh toán
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenRecruiterCheckout(pkg)}
                          className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                            pkg.tier === 'VIP'
                              ? 'bg-gradient-to-r from-[#b10e6b] to-rose-500 hover:opacity-95 text-white shadow-lg shadow-pink-300/40'
                              : 'bg-pink-50 dark:bg-slate-800 hover:bg-pink-100 text-[#b10e6b] dark:text-pink-300 border border-pink-200 dark:border-slate-700'
                          }`}
                        >
                          Chọn gói {pkg.badgeLabel} →
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* RECRUITER COMPARISON TABLE */}
            <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-14">
              <div className="rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-md border border-pink-100/70 dark:border-slate-800">
                <div className="mb-6">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#b10e6b]">SO SÁNH CHI TIẾT</span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white mt-1">
                    Bảng Đối Chiếu 4 Gói Tuyển Dụng
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-pink-50/70 dark:bg-slate-800 text-gray-900 dark:text-white">
                        <th className="py-3.5 px-4 rounded-l-xl">Tính năng &amp; Quyền lợi</th>
                        {RECRUITER_PACKAGE_LIST.map((p) => (
                          <th key={p.id} className="py-3.5 px-4 text-center font-bold">
                            {p.id}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-pink-50 dark:divide-slate-800">
                      <tr>
                        <td className="py-3 px-4 font-semibold">Số tin tuyển dụng đồng thời</td>
                        {RECRUITER_PACKAGE_LIST.map((p) => (
                          <td key={p.id} className="py-3 px-4 text-center">
                            {p.maxActiveJobs === null ? 'Không giới hạn' : `${p.maxActiveJobs} tin`}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold">Hệ số ưu tiên hiển thị</td>
                        {RECRUITER_PACKAGE_LIST.map((p) => (
                          <td key={p.id} className="py-3 px-4 text-center font-bold text-[#b10e6b]">
                            {p.priorityWeight}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold">Tự động đẩy Top mỗi ngày</td>
                        {RECRUITER_PACKAGE_LIST.map((p) => (
                          <td key={p.id} className="py-3 px-4 text-center">
                            {p.pushTopPerDay > 0 ? `${p.pushTopPerDay} lần/ngày` : '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold">AI tạo JD &amp; Chấm điểm CV</td>
                        {RECRUITER_PACKAGE_LIST.map((p) => (
                          <td key={p.id} className="py-3 px-4 text-center">
                            {p.aiCvScoringLimit === null ? 'Không giới hạn' : `${p.aiJdLimit} JD / ${p.aiCvScoringLimit} CV`}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold">Mở khóa hồ sơ Talent Pool</td>
                        {RECRUITER_PACKAGE_LIST.map((p) => (
                          <td key={p.id} className="py-3 px-4 text-center">
                            {p.talentUnlockLimit > 0 ? `${p.talentUnlockLimit} hồ sơ` : '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold">Ma trận so sánh ứng viên AI &amp; Câu hỏi PV</td>
                        {RECRUITER_PACKAGE_LIST.map((p) => (
                          <td key={p.id} className="py-3 px-4 text-center font-semibold">
                            {p.id === 'VIP_MONTHLY_30D' ? (
                              <span className="text-[#b10e6b] dark:text-[#ffb2b7]">✓ Không giới hạn (+ Excel)</span>
                            ) : p.id === 'VIP_TRIAL_7D' ? (
                              <span className="text-emerald-600 dark:text-emerald-400">✓ (2–5 ƯV/lần)</span>
                            ) : (
                              '—'
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold">Yêu cầu xác thực eKYC / MST</td>
                        {RECRUITER_PACKAGE_LIST.map((p) => (
                          <td key={p.id} className="py-3 px-4 text-center">
                            {p.requiresVerifiedBusiness ? 'Bắt buộc' : 'Không'}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </>
        ) : (
          /* CANDIDATE 3 TIERS */
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-14">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              <div className="rounded-3xl bg-white dark:bg-slate-900 p-7 border border-pink-100 dark:border-slate-800 shadow-md flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-md bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300">
                    Cơ Bản
                  </span>
                  <h3 className="text-xl font-extrabold mt-3">Standard Free</h3>
                  <div className="my-5 text-3xl font-black">0đ <span className="text-xs font-normal text-gray-500">/ tháng</span></div>
                  <ul className="space-y-2.5 text-xs text-gray-700 dark:text-slate-300 mb-6">
                    <li>✓ Tạo 01 CV Online tiêu chuẩn</li>
                    <li>✓ Ứng tuyển &amp; theo dõi trạng thái hồ sơ</li>
                    <li>✓ Gợi ý việc làm AI cơ bản theo CV</li>
                  </ul>
                </div>
                <button disabled className="w-full py-3 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-500 text-xs font-bold">
                  Gói Miễn Phí Mặc Định
                </button>
              </div>

              {liveCandidatePackages.map((cpkg) => {
                const displayMonthly = isAnnualCandidate
                  ? Math.round((cpkg.monthlyPriceVnd * (100 - cpkg.annualDiscountPct)) / 100)
                  : cpkg.monthlyPriceVnd;
                const isOwned = isPackageOwned(cpkg.id, cpkg.name);
                return (
                  <div
                    key={cpkg.id}
                    className={
                      isOwned
                        ? 'relative rounded-3xl bg-emerald-50/40 dark:bg-slate-900 p-7 border-2 border-emerald-500 shadow-xl flex flex-col justify-between'
                        : cpkg.isFeatured
                        ? 'relative rounded-3xl bg-gradient-to-b from-pink-50 via-white to-rose-50 dark:from-slate-900 dark:to-rose-950/30 p-7 border-2 border-[#b10e6b] shadow-2xl flex flex-col justify-between'
                        : 'rounded-3xl bg-white dark:bg-slate-900 p-7 border border-pink-100 dark:border-slate-800 shadow-md flex flex-col justify-between'
                    }
                  >
                    {isOwned ? (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-emerald-600 text-white px-4 py-1 rounded-full text-[10px] font-extrabold uppercase">
                        ✓ ĐÃ MUA GÓI NÀY
                      </div>
                    ) : cpkg.isFeatured ? (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#b10e6b] text-white px-4 py-1 rounded-full text-[10px] font-extrabold uppercase">
                        PHỔ BIẾN NHẤT • KHUYÊN DÙNG
                      </div>
                    ) : null}
                    <div>
                      <span
                        className={`text-xs font-bold uppercase px-2.5 py-1 rounded-md ${
                          cpkg.isFeatured ? 'bg-pink-100 text-[#b10e6b]' : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {cpkg.badgeLabel}
                      </span>
                      <h3 className="text-xl font-extrabold mt-3">{cpkg.name}</h3>
                      <div className={`my-5 text-3xl font-black ${cpkg.isFeatured ? 'text-[#b10e6b]' : ''}`}>
                        {displayMonthly.toLocaleString('vi-VN')}đ{' '}
                        <span className="text-xs font-normal text-gray-500">/ tháng</span>
                      </div>
                      <ul className="space-y-2.5 text-xs text-gray-700 dark:text-slate-300 mb-6">
                        {cpkg.highlights.map((h, idx) => (
                          <li key={idx}>✓ {h}</li>
                        ))}
                      </ul>
                    </div>
                    {isOwned ? (
                      <Link
                        href="/goi-vip/kiem-tra"
                        className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold text-center shadow-md"
                      >
                        ✓ Đã mua gói này — Xem chi tiết →
                      </Link>
                    ) : !cpkg.isPaymentEnabled ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-3.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-400 text-xs font-bold border border-gray-200 dark:border-slate-700 cursor-not-allowed"
                      >
                        ⏸ Tạm ngưng nhận thanh toán
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenCandidateCheckout(cpkg)}
                        className={
                          cpkg.isFeatured
                            ? 'w-full py-3.5 rounded-xl bg-gradient-to-r from-[#b10e6b] to-rose-500 text-white text-xs font-bold shadow-lg cursor-pointer'
                            : 'w-full py-3.5 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-bold cursor-pointer'
                        }
                      >
                        ⚡ Đăng Ký {cpkg.name}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. FAQ */}
        <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-14">
          <div className="text-center mb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#b10e6b]">HỖ TRỢ KHÁCH HÀNG</span>
            <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1">Câu Hỏi Thường Gặp Về Gói VIP</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((item, idx) => (
              <div key={idx} className="rounded-2xl bg-white dark:bg-slate-900 border border-pink-100/70 dark:border-slate-800 overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full p-4 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-gray-900 dark:text-white cursor-pointer"
                >
                  <span>{item.q}</span>
                  <span className="text-[#b10e6b]">{openFaq === idx ? '−' : '+'}</span>
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-4 text-xs text-gray-600 dark:text-slate-300 leading-relaxed">{item.a}</div>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-12">
          <FooterLinksSection />
        </div>
      </main>
      )}

      {/* VIP TOP-UP & PAYMENT GATEWAY MODAL */}
      {checkout && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto border border-pink-100 dark:border-slate-800 my-auto">
            {/* Gateway Header */}
            <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-gradient-to-r from-[#b10e6b] via-[#d23284] to-rose-500 text-white flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">👑</span>
                  <h3 className="text-sm sm:text-base font-black tracking-tight">
                    {receipt ? 'Biên Lai Kích Hoạt Gói VIP Thành Công' : 'Cổng Nạp & Thanh Toán Gói VIP Tự Động'}
                  </h3>
                </div>
                <p className="text-[11px] text-pink-100 mt-0.5">
                  🔒 Kết nối mã hóa SSL 256-bit · Kích hoạt gói tự động 100% ngay sau khi thanh toán
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                {!receipt && (
                  <>
                    <Link
                      href={`/thanh-toan?packageId=${encodeURIComponent(checkout.id)}&packageName=${encodeURIComponent(checkout.name)}&price=${checkout.finalPrice}&originalPrice=${checkout.originalPrice}&deductedFee=${checkout.deductedFee}&cycle=${encodeURIComponent(checkout.cycleLabel)}`}
                      className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 border border-white/30 text-[11px] font-bold text-white transition-colors"
                    >
                      <span>Trang thanh toán đầy đủ</span>
                      <span>↗</span>
                    </Link>
                    <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-mono font-bold">
                      <span>⏱</span>
                      <span>{formatCountdown(countdownSec)}</span>
                    </div>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCheckout(null);
                    setReceipt(null);
                  }}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {receipt ? (
              /* RECEIPT SUCCESS SCREEN */
              <div className="p-6 sm:p-8 text-center space-y-5 max-w-xl mx-auto">
                <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center text-3xl shadow-sm">
                  ✓
                </div>
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold mb-2">
                    ĐÃ KÍCH HOẠT TỰ ĐỘNG
                  </span>
                  <h4 className="text-xl font-black text-gray-900 dark:text-white">
                    Nạp Gói VIP Hoàn Tất!
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                    Quyền lợi gói VIP đã được cộng trực tiếp vào tài khoản của bạn.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200/80 dark:border-slate-700 text-left space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Mã giao dịch:</span>
                    <span className="font-mono font-black text-[#b10e6b]">{receipt.transactionCode}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Tài khoản thụ hưởng:</span>
                    <span className="font-bold text-gray-900 dark:text-white">{user?.email}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Gói dịch vụ:</span>
                    <span className="font-bold text-gray-900 dark:text-white">{receipt.packageName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Chu kỳ hiệu lực:</span>
                    <span className="font-semibold">{receipt.cycleLabel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Phương thức nạp:</span>
                    <span className="font-bold uppercase">
                      {receipt.paymentMethod === 'vnpay'
                        ? 'Cổng VNPAY Sandbox'
                        : receipt.paymentMethod === 'vietqr'
                        ? 'Chuyển khoản VietQR'
                        : receipt.paymentMethod === 'atm'
                        ? `Thẻ ATM (${selectedBank})`
                        : 'Thẻ Quốc Tế Visa/Mastercard'}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-gray-200 dark:border-slate-700 flex items-center justify-between">
                    <span className="font-bold text-gray-700 dark:text-slate-200">Tổng thanh toán:</span>
                    <span className="text-lg font-black text-emerald-600">
                      {receipt.finalPrice.toLocaleString('vi-VN')} VNĐ
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Link
                    href={user?.role === 'Recruiter' ? '/tuyen-dung' : '/profile'}
                    onClick={() => {
                      setCheckout(null);
                      setReceipt(null);
                    }}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#b10e6b] to-rose-500 text-white text-xs font-bold shadow-lg text-center"
                  >
                    {user?.role === 'Recruiter' ? 'Mở Bàn Làm Việc NTD →' : 'Về Hồ Sơ VIP Của Tôi →'}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckout(null);
                      setReceipt(null);
                    }}
                    className="px-6 py-3 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            ) : (
              /* 2-COLUMN PAYMENT GATEWAY */
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left Column: Order Summary & Account */}
                <div className="lg:col-span-5 p-5 sm:p-6 bg-pink-50/40 dark:bg-slate-800/40 border-b lg:border-b-0 lg:border-r border-pink-100 dark:border-slate-800 space-y-4 text-xs">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#b10e6b]">
                      1. Tài khoản nạp gói
                    </span>
                    {user ? (
                      <div className="mt-2 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#b10e6b] to-pink-500 text-white font-bold flex items-center justify-center shrink-0">
                          {user.email.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-gray-900 dark:text-white truncate">{user.email}</div>
                          <div className="text-[11px] text-gray-500">
                            {user.role === 'Recruiter' ? '🏢 Tài khoản Nhà tuyển dụng' : '👤 Tài khoản Ứng viên'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 space-y-2">
                        <p className="font-bold text-rose-700 dark:text-rose-300">
                          ⚠️ Bạn chưa đăng nhập tài khoản!
                        </p>
                        <p className="text-[11px] text-rose-600 dark:text-rose-400">
                          Vui lòng đăng nhập để hệ thống cộng gói VIP tự động vào đúng tài khoản của bạn.
                        </p>
                        <Link
                          href="/login?from=/goi-vip"
                          className="inline-block px-3.5 py-1.5 rounded-xl bg-[#b10e6b] text-white font-bold text-[11px]"
                        >
                          Đăng nhập ngay →
                        </Link>
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#b10e6b]">
                      2. Chi tiết thanh toán
                    </span>
                    <div className="mt-2 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 space-y-2.5">
                      <div>
                        <div className="font-extrabold text-sm text-gray-900 dark:text-white">{checkout.name}</div>
                        <div className="text-[11px] text-gray-500 mt-0.5">Thời hạn sử dụng: {checkout.cycleLabel}</div>
                      </div>

                      <div className="pt-2 border-t border-gray-100 dark:border-slate-800 space-y-1.5">
                        <div className="flex items-center justify-between text-gray-600 dark:text-slate-300">
                          <span>Giá niêm yết:</span>
                          <span className="font-semibold">{checkout.originalPrice.toLocaleString('vi-VN')} VNĐ</span>
                        </div>
                        {checkout.deductedFee > 0 && (
                          <div className="flex items-center justify-between text-emerald-600 font-bold">
                            <span>Khấu trừ gói Trial 7 ngày:</span>
                            <span>-{checkout.deductedFee.toLocaleString('vi-VN')} VNĐ</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-gray-600 dark:text-slate-300">
                          <span>Phí giao dịch cổng nạp:</span>
                          <span className="font-semibold text-emerald-600">Miễn phí (0đ)</span>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-pink-100 dark:border-slate-700 flex items-baseline justify-between">
                        <span className="font-extrabold text-gray-900 dark:text-white">Tổng số tiền nạp:</span>
                        <span className="text-xl font-black text-[#b10e6b] dark:text-pink-400">
                          {checkout.finalPrice.toLocaleString('vi-VN')}đ
                        </span>
                      </div>
                    </div>
                  </div>

                  {checkout.requiresEkyc && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-semibold text-[11px]">
                      🔒 Gói VIP yêu cầu doanh nghiệp hoàn tất xác thực eKYC / Mã số thuế để hiển thị huy hiệu VIP trên Trang chủ.
                    </div>
                  )}

                  {/* Optional VAT Invoice */}
                  {gatewayCfg.allowVatInvoice && (
                    <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 space-y-2.5">
                      <label className="flex items-center gap-2 font-bold text-gray-800 dark:text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={needVatInvoice}
                          onChange={(e) => setNeedVatInvoice(e.target.checked)}
                          className="w-4 h-4 accent-[#b10e6b] rounded"
                        />
                        <span>Yêu cầu xuất hóa đơn VAT điện tử</span>
                      </label>
                      {needVatInvoice && (
                        <div className="space-y-2 pt-1">
                          <div>
                            <input
                              type="text"
                              value={vatCompanyName}
                              onChange={(e) => {
                                setVatCompanyName(e.target.value);
                                if (fieldErrors.vatCompanyName) setFieldErrors((p) => ({ ...p, vatCompanyName: '' }));
                              }}
                              placeholder="Tên công ty / đơn vị..."
                              className={`w-full px-3 py-2 rounded-xl border text-xs ${
                                fieldErrors.vatCompanyName
                                  ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                                  : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700'
                              }`}
                            />
                            {fieldErrors.vatCompanyName && (
                              <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                {fieldErrors.vatCompanyName}
                              </p>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <input
                                type="text"
                                value={vatTaxCode}
                                onChange={(e) => {
                                  setVatTaxCode(e.target.value);
                                  if (fieldErrors.vatTaxCode) setFieldErrors((p) => ({ ...p, vatTaxCode: '' }));
                                }}
                                placeholder="Mã số thuế..."
                                className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${
                                  fieldErrors.vatTaxCode
                                    ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                                    : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700'
                                }`}
                              />
                              {fieldErrors.vatTaxCode && (
                                <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                  {fieldErrors.vatTaxCode}
                                </p>
                              )}
                            </div>
                            <input
                              type="email"
                              value={vatEmail}
                              onChange={(e) => setVatEmail(e.target.value)}
                              placeholder="Email nhận HĐ..."
                              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Column: Interactive Top-up Methods */}
                <div className="lg:col-span-7 p-5 sm:p-6 space-y-4 text-xs">
                  {gatewayCfg.maintenanceNotice && (
                    <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 font-semibold">
                      📢 {gatewayCfg.maintenanceNotice}
                    </div>
                  )}
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#b10e6b]">
                      3. Chọn phương thức nạp tiền
                    </span>
                    <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'vnpay', icon: '🛡️', title: 'Cổng VNPAY', sub: 'Sandbox v2.1', enabled: gatewayCfg.enableVnpay },
                        { id: 'momo', icon: '🟣', title: 'Ví MoMo', sub: 'HMAC-SHA256', enabled: gatewayCfg.enableMomo },
                        { id: 'zalopay', icon: '🔵', title: 'Ví ZaloPay', sub: 'OpenAPI v2', enabled: gatewayCfg.enableZalopay },
                        { id: 'vietqr', icon: '📱', title: 'Quét VietQR', sub: 'Tự động 24/7', enabled: gatewayCfg.enableVietqr },
                        { id: 'atm', icon: '🏦', title: 'Thẻ ATM', sub: 'Napas nội địa', enabled: gatewayCfg.enableAtm },
                        { id: 'card', icon: '💳', title: 'Thẻ Quốc Tế', sub: 'Visa / Master', enabled: gatewayCfg.enableCard },
                      ].map((tab) => {
                        const active = paymentMethod === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            disabled={!tab.enabled}
                            onClick={() =>
                              setPaymentMethod(tab.id as 'vnpay' | 'momo' | 'zalopay' | 'vietqr' | 'atm' | 'card')
                            }
                            className={`p-2.5 rounded-2xl border text-left transition-all ${
                              !tab.enabled
                                ? 'bg-gray-100 dark:bg-slate-800/50 border-gray-200 dark:border-slate-800 opacity-50 cursor-not-allowed'
                                : active
                                ? 'bg-pink-50 dark:bg-pink-950/40 border-2 border-[#b10e6b] shadow-sm cursor-pointer'
                                : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:bg-gray-100 cursor-pointer'
                            }`}
                          >
                            <div className="text-base">{tab.icon}</div>
                            <div className="font-extrabold text-gray-900 dark:text-white mt-0.5">{tab.title}</div>
                            <div className="text-[10px] text-gray-500">{tab.enabled ? tab.sub : '⏸ Tạm đóng'}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* TAB 0: VNPAY SANDBOX DEMO GATEWAY */}
                  {paymentMethod === 'vnpay' && (
                    <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-slate-800/60 border border-blue-200 dark:border-slate-700 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-base tracking-tight">
                            <span className="text-[#ed1c24]">VN</span>
                            <span className="text-[#005baa]">PAY</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                            SANDBOX v2.1.0 · HMAC-SHA512
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-[#005baa]">Chuyển hướng an toàn</span>
                      </div>

                      <div>
                        <label className="block font-bold text-gray-700 dark:text-slate-200 mb-1.5">
                          Chọn kênh thanh toán trên cổng VNPAY
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { code: 'NCB', label: 'Thẻ ATM NCB (Test)' },
                            { code: 'VNPAYQR', label: 'Quét VNPAY-QR' },
                            { code: 'INTCARD', label: 'Thẻ Quốc tế VNPAY' },
                          ].map((ch) => (
                            <button
                              key={ch.code}
                              type="button"
                              onClick={() => setVnpBankCode(ch.code as 'NCB' | 'VNPAYQR' | 'INTCARD')}
                              className={`py-2 px-2.5 rounded-xl font-bold text-[11px] border cursor-pointer ${
                                vnpBankCode === ch.code
                                  ? 'bg-[#005baa] text-white border-[#005baa]'
                                  : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700'
                              }`}
                            >
                              {ch.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 space-y-1 text-[11px]">
                        <div className="font-extrabold text-[#005baa]">🧪 Thông tin Thẻ Test VNPAY Sandbox điền sẵn:</div>
                        <div className="font-mono text-gray-600 dark:text-slate-300">
                          Ngân hàng: <strong>NCB</strong> · Số thẻ: <strong>9704198526191432198</strong> · Chủ thẻ: <strong>NGUYEN VAN A</strong> · Ngày PH: <strong>07/15</strong> · OTP: <strong>123456</strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 1: VIETQR */}
                  {paymentMethod === 'vietqr' && (
                    <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                      <div className="sm:col-span-5 flex flex-col items-center">
                        <div className="p-3 bg-white rounded-2xl border-2 border-pink-200 shadow-sm">
                          {!qrImgFailed ? (
                            <img
                              src={`https://img.vietqr.io/image/${encodeURIComponent(
                                gatewayCfg.vietqrBankId || 'MB'
                              )}-${encodeURIComponent(
                                (gatewayCfg.vietqrAccountNo || '0888999686').replace(/\s+/g, '')
                              )}-compact2.png?amount=${checkout.finalPrice}&addInfo=${encodeURIComponent(
                                transferCode
                              )}&accountName=${encodeURIComponent(
                                gatewayCfg.vietqrAccountName || 'CONG TY CP TUYEN DUNG VIET'
                              )}`}
                              alt="Mã thanh toán VietQR"
                              onError={() => setQrImgFailed(true)}
                              className="w-44 h-44 object-contain rounded-lg"
                            />
                          ) : (
                            <div className="w-44 h-44 flex flex-col items-center justify-center bg-pink-50 text-[#b10e6b] rounded-lg p-3 text-center">
                              <span className="text-3xl mb-1">🔳</span>
                              <span className="font-black text-xs">VIETQR NAPAS 247</span>
                              <span className="font-mono text-[11px] mt-1">
                                {gatewayCfg.vietqrBankId} · {gatewayCfg.vietqrAccountNo}
                              </span>
                              <span className="font-mono text-[10px] font-bold mt-0.5">{transferCode}</span>
                            </div>
                          )}
                        </div>
                        <span className="text-[10px] text-gray-500 mt-2 text-center">
                          Mở App Ngân hàng hoặc MoMo quét mã để điền sẵn số tiền &amp; nội dung
                        </span>
                      </div>

                      <div className="sm:col-span-7 space-y-2.5">
                        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200/70 dark:border-slate-700">
                          <span className="text-[10px] text-gray-400 block">Ngân hàng thụ hưởng</span>
                          <span className="font-extrabold text-gray-900 dark:text-white">{gatewayCfg.vietqrBankName}</span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200/70 dark:border-slate-700 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] text-gray-400 block">Số tài khoản</span>
                            <span className="font-mono font-black text-sm text-gray-900 dark:text-white">
                              {gatewayCfg.vietqrAccountNo}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(gatewayCfg.vietqrAccountNo.replace(/\s+/g, ''), 'Số tài khoản')}
                            className="px-2.5 py-1 rounded-lg bg-pink-50 hover:bg-pink-100 text-[#b10e6b] font-bold text-[11px] cursor-pointer"
                          >
                            Sao chép
                          </button>
                        </div>

                        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200/70 dark:border-slate-700">
                          <span className="text-[10px] text-gray-400 block">Chủ tài khoản</span>
                          <span className="font-bold text-gray-900 dark:text-white">{gatewayCfg.vietqrAccountName}</span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-pink-50/80 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-800 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] text-[#b10e6b] font-bold block">Nội dung chuyển khoản (tự động)</span>
                            <span className="font-mono font-black text-sm text-[#b10e6b] dark:text-pink-300">
                              {transferCode}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(transferCode, 'Nội dung CK')}
                            className="px-2.5 py-1 rounded-lg bg-[#b10e6b] text-white font-bold text-[11px] cursor-pointer"
                          >
                            Sao chép
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: ATM NAPAS */}
                  {paymentMethod === 'atm' && (
                    <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700 space-y-3">
                      <div>
                        <label className="block font-bold text-gray-700 dark:text-slate-200 mb-1.5">
                          Chọn ngân hàng nội địa
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                          {['Vietcombank', 'Techcombank', 'MB Bank', 'BIDV', 'ACB', 'VPBank', 'VietinBank', 'TPBank'].map(
                            (bank) => (
                              <button
                                key={bank}
                                type="button"
                                onClick={() => setSelectedBank(bank)}
                                className={`py-2 px-2 rounded-xl text-[11px] font-bold border truncate cursor-pointer ${
                                  selectedBank === bank
                                    ? 'bg-[#b10e6b] text-white border-[#b10e6b]'
                                    : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700'
                                }`}
                              >
                                {bank}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <div>
                        <label className={`block font-bold mb-1 ${fieldErrors.atmCardNumber ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                          Số thẻ ATM ({selectedBank})
                        </label>
                        <input
                          type="text"
                          value={atmCardNumber}
                          onChange={(e) => {
                            setAtmCardNumber(e.target.value);
                            if (fieldErrors.atmCardNumber) setFieldErrors((p) => ({ ...p, atmCardNumber: '' }));
                          }}
                          placeholder="9704 xxxx xxxx xxxx"
                          className={`w-full px-3.5 py-2.5 rounded-xl border font-mono ${
                            fieldErrors.atmCardNumber
                              ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                              : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                          }`}
                        />
                        {fieldErrors.atmCardNumber && (
                          <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            {fieldErrors.atmCardNumber}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={`block font-bold mb-1 ${fieldErrors.atmCardHolder ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                            Tên chủ thẻ (không dấu)
                          </label>
                          <input
                            type="text"
                            value={atmCardHolder}
                            onChange={(e) => {
                              setAtmCardHolder(e.target.value.toUpperCase());
                              if (fieldErrors.atmCardHolder) setFieldErrors((p) => ({ ...p, atmCardHolder: '' }));
                            }}
                            placeholder="NGUYEN VAN A"
                            className={`w-full px-3.5 py-2.5 rounded-xl border uppercase ${
                              fieldErrors.atmCardHolder
                                ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                                : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                            }`}
                          />
                          {fieldErrors.atmCardHolder && (
                            <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {fieldErrors.atmCardHolder}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className={`block font-bold mb-1 ${fieldErrors.atmIssueDate ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                            Ngày phát hành (MM/YY)
                          </label>
                          <input
                            type="text"
                            value={atmIssueDate}
                            onChange={(e) => {
                              setAtmIssueDate(e.target.value);
                              if (fieldErrors.atmIssueDate) setFieldErrors((p) => ({ ...p, atmIssueDate: '' }));
                            }}
                            placeholder="08/23"
                            maxLength={5}
                            className={`w-full px-3.5 py-2.5 rounded-xl border font-mono ${
                              fieldErrors.atmIssueDate
                                ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                                : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                            }`}
                          />
                          {fieldErrors.atmIssueDate && (
                            <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {fieldErrors.atmIssueDate}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: INTERNATIONAL CARD */}
                  {paymentMethod === 'card' && (
                    <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700 space-y-3">
                      <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-[#b10e6b] to-rose-600 text-white space-y-3 shadow-md">
                        <div className="flex items-center justify-between text-[11px] opacity-85">
                          <span>VISA · MASTERCARD · JCB</span>
                          <span>3D-SECURE</span>
                        </div>
                        <div className="font-mono text-base tracking-widest font-bold">
                          {intlCardNumber.trim() || '•••• •••• •••• ••••'}
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="uppercase truncate max-w-[180px]">
                            {intlCardHolder.trim() || 'CARDHOLDER NAME'}
                          </span>
                          <span className="font-mono">{intlExpiry.trim() || 'MM/YY'}</span>
                        </div>
                      </div>

                      <div>
                        <label className={`block font-bold mb-1 ${fieldErrors.intlCardNumber ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                          Số thẻ quốc tế
                        </label>
                        <input
                          type="text"
                          value={intlCardNumber}
                          onChange={(e) => {
                            setIntlCardNumber(e.target.value);
                            if (fieldErrors.intlCardNumber) setFieldErrors((p) => ({ ...p, intlCardNumber: '' }));
                          }}
                          placeholder="4111 2222 3333 4444"
                          className={`w-full px-3.5 py-2.5 rounded-xl border font-mono ${
                            fieldErrors.intlCardNumber
                              ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                              : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                          }`}
                        />
                        {fieldErrors.intlCardNumber && (
                          <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            {fieldErrors.intlCardNumber}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-1">
                          <label className={`block font-bold mb-1 ${fieldErrors.intlCardHolder ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                            Tên in trên thẻ
                          </label>
                          <input
                            type="text"
                            value={intlCardHolder}
                            onChange={(e) => {
                              setIntlCardHolder(e.target.value.toUpperCase());
                              if (fieldErrors.intlCardHolder) setFieldErrors((p) => ({ ...p, intlCardHolder: '' }));
                            }}
                            placeholder="NGUYEN VAN A"
                            className={`w-full px-3 py-2.5 rounded-xl border uppercase ${
                              fieldErrors.intlCardHolder
                                ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                                : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                            }`}
                          />
                          {fieldErrors.intlCardHolder && (
                            <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {fieldErrors.intlCardHolder}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className={`block font-bold mb-1 ${fieldErrors.intlExpiry ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                            Hết hạn (MM/YY)
                          </label>
                          <input
                            type="text"
                            value={intlExpiry}
                            onChange={(e) => {
                              setIntlExpiry(e.target.value);
                              if (fieldErrors.intlExpiry) setFieldErrors((p) => ({ ...p, intlExpiry: '' }));
                            }}
                            placeholder="12/28"
                            maxLength={5}
                            className={`w-full px-3 py-2.5 rounded-xl border font-mono ${
                              fieldErrors.intlExpiry
                                ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                                : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                            }`}
                          />
                          {fieldErrors.intlExpiry && (
                            <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {fieldErrors.intlExpiry}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className={`block font-bold mb-1 ${fieldErrors.intlCvv ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                            Mã CVV / CVC
                          </label>
                          <input
                            type="password"
                            value={intlCvv}
                            onChange={(e) => {
                              setIntlCvv(e.target.value);
                              if (fieldErrors.intlCvv) setFieldErrors((p) => ({ ...p, intlCvv: '' }));
                            }}
                            placeholder="•••"
                            maxLength={4}
                            className={`w-full px-3 py-2.5 rounded-xl border font-mono ${
                              fieldErrors.intlCvv
                                ? 'bg-red-50/70 dark:bg-rose-950/40 !border-red-500 ring-2 ring-red-500/25'
                                : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                            }`}
                          />
                          {fieldErrors.intlCvv && (
                            <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {fieldErrors.intlCvv}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {(paymentMethod === 'momo' || paymentMethod === 'zalopay') && (
                    <div
                      className={`p-4 rounded-2xl border space-y-2.5 ${
                        paymentMethod === 'momo'
                          ? 'bg-fuchsia-50/60 dark:bg-slate-800/60 border-fuchsia-200 dark:border-slate-700'
                          : 'bg-sky-50/60 dark:bg-slate-800/60 border-sky-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-black text-base ${
                            paymentMethod === 'momo' ? 'text-[#a50064]' : 'text-[#0068ff]'
                          }`}
                        >
                          {paymentMethod === 'momo' ? 'Ví Điện Tử MoMo' : 'Ví Điện Tử ZaloPay'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border text-[10px] font-extrabold">
                          RESTful API · HMAC-SHA256
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 dark:text-slate-300 leading-relaxed">
                        Hệ thống sẽ tạo đơn hàng, ký chữ ký bảo mật <code>HMAC-SHA256</code> và chuyển hướng sang cổng thanh toán{' '}
                        <strong>{paymentMethod === 'momo' ? 'MoMo E-Wallet' : 'ZaloPay Gateway'}</strong> để quét mã QR &amp; xác nhận kết quả tự động.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleConfirmPayment}
                    className={`w-full py-3.5 rounded-2xl text-white font-extrabold text-sm shadow-lg disabled:opacity-60 cursor-pointer ${
                      paymentMethod === 'vnpay'
                        ? 'bg-gradient-to-r from-[#005baa] to-[#0077cc] shadow-blue-300/40'
                        : paymentMethod === 'momo'
                        ? 'bg-gradient-to-r from-[#a50064] to-pink-600 shadow-pink-300/40'
                        : paymentMethod === 'zalopay'
                        ? 'bg-gradient-to-r from-[#0068ff] to-cyan-600 shadow-sky-300/40'
                        : 'bg-gradient-to-r from-[#b10e6b] to-rose-500 shadow-pink-300/40'
                    }`}
                  >
                    {processing
                      ? 'Đang khởi tạo giao dịch...'
                      : paymentMethod === 'vnpay'
                      ? `🛡️ Chuyển Tới Cổng VNPAY Sandbox (${checkout.finalPrice.toLocaleString('vi-VN')}đ) →`
                      : paymentMethod === 'momo'
                      ? `🟣 Chuyển Tới Ví MoMo Sandbox (${checkout.finalPrice.toLocaleString('vi-VN')}đ) →`
                      : paymentMethod === 'zalopay'
                      ? `🔵 Chuyển Tới Ví ZaloPay Sandbox (${checkout.finalPrice.toLocaleString('vi-VN')}đ) →`
                      : paymentMethod === 'vietqr'
                      ? `⚡ Tôi Đã Chuyển Khoản ${checkout.finalPrice.toLocaleString('vi-VN')}đ — Kích Hoạt Ngay`
                      : `⚡ Thanh Toán ${checkout.finalPrice.toLocaleString('vi-VN')}đ & Kích Hoạt Ngay`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {pendingUpgrade && activeVipInfo && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-amber-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold uppercase mb-1">
                  Thông báo đổi / nâng cấp gói VIP
                </span>
                <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">
                  Bạn đang có gói VIP còn hiệu lực
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingUpgrade(null)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 text-xs space-y-1.5">
              <p className="text-gray-800 dark:text-slate-200">
                • Gói hiện tại: <strong className="text-pink-600 dark:text-pink-400">{activeVipInfo.packageName}</strong>
              </p>
              <p className="text-gray-800 dark:text-slate-200">
                • Thời hạn còn lại: <strong>còn {activeVipInfo.remainingDays} ngày</strong>
                {activeVipInfo.expiresAt
                  ? ` (hết hạn ngày ${new Date(activeVipInfo.expiresAt).toLocaleDateString('vi-VN')})`
                  : ''}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-200 leading-relaxed">
              ⚠️ <strong>Lưu ý quan trọng (Không hoàn tiền):</strong> Nếu bạn tiếp tục đăng ký gói mới{' '}
              <strong>{pendingUpgrade.targetName}</strong>, gói cũ{' '}
              <strong>{activeVipInfo.packageName}</strong> sẽ bị <strong>hủy ngay lập tức</strong> và hệ thống{' '}
              <strong>không hoàn tiền</strong> cho phần thời gian còn lại của gói cũ.
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingUpgrade(null)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                Giữ gói cũ
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = pendingUpgrade.checkoutUrl;
                  setPendingUpgrade(null);
                  router.push(target);
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                Tôi hiểu (Không hoàn tiền) &amp; Đăng ký gói mới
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
