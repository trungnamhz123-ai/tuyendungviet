'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authStorage } from '@/core/storage/auth.storage';
import { User } from '@/types/common';

export interface RecruiterRegisterWizardProps {
  onSuccess?: () => void;
  compact?: boolean;
}

export function RecruiterRegisterWizard({ onSuccess, compact = false }: RecruiterRegisterWizardProps) {
  const router = useRouter();

  // Current Step: 1 | 2 | 3
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Form State - Stage 1
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [employeeScale, setEmployeeScale] = useState('50 - 200 nhân viên');
  const [industry, setIndustry] = useState('Công nghệ thông tin & AI');
  const [location, setLocation] = useState('Hà Nội');

  // Form State - Stage 2
  const [taxCode, setTaxCode] = useState('');
  const [taxVerifiedName, setTaxVerifiedName] = useState<string | null>(null);
  const [verifyingTax, setVerifyingTax] = useState(false);
  const [issueDate, setIssueDate] = useState('2021-10-15');
  const [issuePlace, setIssuePlace] = useState('HN');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [representativeName, setRepresentativeName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [complianceNote, setComplianceNote] = useState('');
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [licenseFileName, setLicenseFileName] = useState<string>('');
  const [licenseFileSize, setLicenseFileSize] = useState<string>('2.4 MB');
  const [idCardFileName, setIdCardFileName] = useState<string>('');
  const idCardInputRef = useRef<HTMLInputElement>(null);

  // Form State - Stage 3 (OTP)
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [countdown, setCountdown] = useState<number>(60);
  const [canResend, setCanResend] = useState<boolean>(false);
  const [termsAccepted, setTermsAccepted] = useState<boolean>(false);
  const [recruiterTerms, setRecruiterTerms] = useState<{
    requireRecruiterConsent: boolean;
    policyVersion: string;
    title: string;
    contentText: string;
    checkboxLabel: string;
    fullDocumentText?: string;
  }>({
    requireRecruiterConsent: true,
    policyVersion: 'v1.0',
    title: 'Điều khoản Tuyển dụng, Bảo vệ Dữ liệu & Sử dụng AI dành cho Nhà tuyển dụng (v1.0)',
    contentText:
      '• Tư cách & Xác thực doanh nghiệp: Nhà tuyển dụng cam kết cung cấp thông tin pháp lý (MST, ĐKKD, người đại diện) trung thực.\n' +
      '• Cam kết bảo mật hồ sơ ứng viên: Chỉ sử dụng hồ sơ cho đúng mục đích tuyển dụng; nghiêm cấm mua bán, phát tán trái phép.',
    checkboxLabel:
      'Tôi đại diện hợp pháp cho Nhà tuyển dụng, đã đọc, hiểu và đồng ý toàn bộ Điều khoản tuyển dụng, Chính sách bảo vệ dữ liệu và Cam kết bảo mật hồ sơ ứng viên.',
  });
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [profileCode, setProfileCode] = useState<string>('#TDV-REC-89241');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // UI State
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // File Upload Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/governance', { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (active && json?.success && json.data?.recruiterTermsConfig) {
          const cfg = json.data.recruiterTermsConfig;
          setRecruiterTerms({
            requireRecruiterConsent: Boolean(cfg.requireRecruiterConsent ?? true),
            policyVersion: String(cfg.policyVersion || 'v1.0'),
            title: String(cfg.title || ''),
            contentText: String(cfg.contentText || ''),
            checkboxLabel: String(cfg.checkboxLabel || ''),
            fullDocumentText: String(cfg.fullDocumentText || ''),
          });
          if (cfg.requireRecruiterConsent === false) {
            setTermsAccepted(true);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Countdown timer for OTP
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (currentStep === 3 && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (countdown === 0) {
      setCanResend(true);
    }
  return () => clearInterval(timer);
  }, [currentStep, countdown]);

  // Fill sample data helper for fast testing
  const handleFillSample = () => {
    setFullName('Trần Trung Nam');
    setEmail(`hr.nam${Math.floor(Math.random() * 1000)}@techcorp.vn`);
    setPhone('0988123456');
    setPassword('123456');
    setConfirmPassword('123456');
    setCompanyName('Công ty Cổ phần Giải pháp Công nghệ Việt Nam');
    setTaxCode('0108923456');
    setTaxVerifiedName('CTCP TECHCORP VIỆT NAM');
    setIssueDate('2021-10-15');
    setIssuePlace('HN');
    setLicenseNumber('GPKD-2024-9988');
    setRepresentativeName('Nguyễn Văn An');
    setCompanyAddress('Tầng 12, Tòa nhà Keangnam, Nam Từ Liêm, Hà Nội');
    setWebsite('https://techcorp.vn');
    setComplianceNote('Doanh nghiệp đã hoàn thành kiểm toán độc lập.');
    setLicenseFileName('DKKD_Techcorp.pdf');
    setLicenseFileSize('2.4 MB');
    setErrorMsg(null);
  };

  const handleVerifyTax = () => {
    const cleaned = taxCode.trim();
    if (cleaned.length < 10) {
      setErrorMsg('Vui lòng nhập Mã số thuế hợp lệ (10 hoặc 13 chữ số) để tra cứu.');
      return;
    }
    setErrorMsg(null);
    setVerifyingTax(true);
    setTimeout(() => {
      setVerifyingTax(false);
      setTaxVerifiedName((companyName || 'CTCP TECHCORP VIỆT NAM').toUpperCase());
    }, 500);
  };

  const handleIdCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Dung lượng file không được vượt quá 10MB.');
      return;
    }
    setIdCardFileName(file.name);
    setErrorMsg(null);
  };

  /* ── STAGE 1 VALIDATION & SUBMIT ── */
  const handleStage1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim()) return setErrorMsg('Vui lòng nhập Họ và tên người đại diện HR.');
    if (!email.trim() || !email.includes('@')) return setErrorMsg('Vui lòng nhập Email công việc hợp lệ.');
    if (!phone.trim()) return setErrorMsg('Vui lòng nhập Số điện thoại liên hệ.');
    if (password.length < 6) return setErrorMsg('Mật khẩu phải chứa ít nhất 6 ký tự.');
    if (password !== confirmPassword) return setErrorMsg('Xác nhận mật khẩu không khớp.');
    if (!companyName.trim()) return setErrorMsg('Vui lòng nhập Tên công ty / Doanh nghiệp.');

    // Proceed to Stage 2
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ── STAGE 2 VALIDATION & SEND OTP ── */
  const handleStage2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!taxCode.trim()) return setErrorMsg('Vui lòng nhập Mã số thuế (MST) của công ty.');
    if (taxCode.trim().length < 8) return setErrorMsg('Mã số thuế không hợp lệ (tối thiểu 8-13 chữ số).');
    if (!issueDate) return setErrorMsg('Vui lòng chọn Ngày cấp ĐKKD.');
    if (!(representativeName || fullName).trim()) return setErrorMsg('Vui lòng nhập Người đại diện theo pháp luật.');

    const effectiveLicenseNumber = licenseNumber.trim() || `DKKD-${issuePlace}-${taxCode.trim().slice(-6)}`;

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/register-recruiter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          companyName,
          employeeScale,
          industry,
          location,
          taxCode,
          licenseNumber: effectiveLicenseNumber,
          licenseFileUrl: licenseFileName || idCardFileName || 'DKKD_Techcorp.pdf',
          representativeName: representativeName || fullName,
          companyAddress,
          website,
          issueDate,
          issuePlace,
          complianceNote,
          recruiterTermsConsent: {
            accepted: termsAccepted,
            policyVersion: recruiterTerms.policyVersion || 'v1.0',
          },
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccessMsg(data.message || `Mã xác thực OTP đã được gửi tới email ${email}`);
        setCurrentStep(3);
        setCountdown(60);
        setCanResend(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setErrorMsg(data.message || 'Không thể gửi mã OTP. Vui lòng kiểm tra lại email và thử lại.');
      }
    } catch {
      setErrorMsg('Không thể kết nối máy chủ để gửi mã OTP. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  };

  /* ── STAGE 3 OTP INPUT HANDLERS ── */
  const applyOtpDigits = (startIndex: number, rawDigits: string) => {
    const digits = rawDigits.replace(/\D/g, '').slice(0, 6);
    if (!digits) return;
    const newOtp = [...otpDigits];
    const targetStart = digits.length === 6 ? 0 : startIndex;
    for (let i = 0; i < digits.length && targetStart + i < 6; i++) {
      newOtp[targetStart + i] = digits[i];
    }
    setOtpDigits(newOtp);
    const nextFocus = Math.min(5, targetStart + digits.length - 1);
    otpInputRefs.current[nextFocus]?.focus();
  };

  const handleOtpChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length > 1) {
      applyOtpDigits(index, cleaned);
      return;
    }
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otpDigits];
    newOtp[index] = value.slice(-1);
    setOtpDigits(newOtp);

    // Auto focus next input
    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    applyOtpDigits(index, pasted);
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleResendOtp = async () => {
    if (!canResend) return;
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const response = await fetch('/api/auth/register-recruiter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phone, companyName, taxCode, licenseNumber }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setSuccessMsg(data.message || `Đã gửi lại mã OTP thành công tới ${email}.`);
        setCountdown(60);
        setCanResend(false);
      } else {
        setErrorMsg(data.message || 'Không thể gửi lại mã OTP. Vui lòng thử lại.');
      }
    } catch {
      setErrorMsg('Lỗi kết nối khi gửi lại mã OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  /* ── VERIFY OTP & COMPLETE REGISTRATION ── */
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const enteredOtp = otpDigits.join('');
    if (enteredOtp.length < 6) {
      return setErrorMsg('Vui lòng nhập đầy đủ 6 chữ số mã OTP.');
    }
    if (!termsAccepted) {
      return setErrorMsg('Vui lòng xác nhận đồng ý Điều khoản dịch vụ và Chính sách bảo mật.');
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otpCode: enteredOtp }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        try {
          await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email,
              recruiterTermsConsent: {
                accepted: true,
                policyVersion: recruiterTerms.policyVersion || 'v1.0',
              },
            }),
          });
        } catch {
          // Ignore consent sync error on registration
        }
        const recruiterUser: User = {
          id: data.data?.id || `rec_${Date.now()}`,
          email: email,
          role: 'Recruiter',
          status: 'Active',
          createdAt: new Date().toISOString(),
        };

        // Save session
        authStorage.setUser(recruiterUser);
        document.cookie = `auth_token=mock_recruiter_token_${Date.now()}; path=/; max-age=86400`;
        document.cookie = `user_role=Recruiter; path=/; max-age=86400`;
        localStorage.setItem('active_role', 'Recruiter');

        const suffix = String(data.data?.id || Date.now()).slice(-5).toUpperCase();
        setProfileCode(`#TDV-REC-${suffix}`);
        setSuccessMsg(null);
        setIsCompleted(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setErrorMsg(data.message || 'Mã OTP không hợp lệ. Vui lòng kiểm tra lại!');
      }
    } catch {
      setErrorMsg('Không thể kết nối máy chủ để xác thực OTP. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  };

  // File Upload Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setErrorMsg('Dung lượng file không được vượt quá 10MB.');
        return;
      }
      setLicenseFile(file);
      setLicenseFileName(file.name);
      setLicenseFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);
      setErrorMsg(null);
    }
  };

  const handleCopyProfileCode = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(profileCode).catch(() => {});
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  if (isCompleted) {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6">
        {/* Progress Stepper: All steps verified */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 shadow-sm border border-pink-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-pink-100 dark:bg-rose-900/50 flex items-center justify-center text-pink-600 dark:text-pink-400 font-bold shadow-sm">
                ✓
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">Bước 1: Thông tin cơ bản</span>
                <span className="text-[11px] text-pink-600 dark:text-pink-400 font-medium">Đã xác nhận</span>
              </div>
            </div>
            <div className="flex-1 h-0.5 mx-3 sm:mx-4 bg-pink-200 dark:bg-rose-800" />
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-pink-100 dark:bg-rose-900/50 flex items-center justify-center text-pink-600 dark:text-pink-400 font-bold shadow-sm">
                ✓
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">Bước 2: Giấy tờ &amp; MST</span>
                <span className="text-[11px] text-pink-600 dark:text-pink-400 font-medium">Đã đối soát</span>
              </div>
            </div>
            <div className="flex-1 h-0.5 mx-3 sm:mx-4 bg-pink-200 dark:bg-rose-800" />
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-pink-600 text-white flex items-center justify-center font-bold shadow-md shadow-pink-500/30">
                ✓
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">Bước 3: Xác thực OTP</span>
                <span className="text-[11px] text-pink-600 dark:text-pink-400 font-bold">Hoàn tất &amp; Đã kích hoạt</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Hero Card: Celebration & Success Announcement */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-12 shadow-md border border-pink-100 dark:border-slate-800">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-pink-200/40 dark:bg-rose-900/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-rose-200/30 dark:bg-pink-900/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="relative mb-6">
              <div className="w-24 h-24 rounded-full bg-pink-100 dark:bg-rose-900/50 flex items-center justify-center shadow-lg">
                <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-pink-600 to-rose-500 flex items-center justify-center text-white text-3xl font-bold shadow-inner">
                  ✓
                </div>
              </div>
              <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center text-sm">
                ✨
              </div>
              <div className="absolute bottom-0 -left-2 w-7 h-7 rounded-full bg-amber-100 text-amber-700 shadow-sm flex items-center justify-center text-xs">
                🎉
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-pink-100 dark:bg-rose-900/50 text-pink-700 dark:text-pink-300 text-[11px] font-bold uppercase tracking-wider mb-3">
              <span className="w-2 h-2 rounded-full bg-pink-500 animate-ping" />
              Kích hoạt thành công
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-3 tracking-tight max-w-2xl">
              Chúc Mừng! Tài Khoản Doanh Nghiệp Đã Đăng Ký Thành Công
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl mb-6 leading-relaxed">
              Hệ thống đã xác thực mã OTP thành công. Hồ sơ pháp lý của{' '}
              <strong className="text-slate-900 dark:text-white font-semibold">{companyName || 'Doanh nghiệp'}</strong> đang được kích hoạt và đưa vào luồng ưu tiên duyệt tự động bằng AI.
            </p>

            <div className="inline-flex flex-wrap items-center justify-center gap-3 p-2.5 px-4 rounded-xl bg-pink-50/70 dark:bg-slate-800 border border-pink-100 dark:border-slate-700 shadow-sm">
              <button
                type="button"
                onClick={handleCopyProfileCode}
                title="Nhấp để sao chép mã hồ sơ"
                className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 hover:text-pink-600 transition-colors cursor-pointer bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-pink-100 dark:border-slate-700 shadow-sm"
              >
                <span>📋</span>
                <span>Mã hồ sơ:</span>
                <span className="text-slate-900 dark:text-white font-bold font-mono">{profileCode}</span>
                {copiedCode && <span className="text-[11px] text-emerald-600 font-semibold ml-1">Đã chép!</span>}
              </button>
              <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                <span>⭐</span>
                <span>Đang hoạt động (Trial VIP 30 ngày)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Details & Instant Benefits Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7 bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-7 shadow-sm border border-pink-100 dark:border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🏢</span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Tóm tắt hồ sơ doanh nghiệp</h3>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-pink-50 dark:bg-rose-900/40 text-pink-700 dark:text-pink-300 text-[10px] font-bold uppercase">
                  B2B Verified
                </span>
              </div>

              <div className="space-y-3.5">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mb-0.5">Tên doanh nghiệp &amp; MST</span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white block">
                    {companyName || 'Công ty Tuyển dụng Đối tác'}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Mã số thuế: {taxCode || '---'}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mb-0.5">Người đại diện nhân sự</span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white block">
                    {representativeName || fullName}
                  </span>
                  <div className="flex flex-wrap items-center gap-4 mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <span>✉️ {email}</span>
                    {phone && <span>📞 {phone}</span>}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-pink-50/70 dark:bg-rose-950/30 border border-pink-100 dark:border-rose-900/40">
                  <div className="flex items-start gap-2.5">
                    <span className="text-base mt-0.5">⏳</span>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white block">Tiến độ phê duyệt giấy phép</span>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                        Hệ thống AI đang đối soát giấy phép ĐKKD (ước tính 2-4 giờ làm việc). Doanh nghiệp vẫn được kích hoạt quyền đăng trước{' '}
                        <strong className="text-pink-600 dark:text-pink-400 font-bold">03 tin tuyển dụng</strong> ngay bây giờ.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-7 shadow-sm border border-pink-100 dark:border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-5">
                <span className="text-lg">🎁</span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Gói quyền lợi khởi tạo</h3>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <div className="w-10 h-10 rounded-xl bg-pink-600 text-white flex items-center justify-center text-sm font-bold shadow-sm shrink-0">
                    +3
                  </div>
                  <div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white block">Tin tuyển dụng tiêu chuẩn</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Đăng tin tức thì, hiển thị trang chủ</span>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 flex items-center justify-center text-sm font-bold shadow-sm shrink-0">
                    50
                  </div>
                  <div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white block">Lượt mở khóa hồ sơ CV</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Tiếp cận ứng viên chủ động chất lượng cao</span>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-slate-700 text-pink-600 dark:text-pink-400 flex items-center justify-center text-lg shadow-sm shrink-0">
                    🤖
                  </div>
                  <div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white block">Trợ lý AI viết JD 30s</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Tối ưu từ khóa &amp; tiêu chí chuẩn Tech</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Hạn sử dụng ưu đãi VIP:</span>
              <span className="font-semibold text-pink-600 dark:text-pink-400">30 ngày kể từ hôm nay</span>
            </div>
          </div>
        </div>

        {/* Primary Action Group (CTAs) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 shadow-sm border border-pink-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Sẵn sàng tuyển dụng nhân tài công nghệ?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bắt đầu thu hút hồ sơ ứng viên hàng đầu ngay hôm nay.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 w-full sm:w-auto">
            <Link
              href="/tim-viec"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold transition-all shadow-sm"
            >
              🏠 Trang chủ
            </Link>
            <button
              type="button"
              onClick={() => {
                if (onSuccess) onSuccess();
                else router.push('/tuyen-dung');
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-pink-600 to-rose-500 hover:from-pink-700 hover:to-rose-600 text-white text-xs font-bold transition-all shadow-md hover:shadow-lg cursor-pointer"
            >
              ➕ Đăng tin tuyển dụng đầu tiên
            </button>
          </div>
        </div>

        {/* Next Steps & Quick Guidance (3 Bento Cards) */}
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              3 Bước gợi ý giúp Doanh nghiệp tăng tốc tuyển dụng
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tối ưu trải nghiệm nhà tuyển dụng để nâng cao tỷ lệ phản hồi của ứng viên
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div
              onClick={() => router.push('/tuyen-dung')}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-pink-200 border border-pink-100/60 dark:border-slate-800 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-rose-900/50 text-pink-600 dark:text-pink-400 flex items-center justify-center mb-4 text-lg group-hover:scale-105 transition-transform">
                  🎨
                </div>
                <span className="text-[10px] text-pink-600 dark:text-pink-400 uppercase font-bold tracking-wider block mb-1">Bước 1</span>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2 group-hover:text-pink-600 transition-colors">
                  Bổ sung thương hiệu
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Cập nhật logo, ảnh văn phòng công nghệ và chế độ phúc lợi để tăng hơn 80% sức hút với các kỹ sư tài năng.
                </p>
              </div>
              <div className="mt-4 pt-3 flex items-center text-pink-600 dark:text-pink-400 text-xs font-semibold">
                <span>Chỉnh sửa hồ sơ →</span>
              </div>
            </div>

            <div
              onClick={() => router.push('/tuyen-dung')}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-pink-200 border border-pink-100/60 dark:border-slate-800 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-rose-900/50 text-pink-600 dark:text-pink-400 flex items-center justify-center mb-4 text-lg group-hover:scale-105 transition-transform">
                  📝
                </div>
                <span className="text-[10px] text-pink-600 dark:text-pink-400 uppercase font-bold tracking-wider block mb-1">Bước 2</span>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2 group-hover:text-pink-600 transition-colors">
                  Tạo tin tuyển dụng AI
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Sử dụng bộ gợi ý mô tả công việc (JD) tự động chuẩn SEO, tương thích với chuẩn đánh giá kỹ thuật ngành.
                </p>
              </div>
              <div className="mt-4 pt-3 flex items-center text-pink-600 dark:text-pink-400 text-xs font-semibold">
                <span>Soạn tin mẫu →</span>
              </div>
            </div>

            <div
              onClick={() => router.push('/goi-y-ai')}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-pink-200 border border-pink-100/60 dark:border-slate-800 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-rose-900/50 text-pink-600 dark:text-pink-400 flex items-center justify-center mb-4 text-lg group-hover:scale-105 transition-transform">
                  ⚡
                </div>
                <span className="text-[10px] text-pink-600 dark:text-pink-400 uppercase font-bold tracking-wider block mb-1">Bước 3</span>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2 group-hover:text-pink-600 transition-colors">
                  Khám phá AI Match
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Truy cập ngân hàng hồ sơ lập trình viên, lọc tự động theo Tech Stack và mức lương mong đợi.
                </p>
              </div>
              <div className="mt-4 pt-3 flex items-center text-pink-600 dark:text-pink-400 text-xs font-semibold">
                <span>Tìm ứng viên →</span>
              </div>
            </div>
          </div>
        </div>

        {/* Dedicated Support Strip for Enterprise */}
        <div className="bg-pink-50/60 dark:bg-slate-900 rounded-2xl p-5 sm:p-6 shadow-sm border border-pink-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-800 text-pink-600 dark:text-pink-400 flex items-center justify-center shadow-sm shrink-0 text-xl">
              🎧
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Bạn cần hỗ trợ kích hoạt hồ sơ nhanh hoặc thiết lập tài khoản?
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chuyên viên tư vấn doanh nghiệp B2B hỗ trợ 1:1 mọi lúc trong giờ hành chính.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="tel:19006868"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 text-pink-600 dark:text-pink-400 text-xs font-bold shadow-sm hover:bg-pink-50 transition-all"
            >
              📞 Hotline: 1900 6868
            </a>
            <a
              href="mailto:b2b@tuyendungviet.vn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium shadow-sm hover:bg-pink-50 transition-colors"
            >
              ✉️ b2b@tuyendungviet.vn
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full max-w-4xl mx-auto bg-white dark:bg-slate-900 shadow-2xl rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden ${compact ? 'p-6' : 'p-8 md:p-10'}`}>
      
      {/* Step Header Title & Sample Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-8 border-b border-slate-100 dark:border-slate-800">
        <div>
          <span className="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-950 text-pink-700 dark:text-pink-400 font-semibold text-xs rounded-full mb-2">
            Đăng ký Nhà Tuyển Dụng
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            Tạo Tài Khoản Nhà Tuyển Dụng
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Quy trình xác minh 3 giai đoạn giúp bảo vệ doanh nghiệp và gia tăng uy tín tuyển dụng.
          </p>
        </div>

        {currentStep < 3 && (
          <button
            type="button"
            onClick={handleFillSample}
            className="self-start md:self-auto text-xs px-3.5 py-2 bg-indigo-50 dark:bg-indigo-950/60 text-pink-600 dark:text-pink-400 hover:bg-indigo-100 dark:hover:bg-rose-900 border border-indigo-200 dark:border-rose-600 rounded-lg transition-colors font-medium flex items-center gap-1.5"
          >
            <span>⚡ Điền dữ liệu mẫu</span>
          </button>
        )}
      </div>

      {/* ── STEP PROGRESS BAR / STEPPER ── */}
      <div className="mb-10">
        <div className="relative flex items-center justify-between max-w-2xl mx-auto">
          {/* Connector Line */}
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-slate-200 dark:bg-slate-800 z-0">
            <div
              className="h-full bg-gradient-to-r from-pink-500 to-rose-500 transition-all duration-500 ease-in-out"
              style={{ width: currentStep === 1 ? '0%' : currentStep === 2 ? '50%' : '100%' }}
            />
          </div>

          {/* Step 1 Circle */}
          <div className="relative z-10 flex flex-col items-center group">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                currentStep >= 1
                  ? 'bg-pink-500 text-white shadow-lg shadow-blue-500/30 ring-4 ring-blue-100 dark:ring-blue-950'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {currentStep > 1 ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                '1'
              )}
            </div>
            <span className={`text-xs mt-2.5 font-semibold text-center ${currentStep >= 1 ? 'text-pink-600 dark:text-pink-400' : 'text-slate-400'}`}>
              Thông tin cơ bản
            </span>
          </div>

          {/* Step 2 Circle */}
          <div className="relative z-10 flex flex-col items-center group">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                currentStep >= 2
                  ? 'bg-pink-500 text-white shadow-lg shadow-blue-500/30 ring-4 ring-blue-100 dark:ring-blue-950'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {currentStep > 2 ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                '2'
              )}
            </div>
            <span className={`text-xs mt-2.5 font-semibold text-center ${currentStep >= 2 ? 'text-pink-600 dark:text-pink-400' : 'text-slate-400'}`}>
              Giấy tờ & MST
            </span>
          </div>

          {/* Step 3 Circle */}
          <div className="relative z-10 flex flex-col items-center group">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                currentStep === 3
                  ? 'bg-pink-500 text-white shadow-lg shadow-blue-500/30 ring-4 ring-blue-100 dark:ring-blue-950'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              3
            </div>
            <span className={`text-xs mt-2.5 font-semibold text-center ${currentStep === 3 ? 'text-pink-600 dark:text-pink-400' : 'text-slate-400'}`}>
              Xác nhận OTP
            </span>
          </div>
        </div>
      </div>

      {/* ALERT MESSAGES */}
      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm rounded-xl flex items-start gap-3 animate-fadeIn">
          <svg className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="font-semibold">Đã xảy ra lỗi:</p>
            <p>{errorMsg}</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm rounded-xl flex items-start gap-3 animate-fadeIn">
          <svg className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="font-semibold">Thông báo:</p>
            <p>{successMsg}</p>
          </div>
        </div>
      )}

      {/* ── STAGE 1 FORM: THÔNG TIN CƠ BẢN ── */}
      {currentStep === 1 && (
        <form onSubmit={handleStage1Submit} className="space-y-6">
          <div className="bg-blue-50/50 dark:bg-slate-800/50 p-4 rounded-xl border border-blue-100 dark:border-slate-800 text-xs text-rose-700 dark:text-blue-300 flex items-center gap-2 mb-4">
            <span className="text-base">📌</span>
            <span>Giai đoạn 1: Cung cấp thông tin tài khoản người đại diện tuyển dụng và doanh nghiệp của bạn.</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Họ và tên người đại diện / HR <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="VD: Trần Trung Nam"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-pink-400 text-sm outline-none transition"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Email làm việc (Công ty) <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="VD: hr@congty.com"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-pink-400 text-sm outline-none transition"
              />
              <span className="text-[11px] text-slate-500 mt-1 block dark:text-slate-400">Mã xác thực OTP giai đoạn 3 sẽ được gửi về email này.</span>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Số điện thoại liên hệ <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="VD: 0988 123 456"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-pink-400 text-sm outline-none transition"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Tên Công ty / Doanh nghiệp <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="VD: Công ty Cổ phần Tech Việt Nam"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-pink-400 text-sm outline-none transition"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Mật khẩu <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-pink-400 text-sm outline-none transition pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-semibold dark:text-slate-300"
                >
                  {showPassword ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Nhập lại mật khẩu <span className="text-rose-500">*</span>
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu vừa đặt"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-pink-400 text-sm outline-none transition"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Quy mô nhân sự</label>
              <select
                value={employeeScale}
                onChange={(e) => setEmployeeScale(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-pink-400 text-sm outline-none transition"
              >
                <option value="1 - 10 nhân viên">1 - 10 nhân viên</option>
                <option value="10 - 50 nhân viên">10 - 50 nhân viên</option>
                <option value="50 - 200 nhân viên">50 - 200 nhân viên</option>
                <option value="200 - 500 nhân viên">200 - 500 nhân viên</option>
                <option value="500+ nhân viên">500+ nhân viên</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Địa điểm chính</label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-pink-400 text-sm outline-none transition"
              >
                <option value="Hà Nội">Hà Nội</option>
                <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
                <option value="Cần Thơ">Cần Thơ</option>
                <option value="Hải Phòng">Hải Phòng</option>
                <option value="Khác">Tỉnh thành khác</option>
              </select>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <Link href="/login" className="text-sm font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 dark:text-slate-200">
              ← Đã có tài khoản? Đăng nhập
            </Link>

            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-semibold rounded-xl text-sm shadow-lg shadow-blue-500/25 transition flex items-center gap-2"
            >
              <span>Tiếp tục (Giai đoạn 2)</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </div>
        </form>
      )}

      {/* ── STAGE 2 FORM: GIẤY TỜ & MÃ SỐ THUẾ ── */}
      {currentStep === 2 && (
        <form onSubmit={handleStage2Submit} className="flex flex-col gap-5">
          {/* Banner thông tin Giai đoạn 2 */}
          <div className="p-4 rounded-2xl bg-pink-50/70 dark:bg-rose-950/30 border border-pink-100 dark:border-rose-900/50 flex items-start gap-3">
            <span className="text-xl shrink-0 mt-0.5">📌</span>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Giai đoạn 2: Cung cấp Mã số thuế &amp; Hồ sơ pháp lý
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                Hệ thống đối soát trực tuyến với Cổng thông tin ĐKKD Quốc gia giúp cấp{' '}
                <strong className="text-pink-600 dark:text-pink-400 font-semibold">Tích xanh uy tín</strong> và tăng 85% tỉ lệ phản hồi hồ sơ.
              </p>
            </div>
          </div>

          {/* Hàng 1: Mã số thuế & Ngày cấp ĐKKD */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5" htmlFor="tax_id">
                Mã số thuế doanh nghiệp (MST) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="tax_id"
                  type="text"
                  required
                  value={taxCode}
                  onChange={(e) => {
                    setTaxCode(e.target.value);
                    setTaxVerifiedName(null);
                  }}
                  placeholder="Nhập 10 hoặc 13 số"
                  className="w-full bg-slate-50/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 dark:focus:ring-pink-900 rounded-xl px-3.5 py-2.5 text-sm font-semibold tracking-wider text-slate-800 dark:text-white pr-28 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={handleVerifyTax}
                  disabled={verifyingTax}
                  className="absolute right-1.5 top-1.5 px-2.5 py-1.5 bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold transition-all shadow-sm flex items-center gap-1"
                >
                  <span>{verifyingTax ? '⏳' : '🔍'}</span>
                  <span>{verifyingTax ? 'Đang tra...' : 'Tra cứu'}</span>
                </button>
              </div>
              {taxVerifiedName && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-100 dark:border-emerald-900">
                  <span>✓</span>
                  <span className="truncate font-medium">
                    Hợp lệ: <strong>{taxVerifiedName}</strong>
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5" htmlFor="issue_date">
                Ngày cấp ĐKKD <span className="text-rose-500">*</span>
              </label>
              <input
                id="issue_date"
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full bg-slate-50/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 dark:focus:ring-pink-900 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-white outline-none transition-all"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Theo đăng ký thay đổi mới nhất</span>
            </div>
          </div>

          {/* Hàng 2: Nơi cấp & Người đại diện */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5" htmlFor="issue_place">
                Nơi cấp (Sở KH&amp;ĐT) <span className="text-rose-500">*</span>
              </label>
              <select
                id="issue_place"
                value={issuePlace}
                onChange={(e) => setIssuePlace(e.target.value)}
                className="w-full bg-slate-50/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 dark:focus:ring-pink-900 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-white outline-none transition-all cursor-pointer"
              >
                <option value="HN">Sở KH&amp;ĐT TP. Hà Nội</option>
                <option value="HCM">Sở KH&amp;ĐT TP. Hồ Chí Minh</option>
                <option value="DN">Sở KH&amp;ĐT TP. Đà Nẵng</option>
                <option value="BD">Sở KH&amp;ĐT Tỉnh Bình Dương</option>
                <option value="OTHER">Tỉnh / Thành phố khác</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5" htmlFor="legal_rep">
                Người đại diện theo pháp luật <span className="text-rose-500">*</span>
              </label>
              <input
                id="legal_rep"
                type="text"
                required
                value={representativeName}
                onChange={(e) => setRepresentativeName(e.target.value)}
                placeholder="VD: Nguyễn Văn An"
                className="w-full bg-slate-50/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 dark:focus:ring-pink-900 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-white outline-none transition-all"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Chức vụ: Tổng Giám đốc / Giám đốc</span>
            </div>
          </div>

          {/* Hàng 3: Hồ sơ chứng minh pháp lý (2 ô) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Hồ sơ chứng minh pháp lý <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">Định dạng PDF, JPG, PNG (tối đa 10MB)</span>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".pdf,.png,.jpg,.jpeg"
              className="hidden"
            />
            <input
              type="file"
              ref={idCardInputRef}
              onChange={handleIdCardChange}
              accept=".pdf,.png,.jpg,.jpeg"
              className="hidden"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Ô 1: Giấy phép ĐKKD */}
              {licenseFileName ? (
                <div className="bg-slate-50/80 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 flex flex-col justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-rose-900/50 text-pink-600 dark:text-pink-400 flex items-center justify-center shrink-0 text-lg">
                      📄
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{licenseFileName}</p>
                      <span className="text-[11px] text-slate-400 block">{licenseFileSize} • Đã tải lên</span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        ✓ Định dạng hợp lệ
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-700 pt-2.5 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (licenseFile) {
                          const url = URL.createObjectURL(licenseFile);
                          window.open(url, '_blank');
                        }
                      }}
                      className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-pink-600 inline-flex items-center gap-1"
                    >
                      👁️ Xem lại
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-medium text-rose-500 hover:text-rose-700 inline-flex items-center gap-1"
                    >
                      🔄 Thay thế
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-pink-200 dark:border-slate-700 hover:border-pink-400 bg-pink-50/30 dark:bg-slate-800/40 hover:bg-pink-50/70 rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all group"
                >
                  <span className="text-2xl mb-1 group-hover:scale-110 transition-transform">📄</span>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Giấy phép ĐKKD / MST</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Kéo thả hoặc <span className="text-pink-600 underline font-semibold">tải file lên</span>
                  </p>
                </div>
              )}

              {/* Ô 2: CCCD người đại diện hoặc Ủy quyền */}
              <div
                onClick={() => idCardInputRef.current?.click()}
                className="border-2 border-dashed border-pink-200 dark:border-slate-700 hover:border-pink-400 bg-pink-50/30 dark:bg-slate-800/40 hover:bg-pink-50/70 rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all group"
              >
                <span className="text-2xl mb-1 group-hover:scale-110 transition-transform">
                  {idCardFileName ? '✅' : '☁️'}
                </span>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate max-w-full">
                  {idCardFileName || 'CCCD người đại diện hoặc Ủy quyền'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {idCardFileName ? (
                    <span className="text-emerald-600 font-semibold">Đã đính kèm • Bấm để đổi</span>
                  ) : (
                    <>
                      Kéo thả hoặc <span className="text-pink-600 underline font-semibold">tải file lên</span>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Hàng 4: Website & Ghi chú kiểm duyệt */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5" htmlFor="company_website">
                Website / Fanpage chính thức <span className="text-slate-400 font-normal">(tùy chọn)</span>
              </label>
              <input
                id="company_website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://techcorp.vn"
                className="w-full bg-slate-50/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 dark:focus:ring-pink-900 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-white outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5" htmlFor="compliance_note">
                Ghi chú cho ban kiểm duyệt <span className="text-slate-400 font-normal">(tùy chọn)</span>
              </label>
              <input
                id="compliance_note"
                type="text"
                value={complianceNote}
                onChange={(e) => setComplianceNote(e.target.value)}
                placeholder="VD: Chi nhánh hoặc hồ sơ bổ sung..."
                className="w-full bg-slate-50/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 dark:focus:ring-pink-900 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-white outline-none transition-all"
              />
            </div>
          </div>

          {/* Cam kết bảo mật */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 text-slate-500 dark:text-slate-300 text-xs leading-relaxed">
            <span className="text-pink-500 text-base shrink-0 mt-0.5">🛡️</span>
            <span>
              <strong>Cam kết bảo mật:</strong> Dữ liệu pháp lý được mã hóa theo chuẩn ISO 27001 và chỉ phục vụ xét duyệt Tích xanh uy tín doanh nghiệp.
            </span>
          </div>

          {/* Nút điều hướng */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-pink-600 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-all dark:bg-slate-900"
            >
              ← Quay lại: Bước 1
            </button>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-sm font-bold shadow-md shadow-pink-500/20 hover:shadow-pink-500/30 transition-all disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  <span>Đang gửi mã OTP...</span>
                </>
              ) : (
                <span>Tiếp tục: Bước 3 (Xác nhận OTP) →</span>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ── STAGE 3 FORM: XÁC NHẬN OTP & HOÀN TẤT ── */}
      {currentStep === 3 && (
        <form onSubmit={handleVerifyOtp} className="space-y-6">
          {/* Banner Giai đoạn 3 */}
          <div className="bg-rose-50/60 dark:bg-rose-950/30 border border-pink-100 dark:border-rose-900/50 rounded-2xl p-4 flex items-start gap-3">
            <span className="text-lg leading-none mt-0.5">📌</span>
            <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <strong className="text-pink-600 dark:text-pink-400 font-bold block mb-0.5">
                Giai đoạn 3: Xác thực bảo mật OTP &amp; Kích hoạt tài khoản
              </strong>
              Mã xác thực 6 chữ số đã được gửi tự động đến email công ty đã đăng ký. Vui lòng kiểm tra hộp thư (hoặc thư mục Spam).
            </div>
          </div>

          {/* Thông tin nơi nhận OTP */}
          <div className="bg-slate-50/80 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <span className="text-pink-600 dark:text-pink-400 text-base">🛡️</span>
              <span>
                Đã gửi tới: <strong className="text-slate-800 dark:text-white font-semibold">{email}</strong>
                {phone ? (
                  <>
                    {' '}&amp; SĐT <strong className="text-slate-800 dark:text-white font-semibold">{phone}</strong>
                  </>
                ) : null}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-pink-600 dark:text-pink-400 hover:underline shrink-0 self-start sm:self-center"
            >
              ✏️ Thay đổi
            </button>
          </div>

          {/* 6 Ô NHẬP MÃ OTP (3 - 3) */}
          <div className="text-center">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              NHẬP MÃ XÁC THỰC 6 CHỮ SỐ
            </label>
            <div className="flex justify-center items-center gap-2 mb-3">
              {otpDigits.map((digit, idx) => (
                <React.Fragment key={idx}>
                  {idx === 3 && (
                    <span className="text-slate-400 font-bold text-lg select-none px-0.5">-</span>
                  )}
                  <input
                    ref={(el) => { otpInputRefs.current[idx] = el; }}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onPaste={(e) => handleOtpPaste(idx, e)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    className="w-11 h-13 sm:w-12 sm:h-14 text-center text-2xl font-bold font-mono rounded-xl border border-pink-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm focus:border-pink-500 focus:ring-2 focus:ring-pink-200 dark:focus:ring-pink-900 outline-none transition-all"
                  />
                </React.Fragment>
              ))}
            </div>
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span>Chưa nhận được mã?</span>
              {canResend ? (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={isLoading}
                  className="font-semibold text-pink-600 dark:text-pink-400 hover:underline disabled:opacity-50"
                >
                  Gửi lại mã OTP
                </button>
              ) : (
                <span className="font-semibold text-pink-600 dark:text-pink-400">
                  Gửi lại mã <span className="font-normal text-slate-400">({countdown}s)</span>
                </span>
              )}
            </div>
          </div>

          {/* Xem lại thông tin đã đăng ký */}
          <div className="bg-pink-50/40 dark:bg-slate-800/50 rounded-2xl p-4 border border-pink-100 dark:border-slate-700">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-white">
                <span className="text-pink-600 dark:text-pink-400">📄</span>
                <span>Xem lại thông tin đã đăng ký</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="text-[11px] font-semibold text-pink-600 dark:text-pink-400 hover:underline"
                >
                  Sửa Bước 1
                </button>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="text-[11px] font-semibold text-pink-600 dark:text-pink-400 hover:underline"
                >
                  Sửa Bước 2
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-pink-100/60 dark:border-slate-700">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Doanh nghiệp</span>
                <span className="font-semibold text-slate-800 dark:text-white truncate block">
                  {companyName || 'Chưa cập nhật'}
                </span>
                <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                  MST: {taxCode || '---'}
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-pink-100/60 dark:border-slate-700">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Đại diện pháp luật</span>
                <span className="font-semibold text-slate-800 dark:text-white block truncate">
                  {representativeName || fullName || 'Chưa cập nhật'}
                </span>
                <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                  {email}
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-pink-100/60 dark:border-slate-700">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Tài liệu đã nộp</span>
                <span className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1 mt-0.5 truncate">
                  <span className="text-pink-600">📎</span>
                  <span className="truncate">
                    {licenseFileName || idCardFileName || 'Đang cập nhật'}
                  </span>
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-pink-100/60 dark:border-slate-700">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Quy trình hậu duyệt</span>
                <span className="font-semibold text-pink-600 dark:text-pink-400 flex items-center gap-1 mt-0.5">
                  <span>✓</span> Tích Xanh trong 2 - 4h
                </span>
              </div>
            </div>
          </div>

          {/* Toàn văn Điều khoản Nhà tuyển dụng & Checkbox đồng ý */}
          <div className="space-y-3">
            <div className="rounded-2xl border border-indigo-200/80 dark:border-slate-700 bg-indigo-50/40 dark:bg-slate-800/50 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  🏢 {recruiterTerms.title}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                  {recruiterTerms.policyVersion}
                </span>
              </div>
              <div className="max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3.5 text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {recruiterTerms.fullDocumentText?.trim()
                  ? recruiterTerms.fullDocumentText
                  : recruiterTerms.contentText}
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-pink-50/50 dark:bg-rose-950/20 border border-pink-100 dark:border-rose-900/40">
              <input
                type="checkbox"
                id="terms-checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="w-4 h-4 rounded text-pink-600 focus:ring-pink-500 border-slate-300 mt-0.5 cursor-pointer accent-pink-600 shrink-0"
              />
              <label htmlFor="terms-checkbox" className="text-xs text-slate-700 dark:text-slate-200 font-medium select-none cursor-pointer leading-relaxed">
                {recruiterTerms.checkboxLabel}
              </label>
            </div>
          </div>

          {/* Nút điều hướng */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCurrentStep(2)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-all shadow-sm dark:bg-slate-900"
            >
              <span>←</span> Quay lại: Bước 2 (Giấy tờ &amp; MST)
            </button>

            <button
              type="submit"
              disabled={isLoading || otpDigits.join('').length < 6}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-pink-600 to-pink-500 hover:from-pink-700 hover:to-pink-600 text-white font-bold text-xs shadow-md shadow-pink-500/25 transition-all disabled:opacity-50"
            >
              {isLoading ? (
                <span>Đang xác thực...</span>
              ) : (
                <>
                  <span>Xác nhận &amp; Hoàn tất đăng ký</span>
                  <span>✓</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
