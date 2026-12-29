'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { authStorage } from '@/core/storage/auth.storage';
import { User } from '@/types/common';

type Tab = 'login' | 'register' | 'forgot';
type RegisterRole = 'Candidate' | 'Recruiter';

function LoginContent() {
  const router = useRouter();
  const { login, isLoading } = useAuth();
  const searchParams = useSearchParams();

  const [tab, setTab] = useState<Tab>('login');
  const [portal, setPortal] = useState<'user' | 'admin'>('user');

  useEffect(() => {
    const tabParam = searchParams?.get('tab');
    if (tabParam === 'register') setTab('register');
    if (tabParam === 'forgot') setTab('forgot');

    const portalParam = searchParams?.get('portal');
    const fromParam = searchParams?.get('from');
    if (
      portalParam === 'admin' ||
      (fromParam && (
        fromParam.startsWith('/dashboard') ||
        fromParam.startsWith('/users') ||
        fromParam.startsWith('/companies') ||
        fromParam.startsWith('/admin-jobs') ||
        fromParam.startsWith('/admin-chatbox') ||
        fromParam.startsWith('/contacts')
      ))
    ) {
      setPortal('admin');
    }
  }, [searchParams]);

  // Login state
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [allowRememberMe, setAllowRememberMe] = useState<boolean>(true);
  const [sessionTimeoutMins, setSessionTimeoutMins] = useState<number>(30);
  const [error, setError] = useState<string | null>(null);
  const [loginSuccess, setLoginSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/governance')
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data?.sessionSecurity) {
          const sec = json.data.sessionSecurity;
          const allowed = Boolean(sec.enableRememberMe ?? true);
          setAllowRememberMe(allowed);
          if (!allowed) setRememberMe(false);
          setSessionTimeoutMins(Number(sec.sessionTimeoutMinutes ?? 30));
        }
      })
      .catch(() => {});
  }, []);

  // OAuth (Google / Facebook) state
  const [oauthModal, setOauthModal] = useState<'google' | 'facebook' | null>(null);
  const [oauthEmail, setOauthEmail] = useState('');
  const [oauthName, setOauthName] = useState('');
  const [oauthRole, setOauthRole] = useState<RegisterRole>('Candidate');
  const [oauthLoading, setOauthLoading] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);

  useEffect(() => {
    const oauthErr = searchParams?.get('oauth_error');
    if (oauthErr) {
      setError(decodeURIComponent(oauthErr));
    }

    const oauthModalParam = searchParams?.get('oauth_modal');
    if (oauthModalParam === 'google' || oauthModalParam === 'facebook') {
      setOauthModal(oauthModalParam);
    }

    const oauthSync = searchParams?.get('oauth_sync');
    if (oauthSync) {
      try {
        const base64 = oauthSync.replace(/-/g, '+').replace(/_/g, '/');
        const jsonStr = decodeURIComponent(
          atob(base64)
            .split('')
            .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
            .join('')
        );
        const parsed = JSON.parse(jsonStr) as {
          user: User;
          redirectTo: string;
          rememberMe?: boolean;
        };
        if (parsed?.user) {
          localStorage.setItem('active_role', parsed.user.role);
          localStorage.setItem('auth_remember_me', parsed.rememberMe === false ? '0' : '1');
          sessionStorage.setItem('auth_tab_active', '1');
          authStorage.setUser(parsed.user);
          window.location.href = parsed.redirectTo || '/tim-viec';
        }
      } catch {
        setError('Không thể đồng bộ phiên đăng nhập mạng xã hội.');
      }
    }
  }, [searchParams]);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regVerifyChannel, setRegVerifyChannel] = useState<'email' | 'phone'>('email');
  const [regStep, setRegStep] = useState<1 | 2>(1);
  const [regOtp, setRegOtp] = useState('');
  const [regVerifyNotice, setRegVerifyNotice] = useState<string | null>(null);
  const [regSandboxOtp, setRegSandboxOtp] = useState<string | null>(null);
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regRole, setRegRole] = useState<RegisterRole>('Candidate');
  const [regError, setRegError] = useState<string | null>(null);
  const [regLoading, setRegLoading] = useState(false);

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [otpCode, setOtpCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [forgotLoading, setForgotLoading] = useState(false);

  /* ── LOGIN VỚI PHÂN QUYỀN TUYỆT ĐỐI ── */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoginSuccess(null);
    if (!email) { setError('Vui lòng nhập Email'); return; }

    const res = await login({ email, password });

    if (res.success && res.data) {
      const userRole = res.data.role;

      // 🛡️ NẾU ĐANG Ở CỔNG QUẢN TRỊ VIÊN (ADMIN PORTAL)
      if (portal === 'admin') {
        if (userRole !== 'Admin') {
          // XÓA PHIÊN NGAY LẬP TỨC ĐỂ TRÁNH RÒ RỈ QUYỀN
          authStorage.clearAuth();
          document.cookie = 'auth_token=; path=/; max-age=0';
          document.cookie = 'user_role=; path=/; max-age=0';
          setError(
            `🚫 TỪ CHỐI TRUY CẬP: Tài khoản [${email}] là tài khoản Người dùng (${userRole}), KHÔNG CÓ QUYỀN đăng nhập vào Giao diện Quản trị viên (Admin). Vui lòng chuyển sang "Cổng Người Dùng"!`
          );
          return;
        }

        // Là Admin hợp lệ -> Cấp quyền vào Dashboard
        const token = `mock_token_${Date.now()}`;

        // Lưu vào localStorage trước
        const effectiveRemember = allowRememberMe && rememberMe;
        localStorage.setItem('active_role', 'Admin');
        localStorage.setItem('auth_remember_me', effectiveRemember ? '1' : '0');
        sessionStorage.setItem('auth_tab_active', '1');
        authStorage.setUser(res.data);


        try {
          // Gọi API server-side để set cookies đảm bảo middleware nhận được
          const sessionRes = await fetch('/api/auth/set-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              role: 'Admin',
              token,
              redirectTo: '/dashboard',
              rememberMe: effectiveRemember,
            }),
          });
          const sessionData = await sessionRes.json();
          if (sessionData.success) {
            window.location.href = sessionData.redirectTo;
            return;
          }
        } catch {
          // Fallback: set cookie client-side nếu API lỗi
        }

        // Fallback client-side cookie
        document.cookie = `admin_auth_token=${token}; path=/; max-age=86400`;
        document.cookie = `admin_user_role=Admin; path=/; max-age=86400`;
        document.cookie = `auth_token=${token}; path=/; max-age=86400`;
        document.cookie = `user_role=Admin; path=/; max-age=86400`;
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 100);
        return;
      }

      // 👤 NẾU ĐANG Ở CỔNG NGƯỜI DÙNG (USER PORTAL: CANDIDATE / RECRUITER)
      if (portal === 'user') {
        if (userRole === 'Admin') {
          // Tài khoản Admin không được phép đăng nhập ở Cổng Người dùng
          authStorage.clearAuth();
          document.cookie = 'auth_token=; path=/; max-age=0';
          document.cookie = 'user_role=; path=/; max-age=0';
          setError(
            `⚠️ PHÁT HIỆN TÀI KHOẢN ADMIN: Tài khoản [${email}] là Quản trị viên. Bạn đang ở Cổng Người Dùng. Vui lòng bấm vào tab "Cổng Quản Trị (Admin)" ở trên để đăng nhập đúng giao diện Quản trị!`
          );
          return;
        }

        // Người dùng hợp lệ (Candidate hoặc Recruiter)
        const userToken = `mock_token_${Date.now()}`;
        const effectiveRemember = allowRememberMe && rememberMe;
        localStorage.setItem('active_role', userRole);
        localStorage.setItem('auth_remember_me', effectiveRemember ? '1' : '0');
        sessionStorage.setItem('auth_tab_active', '1');

        const fromParam = searchParams?.get('from');
        let targetUrl = '/tim-viec';
        let roleLabel = 'Ứng viên (Candidate)';

        if (userRole === 'Recruiter') {
          roleLabel = 'Nhà tuyển dụng (Recruiter)';
          targetUrl = fromParam && fromParam.startsWith('/tuyen-dung') ? fromParam : '/tuyen-dung';
        } else {
          // Candidate TUYỆT ĐỐI không bao giờ được dẫn vào trang admin
          const isForbiddenAdmin = fromParam && (
            fromParam.startsWith('/dashboard') ||
            fromParam.startsWith('/users') ||
            fromParam.startsWith('/companies') ||
            fromParam.startsWith('/admin-jobs') ||
            fromParam.startsWith('/contacts')
          );
          targetUrl = isForbiddenAdmin ? '/tim-viec' : (fromParam || '/tim-viec');
        }


        try {
          // Gọi API server-side để set cookies đảm bảo middleware nhận được
          const sessionRes = await fetch('/api/auth/set-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              role: userRole,
              token: userToken,
              redirectTo: targetUrl,
              rememberMe: effectiveRemember,
            }),
          });
          const sessionData = await sessionRes.json();
          if (sessionData.success) {
            window.location.href = sessionData.redirectTo;
            return;
          }
        } catch {
          // Fallback: set cookie client-side
        }

        // Fallback client-side cookie
        const portalPrefix = userRole === 'Recruiter' ? 'recruiter' : 'candidate';
        document.cookie = `${portalPrefix}_auth_token=${userToken}; path=/; max-age=86400`;
        document.cookie = `${portalPrefix}_user_role=${userRole}; path=/; max-age=86400`;
        document.cookie = `auth_token=${userToken}; path=/; max-age=86400`;
        document.cookie = `user_role=${userRole}; path=/; max-age=86400`;
        setTimeout(() => {
          window.location.href = targetUrl;
        }, 100);
      }
    } else {
      setError(res.message || 'Đăng nhập thất bại');
    }
  };

  /* ── OAUTH GOOGLE / FACEBOOK ── */
  const handleOAuthClick = async (provider: 'google' | 'facebook') => {
    setError(null);
    setOauthError(null);
    const effectiveRemember = allowRememberMe && rememberMe;
    const fromParam = searchParams?.get('from') || '';

    try {
      const checkRes = await fetch(`/api/auth/oauth/${provider}?check=1`);
      const checkData = await checkRes.json();
      if (checkData?.configured) {
        const params = new URLSearchParams({
          rememberMe: effectiveRemember ? '1' : '0',
          role: 'Candidate',
        });
        if (fromParam) params.set('from', fromParam);
        window.location.href = `/api/auth/oauth/${provider}?${params.toString()}`;
        return;
      }
    } catch {
      // Fallback to quick-link modal if check fails
    }

    setOauthEmail(provider === 'google' ? 'candidate@gmail.com' : 'fb.candidate@facebook.com');
    setOauthName(provider === 'google' ? 'Người dùng Google' : 'Người dùng Facebook');
    setOauthRole('Candidate');
    setOauthModal(provider);
  };

  const handleOAuthModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oauthModal) return;
    setOauthError(null);

    if (!oauthEmail.trim() || !oauthEmail.includes('@')) {
      setOauthError('Vui lòng nhập địa chỉ Email hợp lệ.');
      return;
    }

    setOauthLoading(true);
    try {
      const effectiveRemember = allowRememberMe && rememberMe;
      const res = await fetch('/api/auth/oauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: oauthModal,
          email: oauthEmail.trim(),
          name: oauthName.trim() || undefined,
          role: oauthRole,
          rememberMe: effectiveRemember,
          from: searchParams?.get('from'),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        setOauthError(json.message || 'Đăng nhập mạng xã hội thất bại.');
        return;
      }

      const user: User = json.data;
      localStorage.setItem('active_role', user.role);
      localStorage.setItem('auth_remember_me', effectiveRemember ? '1' : '0');
      sessionStorage.setItem('auth_tab_active', '1');
      authStorage.setUser(user);
      window.location.href = json.redirectTo || '/tim-viec';
    } catch {
      setOauthError('Không thể kết nối máy chủ để xác thực tài khoản.');
    } finally {
      setOauthLoading(false);
    }
  };

  /* ── REGISTER ── */
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setLoginSuccess(null);
    setRegVerifyNotice(null);
    setRegSandboxOtp(null);

    if (!regName.trim()) { setRegError('Vui lòng nhập họ tên'); return; }
    if (!regEmail.trim()) { setRegError('Vui lòng nhập Email'); return; }
    if (regEmail.toLowerCase().includes('admin')) {
      setRegError('⚠️ Email chứa từ khóa "admin" là tài khoản quản trị hệ thống. Bạn không thể tự đăng ký email này ở Cổng Ứng viên / Nhà tuyển dụng. Vui lòng sử dụng địa chỉ email cá nhân khác hoặc đăng nhập qua Cổng Quản Trị (Admin)!');
      return;
    }
    if (regVerifyChannel === 'phone') {
      const cleanPhone = regPhone.replace(/\s+/g, '').trim();
      if (!/^(0|\+84)[0-9]{8,10}$/.test(cleanPhone)) {
        setRegError('Vui lòng nhập Số điện thoại hợp lệ (VD: 0912345678) để nhận mã OTP.');
        return;
      }
    }
    if (regPassword.length < 6) { setRegError('Mật khẩu tối thiểu 6 ký tự'); return; }
    if (regPassword !== regConfirm) { setRegError('Mật khẩu xác nhận không khớp'); return; }

    setRegLoading(true);

    try {
      const regRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
          phone: regPhone.trim(),
          password: regPassword,
          role: regRole,
          verifyChannel: regVerifyChannel,
        }),
      });

      const regData = await regRes.json();

      if (!regData.success) {
        setRegError(regData.message || 'Đăng ký tài khoản thất bại.');
        setRegLoading(false);
        return;
      }

      if (regData.requiresVerification) {
        setRegVerifyNotice(regData.message || 'Đã gửi mã OTP xác thực. Vui lòng nhập mã để kích hoạt tài khoản.');
        if (regData.smsOtpDemo) {
          setRegSandboxOtp(String(regData.smsOtpDemo));
        }
        setRegOtp('');
        setRegStep(2);
        setRegLoading(false);
        return;
      }

      const registeredUser: User = regData.data || {
        id: `usr_${Date.now()}`,
        email: regEmail,
        name: regName.trim(),
        role: regRole,
        status: 'Active',
        createdAt: new Date().toISOString(),
      };

      authStorage.setUser(registeredUser);
      localStorage.setItem('active_role', regRole);

      const userToken = `mock_token_${Date.now()}`;
      const fromParam = searchParams?.get('from');
      let targetUrl = fromParam || '/profile?tab=info&onboarding=1';
      let roleLabel = 'Ứng viên (Candidate)';
      if (regRole === 'Recruiter') {
        roleLabel = 'Nhà tuyển dụng (Recruiter)';
        targetUrl = (fromParam && fromParam.startsWith('/tuyen-dung')) ? fromParam : '/tuyen-dung';
      }

      try {
        await fetch('/api/auth/set-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: regRole, token: userToken, redirectTo: targetUrl }),
        });
      } catch {}

      document.cookie = `auth_token=${userToken}; path=/; max-age=86400`;
      document.cookie = `user_role=${regRole}; path=/; max-age=86400`;

      setRegLoading(false);
      setLoginSuccess(`Đăng ký thành công! Đã lưu vào CSDL. Chào mừng ${roleLabel}. Đang chuyển hướng...`);

      setTimeout(() => {
        window.location.href = targetUrl;
      }, 500);
    } catch {
      setRegError('Lỗi kết nối máy chủ khi đăng ký. Vui lòng thử lại sau.');
      setRegLoading(false);
    }
  };

  const handleVerifyRegisterOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    if (!regOtp.trim() || regOtp.trim().length < 6) {
      setRegError('Vui lòng nhập đủ mã OTP 6 chữ số.');
      return;
    }

    setRegLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regEmail.trim(),
          otpCode: regOtp.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        setRegError(json.message || 'Mã OTP không chính xác hoặc đã hết hạn.');
        setRegLoading(false);
        return;
      }

      const verifiedUser: User = {
        id: json.data.id,
        email: json.data.email,
        name: json.data.fullName || json.data.name || regName.trim(),
        role: json.data.role || regRole,
        status: json.data.status || 'Active',
        createdAt: json.data.createdAt || new Date().toISOString(),
      };

      const effectiveRemember = allowRememberMe && rememberMe;
      authStorage.setUser(verifiedUser);
      localStorage.setItem('active_role', verifiedUser.role);
      localStorage.setItem('auth_remember_me', effectiveRemember ? '1' : '0');
      sessionStorage.setItem('auth_tab_active', '1');

      const userToken = `verified_token_${Date.now()}`;
      const fromParam = searchParams?.get('from');
      const targetUrl =
        verifiedUser.role === 'Recruiter'
          ? fromParam && fromParam.startsWith('/tuyen-dung')
            ? fromParam
            : '/tuyen-dung'
          : fromParam || '/profile?tab=info&onboarding=1';

      try {
        await fetch('/api/auth/set-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: verifiedUser.role,
            token: userToken,
            redirectTo: targetUrl,
            rememberMe: effectiveRemember,
          }),
        });
      } catch {}

      document.cookie = `auth_token=${userToken}; path=/; max-age=86400`;
      document.cookie = `user_role=${verifiedUser.role}; path=/; max-age=86400`;

      setRegLoading(false);
      setLoginSuccess('Xác thực tài khoản thành công! Đang chuyển hướng...');
      setTimeout(() => {
        window.location.href = targetUrl;
      }, 400);
    } catch {
      setRegError('Lỗi kết nối máy chủ khi xác thực OTP.');
      setRegLoading(false);
    }
  };

  /* ── FORGOT PASSWORD ── */
  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    if (!forgotEmail.trim()) {
      setForgotError('Vui lòng nhập địa chỉ Email của bạn');
      return;
    }
    setForgotLoading(true);
    setTimeout(() => {
      setForgotLoading(false);
      setForgotStep(2);
      setOtpCode('123456'); // Mã OTP mẫu cho người dùng thử nghiệm
    }, 600);
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    if (!otpCode.trim()) {
      setForgotError('Vui lòng nhập mã OTP xác thực');
      return;
    }
    if (forgotNewPassword.length < 6) {
      setForgotError('Mật khẩu mới phải từ 6 ký tự trở lên');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('Mật khẩu xác nhận không trùng khớp');
      return;
    }

    setForgotLoading(true);
    setTimeout(() => {
      setForgotLoading(false);
      setForgotSuccess('🎉 Đổi mật khẩu thành công! Đang tự động chuyển sang Đăng nhập...');
      setEmail(forgotEmail);
      setPassword(forgotNewPassword);

      setTimeout(() => {
        setTab('login');
        setForgotStep(1);
        setForgotSuccess(null);
      }, 1500);
    }, 800);
  };

  const setTestAccount = (testEmail: string) => {
    setEmail(testEmail);
    setPassword('123456');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_10%_20%,#fff5f7_0%,#ffffff_50%,#fdf2f8_100%)] dark:bg-none dark:bg-slate-950 flex flex-col items-center justify-center p-4 transition-colors">

      {/* Header Back Button */}
      <div className="w-full max-w-md mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 bg-white/80 hover:bg-pink-50 text-slate-700 hover:text-pink-600 text-xs font-bold rounded-2xl backdrop-blur-md border border-pink-200/80 transition-all shadow-xs dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 dark:border-rose-900/60"
        >
          <span>←</span>
          <span>Quay về trang chủ</span>
        </Link>

        <span className="text-xs text-pink-600 dark:text-pink-400 font-bold">Tuyển Dụng Việt</span>
      </div>

      {/* Card */}
      <div className="w-full max-w-md bg-white/90 backdrop-blur-xl rounded-3xl shadow-[0_10px_35px_-5px_rgba(244,114,182,0.2)] dark:shadow-2xl border border-pink-100 overflow-hidden dark:bg-slate-900 dark:border-slate-800">

        {/* Portal Switcher (Phân quyền 2 Cổng riêng biệt) */}
        <div className="p-4 bg-pink-50/50 dark:bg-slate-800/60 border-b border-pink-100/70 dark:border-slate-800">
          <div className="flex bg-pink-100/60 dark:bg-slate-950/70 p-1 rounded-2xl gap-1">
            <button
              type="button"
              id="switch-portal-user"
              onClick={() => {
                setPortal('user');
                setError(null);
                setLoginSuccess(null);
                setEmail('');
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all duration-200 flex items-center justify-center gap-2 tap-press ${
                portal === 'user'
                  ? 'bg-white dark:bg-slate-800 text-pink-600 dark:text-pink-400 shadow-xs scale-[1.02]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span>Cổng Người Dùng</span>
            </button>

            <button
              type="button"
              id="switch-portal-admin"
              onClick={() => {
                setPortal('admin');
                setTab('login');
                setError(null);
                setLoginSuccess(null);
                setEmail('');
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all duration-200 flex items-center justify-center gap-2 tap-press ${
                portal === 'admin'
                  ? 'bg-slate-900 dark:bg-pink-600 text-white shadow-xs scale-[1.02]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span>Cổng Quản Trị (Admin)</span>
            </button>
          </div>
        </div>

        {/* Header brand */}
        <div className="px-8 pt-6 pb-2 text-center space-y-2">
          {portal === 'admin' ? (
            <>
              <div className="pt-1">
                <span className="px-2.5 py-0.5 bg-red-100 text-red-700 border border-red-200 text-[10px] font-black rounded-full uppercase tracking-wider">
                  Khu Vực Hạn Chế
                </span>
              </div>
              <h1 className="text-2xl font-black text-gray-900 pt-1 dark:text-white">
                Xác Thực Quản Trị Viên
              </h1>
              <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed dark:text-slate-400">
                Chỉ dành riêng cho Quản trị viên (Admin) được ủy quyền. Tài khoản người dùng sẽ bị từ chối truy cập.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-black text-slate-900 pt-1 dark:text-white">
                {tab === 'login'
                  ? 'Cổng Người Dùng'
                  : tab === 'register'
                  ? 'Đăng Ký Tài Khoản Mới'
                  : 'Khôi Phục Mật Khẩu'}
              </h1>
              <p className="text-xs text-slate-400">
                Dành cho Ứng viên tìm việc &amp; Doanh nghiệp tuyển dụng
              </p>
            </>
          )}
        </div>

        {/* Tab switcher (Chỉ hiển thị Đăng ký khi ở Cổng Người Dùng) */}
        <div className="px-8 pb-2 pt-2">
          {portal === 'admin' ? (
            <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-center text-xs font-bold text-slate-700 border border-slate-200 flex items-center justify-center gap-2 dark:text-slate-200 dark:border-slate-700">
              <span>Đăng nhập Quản trị viên (Tài khoản nội bộ)</span>
            </div>
          ) : (
            <div className="flex bg-gray-100 dark:bg-slate-800 rounded-2xl p-1 gap-1">
              <button
                id="tab-login"
                type="button"
                onClick={() => { setTab('login'); setError(null); }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
                  tab === 'login'
                    ? 'bg-white dark:bg-slate-900 text-pink-700 dark:text-pink-400 shadow-sm'
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'
                }`}
              >
                Đăng nhập
              </button>
              <button
                id="tab-register"
                type="button"
                onClick={() => { setTab('register'); setRegError(null); }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
                  tab === 'register'
                    ? 'bg-white dark:bg-slate-900 text-pink-700 dark:text-pink-400 shadow-sm'
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'
                }`}
              >
                Đăng ký
              </button>
            </div>
          )}
        </div>

        <div className="px-8 pb-8 pt-4">

          {/* ══════ LOGIN FORM ══════ */}
          {tab === 'login' && (
            <div className="space-y-5">
              {searchParams?.get('notice') === 'apply_required' && (
                <div className="p-4 bg-amber-50 text-amber-900 text-xs rounded-2xl border-2 border-amber-300 space-y-1 shadow-sm">
                  <div className="font-black text-amber-900 text-sm">
                    Yêu cầu đăng nhập để ứng tuyển
                  </div>
                  <p className="leading-relaxed font-semibold">
                    Bạn cần đăng nhập tài khoản Ứng viên để nộp hồ sơ CV. Sau khi đăng nhập thành công, bạn sẽ được tự động chuyển về tiếp tục nộp hồ sơ!
                  </p>
                </div>
              )}

              {loginSuccess && (
                <div className="p-4 bg-emerald-50 text-emerald-900 text-xs rounded-2xl border-2 border-emerald-300 space-y-2 shadow-lg">
                  <div className="font-black text-emerald-900 text-sm">
                    Đăng nhập thành công!
                  </div>
                  <p className="leading-relaxed font-semibold">{loginSuccess}</p>
                  <div className="pt-1">
                    <a
                      href={portal === 'admin' ? '/dashboard' : '/tim-viec'}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs transition-colors shadow-sm"
                    >
                      <span>Bấm vào đây để vào ngay</span>
                      <span>→</span>
                    </a>
                  </div>
                </div>
              )}

              {error && (
                <div className="p-4 bg-red-50 text-red-800 text-xs rounded-2xl border-2 border-red-200 space-y-1 shadow-md animate-pulse">
                  <div className="font-black text-red-900 text-sm">
                    {error.includes('KHÓA') || error.toLowerCase().includes('banned')
                      ? 'Tài khoản đã bị khóa!'
                      : 'Đăng nhập thất bại!'}
                  </div>
                  <p className="leading-relaxed font-medium">{error}</p>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <Input
                  label="Địa chỉ Email"
                  type="email"
                  placeholder="email@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-gray-700 dark:text-slate-200">Mật khẩu</label>
                    <button
                      type="button"
                      onClick={() => {
                        setTab('forgot');
                        setForgotEmail(email);
                        setForgotError(null);
                      }}
                      className="text-xs text-pink-600 hover:underline font-bold"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-pink-400 font-semibold dark:bg-slate-900 dark:border-slate-700"
                    required
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={allowRememberMe ? rememberMe : false}
                      disabled={!allowRememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded accent-pink-600"
                    />
                    <span>Ghi nhớ đăng nhập</span>
                  </label>
                  <span className="text-[11px] text-gray-400 dark:text-slate-500">
                    {allowRememberMe && rememberMe
                      ? `Tự đăng xuất sau ${sessionTimeoutMins} phút rảnh`
                      : 'Tự đăng xuất khi tắt trình duyệt'}
                  </span>
                </div>

                {searchParams?.get('notice') === 'session_expired' && !error && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    Phiên đăng nhập trước đã tự động đăng xuất do hết thời gian chờ hoặc bạn đã tắt chế độ ghi nhớ.
                  </div>
                )}

                <Button type="submit" variant="primary" className="w-full py-3" isLoading={isLoading}>
                  Đăng nhập
                </Button>
              </form>

              {portal === 'user' && (
                <>
                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-gray-200 dark:border-slate-700" />
                    <span className="shrink-0 mx-3 text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500">
                      Hoặc đăng nhập nhanh
                    </span>
                    <div className="flex-grow border-t border-gray-200 dark:border-slate-700" />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      id="btn-login-google"
                      onClick={() => handleOAuthClick('google')}
                      className="flex items-center justify-center gap-2.5 py-2.5 px-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold transition-all shadow-xs active:scale-[0.98]"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.2-4.8 9.2-7.3 0-.5-.1-.9-.1-1.3H12z"/>
                      </svg>
                      <span>Google</span>
                    </button>

                    <button
                      type="button"
                      id="btn-login-facebook"
                      onClick={() => handleOAuthClick('facebook')}
                      className="flex items-center justify-center gap-2.5 py-2.5 px-3 rounded-xl border border-[#1877F2]/30 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold transition-all shadow-xs active:scale-[0.98]"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M22.675 0h-21.35C.597 0 0 .597 0 1.326v21.348C0 23.403.597 24 1.326 24h11.495v-9.294H9.691v-3.622h3.13V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116C23.403 24 24 23.403 24 22.674V1.326C24 .597 23.403 0 22.675 0z"/>
                      </svg>
                      <span>Facebook</span>
                    </button>
                  </div>

                  <div className="text-center text-sm text-gray-500 dark:text-slate-400">
                    Chưa có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => setTab('register')}
                      className="text-pink-600 font-semibold hover:underline"
                    >
                      Đăng ký ngay
                    </button>
                  </div>
                </>
              )}

            </div>
          )}

          {/* ══════ REGISTER FORM ══════ */}
          {tab === 'register' && (
            <div className="space-y-5">
              {searchParams?.get('notice') === 'apply_required' && (
                <div className="p-4 bg-amber-50 text-amber-900 text-xs rounded-2xl border-2 border-amber-300 space-y-1 shadow-sm">
                  <div className="flex items-center gap-2 font-black text-amber-900 text-sm">
                    <span className="text-base">🔒</span>
                    <span>Tạo tài khoản Ứng viên để ứng tuyển</span>
                  </div>
                  <p className="leading-relaxed font-semibold">
                    Đăng ký tài khoản để hoàn tất hồ sơ ứng tuyển vị trí bạn quan tâm và theo dõi tiến độ phỏng vấn.
                  </p>
                </div>
              )}

              {loginSuccess && (
                <div className="p-4 bg-emerald-50 text-emerald-900 text-xs rounded-2xl border-2 border-emerald-300 space-y-1 shadow-lg animate-bounce">
                  <div className="flex items-center gap-2 font-black text-emerald-900 text-sm">
                    <span className="text-base">✅</span>
                    <span>Đăng ký thành công!</span>
                  </div>
                  <p className="leading-relaxed font-semibold">{loginSuccess}</p>
                </div>
              )}

              {regError && (
                <div className="p-3.5 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200 flex items-center gap-2">
                  <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{regError}</span>
                </div>
              )}

                {regStep === 1 ? (
                <form onSubmit={handleRegister} className="space-y-4">
                {/* Role picker */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 dark:text-slate-200">Vai trò người dùng</label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      id="reg-role-candidate"
                      onClick={() => setRegRole('Candidate')}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
                        regRole === 'Candidate'
                          ? 'border-pink-400 bg-blue-50 text-pink-700'
                          : 'border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      Ứng viên
                    </button>
                    <button
                      type="button"
                      id="reg-role-recruiter"
                      onClick={() => {
                        setRegRole('Recruiter');
                        router.push('/nha-tuyen-dung/dang-ky');
                      }}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
                        regRole === 'Recruiter'
                          ? 'border-pink-500 bg-blue-50 text-pink-700 shadow-sm'
                          : 'border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                      Nhà tuyển dụng (3 bước)
                    </button>
                  </div>
                </div>

                {regRole === 'Recruiter' && (
                  <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-rose-900 space-y-2">
                    <p className="font-bold flex items-center gap-1.5 text-pink-700">
                      Đăng ký Nhà tuyển dụng 3 Giai Đoạn:
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                      <li>Giai đoạn 1: Thông tin cơ bản người đại diện &amp; công ty</li>
                      <li>Giai đoạn 2: Điền Mã số thuế, GPKD &amp; tải chứng từ</li>
                      <li>Giai đoạn 3: Nhận &amp; xác nhận mã OTP bảo mật</li>
                    </ul>
                    <Link
                      href="/nha-tuyen-dung/dang-ky"
                      className="block w-full text-center py-2 bg-pink-500 hover:bg-pink-600 text-white font-bold rounded-lg transition text-xs shadow-md mt-2"
                    >
                      Mở Form Đăng Ký Nhà Tuyển Dụng 3 Bước →
                    </Link>
                  </div>
                )}

                <Input
                  label="Họ và tên"
                  type="text"
                  placeholder="Nguyễn Văn A"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  required
                />
                <Input
                  label="Địa chỉ Email (Gmail)"
                  type="email"
                  placeholder="email@gmail.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                />

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5 dark:text-slate-200">
                    Phương thức xác thực OTP
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setRegVerifyChannel('email')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                        regVerifyChannel === 'email'
                          ? 'border-pink-500 bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300'
                          : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300'
                      }`}
                    >
                      Xác thực qua Gmail
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegVerifyChannel('phone')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                        regVerifyChannel === 'phone'
                          ? 'border-pink-500 bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300'
                          : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300'
                      }`}
                    >
                      Xác thực qua SĐT
                    </button>
                  </div>
                </div>

                <Input
                  label={regVerifyChannel === 'phone' ? 'Số điện thoại nhận OTP *' : 'Số điện thoại (tùy chọn)'}
                  type="tel"
                  placeholder="0912 345 678"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  required={regVerifyChannel === 'phone'}
                />

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Mật khẩu"
                    type="password"
                    placeholder="••••••••"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                  <Input
                    label="Xác nhận"
                    type="password"
                    placeholder="••••••••"
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    required
                  />
                </div>

                <Button type="submit" variant="primary" className="w-full py-3" isLoading={regLoading}>
                  Nhận mã OTP &amp; Đăng ký
                </Button>
              </form>
                ) : (
                <form onSubmit={handleVerifyRegisterOtp} className="space-y-4">
                  {regVerifyNotice && (
                    <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-blue-900 dark:text-blue-200 space-y-1">
                      <p>{regVerifyNotice}</p>
                      {regSandboxOtp && (
                        <p className="font-mono text-pink-700 dark:text-pink-300">
                          Mã OTP SMS Sandbox: <strong>{regSandboxOtp}</strong>
                        </p>
                      )}
                    </div>
                  )}

                  <Input
                    label="Nhập mã OTP 6 chữ số"
                    type="text"
                    placeholder="123456"
                    value={regOtp}
                    onChange={(e) => setRegOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                  />

                  <Button type="submit" variant="primary" className="w-full py-3" isLoading={regLoading}>
                    Xác nhận OTP &amp; Kích hoạt tài khoản
                  </Button>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => setRegStep(1)}
                      className="text-gray-500 hover:text-gray-800 dark:text-slate-400 dark:hover:text-slate-200 font-semibold"
                    >
                      ← Quay lại sửa thông tin
                    </button>
                    <button
                      type="button"
                      disabled={regLoading}
                      onClick={(e) => handleRegister(e as unknown as React.FormEvent)}
                      className="text-pink-600 hover:underline font-bold"
                    >
                      Gửi lại mã OTP
                    </button>
                  </div>
                </form>
                )}

              <div className="text-center text-sm text-gray-500 dark:text-slate-400">
                Đã có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  className="text-pink-600 font-semibold hover:underline"
                >
                  Đăng nhập
                </button>
              </div>
            </div>
          )}

          {/* ══════ FORGOT PASSWORD FORM ══════ */}
          {tab === 'forgot' && (
            <div className="space-y-5">

              {forgotSuccess && (
                <div className="p-4 bg-emerald-50 text-emerald-800 text-xs rounded-2xl border border-emerald-200 font-bold text-center shadow-md animate-bounce">
                  {forgotSuccess}
                </div>
              )}

              {forgotError && (
                <div className="p-3.5 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center gap-2">
                  <span>⚠️</span>
                  <span>{forgotError}</span>
                </div>
              )}

              {forgotStep === 1 ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div className="p-4 bg-blue-50 rounded-2xl text-xs text-rose-700 space-y-1 border border-blue-100">
                    <p className="font-bold">🔑 Khôi phục mật khẩu tài khoản</p>
                    <p className="text-pink-600">Nhập Email đăng ký của bạn. Hệ thống sẽ gửi mã OTP xác nhận về hòm thư.</p>
                  </div>

                  <Input
                    label="Địa chỉ Email khôi phục"
                    type="email"
                    placeholder="Nhập email của bạn..."
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    required
                  />

                  <Button type="submit" variant="primary" className="w-full py-3" isLoading={forgotLoading}>
                    Gửi mã xác thực OTP
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div className="p-4 bg-emerald-50 rounded-2xl text-xs text-emerald-800 space-y-1 border border-emerald-100">
                    <p className="font-bold">✉️ Mã OTP đã được gửi đến: {forgotEmail}</p>
                    <p className="text-emerald-600">Nhập mã OTP (mặc định thử nghiệm: 123456) và thiết lập mật khẩu mới.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1 dark:text-slate-200">Mã xác thực OTP (6 chữ số)</label>
                    <input
                      type="text"
                      placeholder="123456"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-center text-base font-mono font-bold tracking-widest outline-none focus:bg-white focus:border-pink-400 dark:bg-slate-900 dark:border-slate-700"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1 dark:text-slate-200">Mật khẩu mới</label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-pink-400 font-semibold dark:bg-slate-900 dark:border-slate-700"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1 dark:text-slate-200">Xác nhận MK</label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-pink-400 font-semibold dark:bg-slate-900 dark:border-slate-700"
                        required
                      />
                    </div>
                  </div>

                  <Button type="submit" variant="primary" className="w-full py-3" isLoading={forgotLoading}>
                    Lưu mật khẩu mới ✓
                  </Button>
                </form>
              )}

              <div className="text-center text-sm text-gray-500 border-t border-gray-100 pt-3 dark:text-slate-400 dark:border-slate-800">
                Đã nhớ mật khẩu?{' '}
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  className="text-pink-600 font-semibold hover:underline"
                >
                  Quay lại Đăng nhập
                </button>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Modal liên kết & đăng nhập nhanh Google / Facebook (dùng khi chưa cấu hình OAuth App Key) */}
      {oauthModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-gray-900 dark:text-white">
                  {oauthModal === 'google' ? 'Đăng nhập bằng Google' : 'Đăng nhập bằng Facebook'}
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                  Tự động tạo tài khoản mới hoặc liên kết với tài khoản cùng Email
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOauthModal(null)}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 text-sm font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleOAuthModalSubmit} className="p-6 space-y-4">
              {oauthError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300">
                  {oauthError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-200 mb-1">
                  Email {oauthModal === 'google' ? 'Google' : 'Facebook'}
                </label>
                <input
                  type="email"
                  value={oauthEmail}
                  onChange={(e) => setOauthEmail(e.target.value)}
                  placeholder={oauthModal === 'google' ? 'name@gmail.com' : 'name@facebook.com'}
                  className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-pink-400"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-200 mb-1">
                  Họ và tên hiển thị
                </label>
                <input
                  type="text"
                  value={oauthName}
                  onChange={(e) => setOauthName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-pink-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-200 mb-1.5">
                  Vai trò (nếu tạo tài khoản mới)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOauthRole('Candidate')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      oauthRole === 'Candidate'
                        ? 'border-pink-500 bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300'
                        : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300'
                    }`}
                  >
                    Ứng viên
                  </button>
                  <button
                    type="button"
                    onClick={() => setOauthRole('Recruiter')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      oauthRole === 'Recruiter'
                        ? 'border-pink-500 bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300'
                        : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300'
                    }`}
                  >
                    Nhà tuyển dụng
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOauthModal(null)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Hủy
                </button>
                <Button type="submit" variant="primary" className="px-5 py-2.5" isLoading={oauthLoading}>
                  Tiếp tục &amp; Liên kết
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-900 flex items-center justify-center text-white text-xs">Đang tải...</div>}>
      <LoginContent />
    </Suspense>
  );
}
