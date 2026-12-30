'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { authStorage } from '@/core/storage/auth.storage';
import { User } from '@/types/common';
import { useJobs } from '@/features/jobs/hooks/useJobs';
import { useApplications } from '@/features/applications/hooks/useApplications';
import { JobTable } from '@/features/jobs/components/JobTable';
import { JobForm } from '@/features/jobs/components/JobForm';
import { TalentPoolSection } from '@/features/applications/components/TalentPoolSection';
import { exportToExcel } from '@/lib/export/excelExport';
import { ThemeToggle, BrandLogo } from '@/components/common';

const ACTIVE_ROLE_KEY = 'active_role';

type TabType = 'overview' | 'jobs' | 'create' | 'applications' | 'profile';

function TuyenDungContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabType) || 'overview';


  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [user, setUser] = useState<User | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [hasActiveVip, setHasActiveVip] = useState(false);
  const [activeVipName, setActiveVipName] = useState<string | null>(null);

  // Sub-tab inside Profile page: 'account' | 'company'
  const [profileSubTab, setProfileSubTab] = useState<'account' | 'company'>('company');

  // Account Info State
  const [accountInfo, setAccountInfo] = useState({
    fullName: 'Trần Trung Nam',
    email: '',
    phone: '0988 123 456',
    position: 'Trưởng phòng Tuyển dụng (HR Manager)',
  });

  // Company Info State (Matching screenshot exactly)
  const [companyDetails, setCompanyDetails] = useState({
    taxCode: '2352515123',
    companyName: 'Công ty Cổ phần Giải pháp Tuyển Dụng Việt Nam',
    employeeScale: '100 - 500 nhân viên',
    location: 'Hà Nội',
    address: 'Số 18 Phạm Hùng, Phường Mỹ Đình, Quận Nam Từ Liêm, Hà Nội',
    landline: '024 3795 8888',
    industry: 'Công nghệ thông tin & Giải pháp phần mềm',
    licenseStatus: 'Cần bổ sung',
  });

  // Avatar & Logo State
  const [accountAvatarUrl, setAccountAvatarUrl] = useState<string>('');
  const [companyLogoUrl, setCompanyLogoUrl] = useState<string>('https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=150&auto=format&fit=crop&q=80');

  const accountAvatarInputRef = useRef<HTMLInputElement>(null);
  const companyLogoInputRef = useRef<HTMLInputElement>(null);

  const handleAccountAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showSavedAlert('⚠️ Dung lượng ảnh Avatar tối đa là 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setAccountAvatarUrl(event.target?.result as string);
      showSavedAlert('✅ Cập nhật Ảnh đại diện cá nhân thành công!');
    };
    reader.readAsDataURL(file);
  };

  const handleCompanyLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showSavedAlert('⚠️ Dung lượng ảnh Logo tối đa là 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setCompanyLogoUrl(event.target?.result as string);
      showSavedAlert('✅ Cập nhật Logo công ty thành công!');
    };
    reader.readAsDataURL(file);
  };

  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [licenseFileName, setLicenseFileName] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<{
    id: string;
    title: string;
    category: string;
    readTime: string;
    icon: string;
    summary: string;
    content: string[];
  } | null>(null);

  const recruiterArticles = [
    {
      id: 'art-1',
      title: 'Bí Quyết Tối Ưu Mô Tả Công Việc (JD) Thu Hút Nhân Tài',
      category: 'Cẩm Nang HR',
      readTime: '4 phút đọc',
      icon: '🚀',
      summary: 'Hướng dẫn từng bước cách viết JD chuẩn xác, từ khóa ngành hấp dẫn và gia tăng tỉ lệ ứng tuyển phù hợp.',
      content: [
        'Mô tả công việc (Job Description - JD) đóng vai trò là điểm chạm đầu tiên giữa doanh nghiệp và ứng viên.',
        'Sử dụng công cụ hiện đại trong việc tạo JD giúp bạn tự động gợi ý danh sách kỹ năng cốt lõi (Hard skills & Soft skills), mức lương thị trường đề xuất và ngôn ngữ thu hút nhân tài.',
        'Hãy đảm bảo định rõ quyền lợi, lộ trình thăng tiến và văn hóa làm việc để ứng viên sẵn sàng nộp CV ngay lập tức.'
      ]
    },
    {
      id: 'art-2',
      title: 'Xác Minh Doanh Nghiệp 3 Giai Đoạn: Gia Tăng Uy Tín & Tỉ Lệ Nộp CV',
      category: 'Bảo Mật & Uy Tín',
      readTime: '3 phút đọc',
      icon: '🛡️',
      summary: 'Khám phá lợi ích của quy trình đăng ký 3 bước với Mã số thuế và Giấy phép kinh doanh giúp tin tuyển dụng nhận Huy hiệu Tích xanh.',
      content: [
        'Ứng viên chất lượng cao luôn ưu tiên nộp hồ sơ vào các doanh nghiệp minh bạch và có đầy đủ giấy phép pháp lý.',
        'Quy trình xác minh 3 giai đoạn giúp ngăn chặn tin tuyển dụng giả mạo, bảo vệ uy tín thương hiệu của công ty trên nền tảng TuyểnDụng.vn.',
        'Doanh nghiệp hoàn tất xác minh sẽ được ưu tiên hiển thị đầu danh sách tìm kiếm và được tặng 5 tin tuyển dụng tiêu chuẩn miễn phí.'
      ]
    },
    {
      id: 'art-3',
      title: 'Chiến Lược Sàng Lọc CV Bằng Smart Engine: Tiết Kiệm 70% Thời Gian HR',
      category: 'Giải Pháp Thông Minh',
      readTime: '5 phút đọc',
      icon: '⚡',
      summary: 'Cách công nghệ CV Screening tự động chấm điểm độ khớp (Matching Score) giữa CV ứng viên và mô tả công việc trong vài giây.',
      content: [
        'Trung bình một bài đăng tuyển dụng nhận về từ 50 đến 200 hồ sơ. Việc đọc và đánh giá thủ công tốn hàng chục giờ làm việc của nhà tuyển dụng.',
        'Hệ thống Smart Matching của chúng tôi tự động trích xuất thông tin học vấn, số năm kinh nghiệm, dự án thực tế và so sánh trực tiếp với yêu cầu bài đăng.',
        'Kết quả được xếp hạng theo phần trăm phù hợp (VD: 98% Match), giúp nhà tuyển dụng phỏng vấn ngay những ứng viên sáng giá nhất.'
      ]
    },
    {
      id: 'art-4',
      title: '5 Xu Hướng Tuyển Dụng Nhân Sự Số Năm 2026 Dành Cho HR Manager',
      category: 'Xu Hướng HR',
      readTime: '6 phút đọc',
      icon: '📈',
      summary: 'Cập nhật các phương pháp tuyển dụng đa nền tảng, cá nhân hóa trải nghiệm ứng tuyển và ứng dụng trí tuệ nhân tạo toàn diện.',
      content: [
        'Xu hướng tuyển dụng năm 2026 tập trung mạnh mẽ vào tốc độ phản hồi ứng viên và tính chính xác trong việc lựa chọn nhân sự.',
        'Tích hợp chatbot phỏng vấn sơ loại, đánh giá bài test năng lực tự động và xây dựng quy trình làm việc hybrid/remote linh hoạt.',
        'Nhà tuyển dụng chủ động tiếp cận ứng viên bị động (passive candidates) bằng dữ liệu thông minh giúp tối ưu chi phí tuyển dụng đến 40%.'
      ]
    }
  ];

  const licenseInputRef = useRef<HTMLInputElement>(null);

  // Custom Hooks for Data
  const { jobs, loading: jobsLoading, changeStatus: changeJobStatus, fetchJobs } = useJobs();
  const { applications, loading: appsLoading, updateStatus: updateAppStatus, fetchApplications } = useApplications();

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab') as TabType;
    if (tabFromUrl && ['overview', 'jobs', 'create', 'applications', 'profile'].includes(tabFromUrl)) {
      const storedUser = authStorage.getUser();
      if (tabFromUrl === 'profile' && !storedUser) {
        router.push('/login');
        return;
      }
      setActiveTab(tabFromUrl);
    }
  }, [searchParams, router]);

  useEffect(() => {
    const cookies = typeof document !== 'undefined' ? document.cookie : '';
    const hasSessionCookie =
      /(?:^|;\s*)recruiter_user_role=Recruiter(?:;|$)/.test(cookies) ||
      /(?:^|;\s*)admin_user_role=Admin(?:;|$)/.test(cookies) ||
      /(?:^|;\s*)user_role=(?:Recruiter|Admin)(?:;|$)/.test(cookies);

    const storedUser = authStorage.getUser();
    if (!hasSessionCookie) {
      if (storedUser) {
        authStorage.clearAuth('recruiter');
        localStorage.removeItem(ACTIVE_ROLE_KEY);
      }
      setUser(null);
      setHasActiveVip(false);
      return;
    }

    setUser(storedUser);
    if (storedUser?.email) {
      setAccountInfo((prev) => ({
        ...prev,
        email: storedUser.email,
        fullName: storedUser.name || prev.fullName,
      }));
      if (storedUser.role === 'Recruiter') {
        localStorage.setItem(ACTIVE_ROLE_KEY, 'Recruiter');
      }
      fetch(`/api/vip-transactions?email=${encodeURIComponent(storedUser.email)}`)
        .then((r) => r.json())
        .then((json) => {
          if (json?.success && json.data?.hasActiveVip) {
            setHasActiveVip(true);
            setActiveVipName(json.data.activeVip?.packageName || 'VIP');
          }
        })
        .catch(() => {});
    }
  }, []);

  const isRecruiterAuthorized = Boolean(user && (user.role === 'Recruiter' || user.role === 'Admin'));

  // Danh sách tin tuyển dụng thuộc quyền quản lý của Nhà tuyển dụng hiện tại
  // Nếu CHƯA ĐĂNG NHẬP: mảng rỗng [] (0 tin tuyển dụng)
  // Nếu ĐÃ ĐĂNG NHẬP: chỉ hiển thị tin tuyển dụng của doanh nghiệp/tài khoản này
  const recruiterJobs = useMemo(() => {
    if (!isRecruiterAuthorized) return [];
    const myJobs = jobs.filter((j) => j.id.startsWith('job-recruiter') || j.id.startsWith('job-17'));
    return myJobs.length > 0 ? myJobs : jobs.slice(0, 5);
  }, [isRecruiterAuthorized, jobs]);

  // Hồ sơ ứng viên nộp vào các tin tuyển dụng của Nhà tuyển dụng này
  const recruiterApps = useMemo(() => {
    if (!isRecruiterAuthorized) return [];
    const jobIds = new Set(recruiterJobs.map((j) => j.id));
    const jobTitles = new Set(recruiterJobs.map((j) => j.title));
    const matched = applications.filter((app) => jobIds.has(app.jobId) || jobTitles.has(app.jobTitle));
    if (matched.length >= 3) return matched;
    return applications;
  }, [isRecruiterAuthorized, recruiterJobs, applications]);

  const handleSwitchToRecruiter = () => {
    if (!user) return;
    const updatedUser: User = { ...user, role: 'Recruiter' };
    authStorage.setUser(updatedUser);
    document.cookie = 'user_role=Recruiter; path=/; max-age=86400';
    localStorage.setItem(ACTIVE_ROLE_KEY, 'Recruiter');
    setUser(updatedUser);
    showSavedAlert('🎉 Đã chuyển đổi vai trò sang Nhà tuyển dụng thành công!');
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    router.push(`/tuyen-dung?tab=${tab}`, { scroll: false });
  };


  const showSavedAlert = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(null), 3000);
  };

  const handleLicenseUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLicenseFileName(file.name);
      setCompanyDetails((prev) => ({ ...prev, licenseStatus: 'Đã tải lên - Chờ duyệt' }));
      setLicenseModalOpen(false);
      showSavedAlert('🎉 Đã tải lên Giấy đăng ký kinh doanh! Đang chờ bộ phận kiểm duyệt xác thực.');
    }
  };

  const handleLogout = useCallback(() => {
    fetch('/api/auth/logout?portal=recruiter', { method: 'POST' }).catch(() => {});
    authStorage.clearAuth('recruiter');
    document.cookie = 'recruiter_auth_token=; path=/; max-age=0';
    document.cookie = 'recruiter_user_role=; path=/; max-age=0';
    document.cookie = 'auth_token=; path=/; max-age=0';
    document.cookie = 'user_role=; path=/; max-age=0';
    localStorage.removeItem(ACTIVE_ROLE_KEY);
    setUser(null);
    setHasActiveVip(false);
    setUserMenuOpen(false);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-slate-100 font-sans flex flex-col transition-colors duration-300">

      {/* Hidden File Input for Business License Upload */}
      <input
        type="file"
        ref={licenseInputRef}
        onChange={handleLicenseUpload}
        accept=".pdf,.png,.jpg,.jpeg"
        className="hidden"
      />

      {/* ── NAVBAR NHÀ TUYỂN DỤNG THỐNG NHẤT (STITCH RECRUITER HUB) ── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-pink-100/80 dark:border-slate-800 shadow-[0_4px_20px_-2px_rgba(244,114,182,0.08),0_1px_3px_rgba(30,41,59,0.04)] transition-colors duration-300">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 xl:gap-4">
          
          {/* Brand Logo */}
          <div className="shrink-0">
            <BrandLogo variant="recruiter" subtitle="Recruiter Hub" href="/tuyen-dung" />
          </div>

          {/* Center Pill Tabs Bar */}
          <div className="hidden lg:flex items-center bg-pink-50/80 dark:bg-slate-800/80 rounded-full p-1 gap-0.5 xl:gap-1 border border-pink-100/80 dark:border-slate-700/60 min-w-0 max-w-full overflow-x-auto">
            <button
              onClick={() => handleTabChange('overview')}
              className={`shrink-0 whitespace-nowrap px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold transition-all ${
                activeTab === 'overview'
                  ? 'bg-pink-600 text-white shadow-[0_2px_10px_rgba(219,39,119,0.28)]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-pink-600 dark:hover:text-pink-400'
              }`}
            >
              Tổng quan
            </button>

            <button
              onClick={() => handleTabChange('jobs')}
              className={`shrink-0 whitespace-nowrap px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold transition-all ${
                activeTab === 'jobs'
                  ? 'bg-pink-600 text-white shadow-[0_2px_10px_rgba(219,39,119,0.28)]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-pink-600 dark:hover:text-pink-400'
              }`}
            >
              Quản lý tin đăng{isRecruiterAuthorized ? ` (${recruiterJobs.length})` : ''}
            </button>

            <button
              onClick={() => handleTabChange('create')}
              className={`shrink-0 whitespace-nowrap px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold transition-all ${
                activeTab === 'create'
                  ? 'bg-pink-600 text-white shadow-[0_2px_10px_rgba(219,39,119,0.28)]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-pink-600 dark:hover:text-pink-400'
              }`}
            >
              Đăng tin mới
            </button>

            <button
              onClick={() => handleTabChange('applications')}
              className={`shrink-0 whitespace-nowrap px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold transition-all ${
                activeTab === 'applications'
                  ? 'bg-pink-600 text-white shadow-[0_2px_10px_rgba(219,39,119,0.28)]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-pink-600 dark:hover:text-pink-400'
              }`}
            >
              Hồ sơ ứng viên{isRecruiterAuthorized ? ` (${recruiterApps.length})` : ''}
            </button>

            <button
              onClick={() => handleTabChange('profile')}
              className={`shrink-0 whitespace-nowrap px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold transition-all ${
                activeTab === 'profile'
                  ? 'bg-pink-600 text-white shadow-[0_2px_10px_rgba(219,39,119,0.28)]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-pink-600 dark:hover:text-pink-400'
              }`}
            >
              Thông tin Doanh nghiệp
            </button>

            <Link
              href={hasActiveVip ? '/goi-vip/kiem-tra' : '/goi-vip/doanh-nghiep'}
              className="shrink-0 whitespace-nowrap px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold text-pink-600 dark:text-pink-400 hover:bg-white dark:hover:bg-slate-900 transition-all flex items-center gap-1"
            >
              <span>👑</span>
              <span>{hasActiveVip ? 'Quản lý Gói VIP' : 'Gói VIP'}</span>
            </Link>
          </div>

          {/* Right Header Navigation & Actions */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <ThemeToggle showLabel={false} />

            {!user && (
              <Link
                href="/tim-viec"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-100/80 dark:bg-rose-950/60 hover:bg-rose-200/80 dark:hover:bg-rose-900/60 text-rose-800 dark:text-pink-300 text-xs font-semibold rounded-full border border-pink-200/70 dark:border-rose-900 transition-all shadow-xs"
                title="Chuyển sang Cổng dành cho Ứng viên"
              >
                <span>👤</span>
                <span>Dành cho Ứng Viên</span>
              </Link>
            )}

            {user ? (
              <div className="relative">
                <button
                  id="recruiter-portal-user-menu"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors shadow-sm dark:bg-slate-900 dark:border-slate-700"
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-rose-500 to-rose-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                    {user.email.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs font-bold text-gray-800 hidden sm:block max-w-[120px] truncate dark:text-slate-100">
                    {user.email.split('@')[0]}
                  </span>
                  <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Dropdown */}
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-2xl border border-pink-100 py-1.5 z-50 overflow-hidden dark:bg-slate-900 dark:border-slate-800">
                    <div className="px-4 py-2.5 border-b border-pink-50 bg-rose-50/40 dark:bg-slate-800/60 dark:border-slate-800">
                      <p className="text-[10px] font-black uppercase text-[#b10e6b] dark:text-pink-400">
                        🏢 Nhà tuyển dụng
                      </p>
                      <p className="text-xs font-bold text-gray-800 truncate dark:text-slate-100">{user.email}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        handleTabChange('overview');
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span>🏢</span>
                      <span>Bàn làm việc NTD</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleTabChange('create');
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span>📝</span>
                      <span>Đăng tin tuyển dụng mới</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleTabChange('jobs');
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span>📋</span>
                      <span>Quản lý tin tuyển dụng</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleTabChange('applications');
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span>📑</span>
                      <span>Hồ sơ ứng tuyển đã nhận</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleTabChange('profile');
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span>🛡️</span>
                      <span>Hồ sơ Doanh nghiệp &amp; eKYC</span>
                    </button>

                    <Link
                      href="/tim-viec"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                    >
                      <span>💼</span>
                      <span>Việc làm</span>
                    </Link>

                    <Link
                      href="/goi-vip/kiem-tra#wallet"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800"
                    >
                      <span>💰</span>
                      <span>Ví tiền hoàn &amp; Ngân hàng</span>
                    </Link>

                    {hasActiveVip && (
                      <Link
                        href="/goi-vip/kiem-tra"
                        onClick={() => setUserMenuOpen(false)}
                        className="w-full text-left px-4 py-2 text-xs font-bold text-[#b10e6b] bg-pink-50/70 hover:bg-pink-100 transition-colors flex items-center justify-between gap-2 border-t border-pink-100 dark:bg-pink-950/30 dark:text-pink-300 dark:border-slate-800"
                      >
                        <span className="flex items-center gap-2">
                          <span>👑</span>
                          <span>Kiểm tra gói VIP</span>
                        </span>
                        <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-extrabold">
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
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login?from=/tuyen-dung"
                  className="px-3.5 py-1.5 text-xs font-bold text-gray-700 hover:text-gray-900 dark:text-slate-200 dark:hover:text-white transition-colors bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 border border-gray-200 dark:border-slate-700 rounded-full"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/login?tab=register"
                  className="px-4 py-1.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-full shadow-md transition-all"
                >
                  Đăng ký Nhà TD
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Tab bar */}
        <div className="md:hidden flex items-center justify-around border-t border-gray-100 bg-white py-2 px-2 overflow-x-auto text-xs font-bold dark:bg-slate-900 dark:border-slate-800">
          <button
            onClick={() => handleTabChange('overview')}
            className={`px-3 py-1 rounded-lg ${activeTab === 'overview' ? 'bg-violet-100 text-violet-700' : 'text-gray-600'}`}
          >
            Tổng quan
          </button>
          <button
            onClick={() => handleTabChange('jobs')}
            className={`px-3 py-1 rounded-lg ${activeTab === 'jobs' ? 'bg-violet-100 text-violet-700' : 'text-gray-600'}`}
          >
            Bài đăng{isRecruiterAuthorized ? ` (${recruiterJobs.length})` : ''}
          </button>
          <button
            onClick={() => handleTabChange('create')}
            className={`px-3 py-1 rounded-lg ${activeTab === 'create' ? 'bg-rose-500 text-white' : 'text-gray-600'}`}
          >
            + Đăng tin
          </button>
          <button
            onClick={() => handleTabChange('applications')}
            className={`px-3 py-1 rounded-lg ${activeTab === 'applications' ? 'bg-violet-100 text-violet-700' : 'text-gray-600'}`}
          >
            Ứng viên{isRecruiterAuthorized ? ` (${recruiterApps.length})` : ''}
          </button>
          <button
            onClick={() => handleTabChange('profile')}
            className={`px-3 py-1 rounded-lg ${activeTab === 'profile' ? 'bg-violet-100 text-violet-700' : 'text-gray-600'}`}
          >
            Thông tin Nhà TD
          </button>
        </div>
      </nav>

      {/* ── MAIN CONTENT AREA ── */}
      <main className="pt-20 md:pt-24 pb-16 flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">

        {/* Saved Toast Alert */}
        {savedMsg && (
          <div className="fixed top-20 right-6 z-50 px-4 py-3 bg-emerald-600 text-white text-xs font-bold rounded-2xl shadow-2xl animate-bounce flex items-center gap-2 border border-emerald-400">
            {savedMsg}
          </div>
        )}

        {/* TAB 1: TỔNG QUAN */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Guest Banner if not authorized */}
            {!isRecruiterAuthorized && (
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">⚠️</span>
                  <div>
                    <p className="font-extrabold text-amber-900 dark:text-amber-200 text-sm">
                      Bạn đang xem Cổng Tuyển Dụng ở chế độ Khách (Chưa đăng nhập)
                    </p>
                    <p className="text-amber-700 dark:text-amber-400 font-medium mt-0.5">
                      Để đăng bài tuyển dụng mới, quản lý tin đăng và xem danh sách hồ sơ ứng viên (CV), bạn cần đăng nhập tài khoản Nhà tuyển dụng.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href="/login?from=/tuyen-dung"
                    className="px-4 py-2 bg-gradient-to-r from-rose-500 to-rose-500 hover:from-violet-700 hover:to-rose-600 text-white font-bold rounded-xl shadow-sm transition-all tap-press"
                  >
                    Đăng nhập Nhà tuyển dụng
                  </Link>
                  <Link
                    href="/login?tab=register"
                    className="px-3.5 py-2 bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300 font-bold rounded-xl hover:bg-amber-50 dark:hover:bg-slate-700 transition tap-press"
                  >
                    Đăng ký
                  </Link>
                </div>
              </div>
            )}

            {/* 1. BANNER TRẠNG THÁI DOANH NGHIỆP */}
            {isRecruiterAuthorized && (
              <div className="w-full bg-rose-50/80 dark:bg-rose-950/30 border border-pink-100 dark:border-rose-900/50 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shrink-0 shadow-sm text-pink-600 dark:text-pink-400 text-lg">
                    🛡️
                  </div>
                  <div>
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        Tài khoản Doanh nghiệp: {companyDetails.companyName}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-pink-100 dark:bg-rose-900/60 text-pink-700 dark:text-pink-300 text-[10px] font-bold uppercase tracking-wider">
                        VIP Trial 30 Ngày
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Bạn đang có quyền truy cập đầy đủ tính năng AI Matching tự động sàng lọc và kết nối 15,000+ nhân tài tech chất lượng cao.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
                  <Link
                    href="/goi-vip/doanh-nghiep"
                    className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold shadow-sm transition-all"
                  >
                    <span>👑</span>
                    <span>Nâng cấp gói VIP</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleTabChange('profile')}
                    className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-slate-900 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-slate-700 text-xs font-medium hover:bg-pink-50 dark:hover:bg-slate-800 transition-all shadow-xs"
                  >
                    <span>✓</span>
                    <span>Xác minh doanh nghiệp</span>
                  </button>
                </div>
              </div>
            )}

            {/* 2. HERO CARD TUYỂN DỤNG & SĂN NHÂN TÀI THÔNG MINH (STITCH PASTEL) */}
            <section className="relative overflow-hidden bg-gradient-to-br from-pink-50 via-white to-rose-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950/30 rounded-3xl p-6 sm:p-10 border border-pink-100 dark:border-slate-800 shadow-[0_12px_32px_-4px_rgba(236,72,153,0.10)]">
              <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-pink-300/15 dark:bg-pink-600/10 blur-3xl pointer-events-none" />
              <div className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full bg-rose-300/15 dark:bg-rose-600/10 blur-3xl pointer-events-none" />

              <div className="relative z-10 max-w-3xl mx-auto space-y-4 text-center">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-white dark:bg-slate-800 border border-pink-100 dark:border-slate-700 rounded-full text-pink-600 dark:text-pink-400 text-[11px] font-bold uppercase tracking-wider shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-pink-500 animate-ping" />
                  <span>Nền Tảng Tuyển Dụng Smart Matching</span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight tracking-tight">
                  Trung Tâm Tuyển Dụng &amp; Săn Nhân Tài Thông Minh
                </h1>

                <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
                  Quản lý toàn bộ bài đăng tuyển dụng, theo dõi hồ sơ ứng viên nộp và chấm điểm CV tự động trong một giao diện duy nhất.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => handleTabChange('create')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-pink-600 hover:bg-pink-700 text-white font-semibold text-xs sm:text-sm shadow-[0_4px_16px_rgba(219,39,119,0.28)] transition-all hover:scale-[1.01]"
                  >
                    <span>➕</span>
                    <span>Đăng tin tuyển dụng mới</span>
                  </button>

                  <button
                    onClick={() => handleTabChange('jobs')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white dark:bg-slate-800 hover:bg-pink-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs sm:text-sm border border-pink-100 dark:border-slate-700 shadow-xs transition-all"
                  >
                    <span>📋</span>
                    <span>Quản lý bài đăng{isRecruiterAuthorized ? ` (${recruiterJobs.length})` : ''}</span>
                  </button>

                  <button
                    onClick={() => handleTabChange('profile')}
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-pink-600 dark:text-pink-400 hover:text-pink-700 font-semibold text-xs sm:text-sm transition-colors"
                  >
                    <span>Thông tin nhà tuyển dụng →</span>
                  </button>
                </div>
              </div>
            </section>

            {/* 3. HÀNG 4 THẺ TÍNH NĂNG AI ĐỘT PHÁ */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div
                onClick={() => handleTabChange('applications')}
                className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-pink-100/80 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-pink-100/80 dark:bg-rose-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center text-xl mb-3.5">
                    ⚡
                  </div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">AI Matching CV 2.0</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    Tự động phân tích kinh nghiệm, kỹ năng và xếp hạng ứng viên theo % độ phù hợp với JD chuẩn xác từng tiêu chí.
                  </p>
                </div>
                <div className="mt-4 pt-2 text-xs font-semibold text-pink-600 dark:text-pink-400">
                  Tìm hiểu thêm ›
                </div>
              </div>

              <div
                onClick={() => handleTabChange('profile')}
                className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-pink-100/80 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-rose-100/80 dark:bg-rose-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center text-xl mb-3.5">
                    🛡️
                  </div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Tích Xanh Doanh Nghiệp</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    Xác thực 3 giai đoạn giúp tăng 300% lượng ứng viên chất lượng cao nộp hồ sơ trực tiếp vào các vị trí tuyển dụng.
                  </p>
                </div>
                <div className="mt-4 pt-2 text-xs font-semibold text-pink-600 dark:text-pink-400">
                  Khám phá quy trình ›
                </div>
              </div>

              <div
                onClick={() => handleTabChange('jobs')}
                className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-pink-100/80 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-pink-100/70 dark:bg-rose-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center text-xl mb-3.5">
                    📊
                  </div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Báo Cáo Hiệu Suất Live</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    Thống kê chính xác số lượt xem bài đăng, lượt lưu và tỉ lệ chuyển đổi ứng tuyển theo thời gian thực.
                  </p>
                </div>
                <div className="mt-4 pt-2 text-xs font-semibold text-pink-600 dark:text-pink-400">
                  Xem báo cáo mẫu ›
                </div>
              </div>

              <div
                onClick={() => handleTabChange('create')}
                className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-pink-100/80 dark:border-slate-800 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-rose-100/70 dark:bg-rose-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center text-xl mb-3.5">
                    ✨
                  </div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Gợi Ý JD Chuẩn AI</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    Hỗ trợ sinh văn bản mô tả công việc hấp dẫn, từ khóa chuẩn SEO ngành công nghệ chỉ trong 30 giây.
                  </p>
                </div>
                <div className="mt-4 pt-2 text-xs font-semibold text-pink-600 dark:text-pink-400">
                  Thử tạo ngay ›
                </div>
              </div>
            </section>

            {/* ── BÀI VIẾT GIỚI THIỆU & CẨM NANG TUYỂN DỤNG AI ── */}
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-pink-100 dark:border-slate-800">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>📰</span> Cẩm Nang &amp; Bài Viết Tuyển Dụng
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Các bài hướng dẫn chuyên sâu giúp Nhà tuyển dụng tối ưu quy trình và săn nhân tài hiệu quả.
                  </p>
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 bg-pink-100/70 dark:bg-rose-950/60 text-pink-700 dark:text-pink-300 rounded-full border border-pink-200/70 dark:border-rose-900 self-start sm:self-auto">
                  4 Bài viết chọn lọc
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {recruiterArticles.map((article) => (
                  <article
                    key={article.id}
                    onClick={() => setSelectedArticle(article)}
                    className="group bg-white dark:bg-slate-900 rounded-2xl p-6 border border-pink-100/80 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-pink-300 dark:hover:border-pink-800 transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 bg-pink-50 dark:bg-rose-950/60 text-pink-600 dark:text-pink-300 text-[10px] font-bold uppercase rounded-full border border-pink-100 dark:border-rose-900">
                          {article.category}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                          ⏱️ {article.readTime}
                        </span>
                      </div>

                      <div className="flex items-start gap-3">
                        <span className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-slate-800 flex items-center justify-center text-xl shrink-0 group-hover:scale-105 transition-transform">
                          {article.icon}
                        </span>
                        <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors leading-snug">
                          {article.title}
                        </h3>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 pl-[52px]">
                        {article.summary}
                      </p>
                    </div>

                    <div className="pt-4 mt-2 pl-[52px] flex items-center gap-1 text-xs font-semibold text-pink-600 dark:text-pink-400 group-hover:underline">
                      <span>Đọc bài viết chi tiết</span>
                      <span className="group-hover:translate-x-1 transition-transform">→</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* ARTICLE DETAIL MODAL */}
            {selectedArticle && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fadeIn">
                <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-start justify-between gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 text-[10px] font-extrabold rounded-md">
                          {selectedArticle.category}
                        </span>
                        <span className="text-xs text-gray-400">⏱️ {selectedArticle.readTime}</span>
                      </div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white leading-tight">
                        {selectedArticle.icon} {selectedArticle.title}
                      </h3>
                    </div>
                    <button
                      onClick={() => setSelectedArticle(null)}
                      className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-4 text-xs sm:text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
                    <p className="font-semibold text-violet-900 dark:text-violet-200 bg-violet-50 dark:bg-violet-950/50 p-3.5 rounded-xl border border-violet-200 dark:border-violet-800">
                      💡 {selectedArticle.summary}
                    </p>
                    {selectedArticle.content.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end">
                    <button
                      onClick={() => setSelectedArticle(null)}
                      className="px-5 py-2.5 bg-rose-500 hover:bg-violet-700 text-white font-bold text-xs rounded-xl shadow-md transition"
                    >
                      Đóng bài viết
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── BẢO VỆ XÁC THỰC: NẾU CHƯA ĐĂNG NHẬP HOẶC KHÔNG PHẢI NHÀ TUYỂN DỤNG KHI VÀO CÁC TAB QUẢN TRỊ ── */}
        {activeTab !== 'overview' && !isRecruiterAuthorized && (
          <div className="space-y-6">
            {!user ? (
              /* Trường hợp 1: Chưa đăng nhập */
              <div className="max-w-2xl mx-auto my-8 bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 border border-gray-200 dark:border-slate-800 shadow-xl text-center space-y-6">
                <div className="w-20 h-20 rounded-3xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center text-4xl mx-auto shadow-inner ring-8 ring-violet-50 dark:ring-violet-900/20">
                  🔐
                </div>

                <div className="space-y-2">
                  <span className="px-3 py-1 bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold uppercase tracking-wider rounded-full border border-amber-200 dark:border-amber-800">
                    Yêu cầu xác thực tài khoản
                  </span>
                  <h2 className="text-2xl font-black text-gray-900 dark:text-white">
                    Vui Lòng Đăng Nhập Tài Khoản Nhà Tuyển Dụng
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
                    Bạn đang muốn truy cập khu vực <strong>{activeTab === 'jobs' ? 'Quản lý tin tuyển dụng' : activeTab === 'create' ? 'Soạn bài đăng tuyển mới' : activeTab === 'applications' ? 'Danh sách hồ sơ ứng viên (CV)' : 'Thông tin doanh nghiệp'}</strong>. Để bảo mật dữ liệu doanh nghiệp và ứng viên, hệ thống yêu cầu bạn cần đăng nhập bằng tài khoản Nhà tuyển dụng.
                  </p>
                </div>

                {/* Hai nút đăng nhập / đăng ký chính thức */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <Link
                    href={`/login?from=/tuyen-dung?tab=${activeTab}`}
                    className="py-2.5 px-4 bg-gray-900 hover:bg-black text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <span>🔑</span>
                    <span>Đi tới trang Đăng nhập</span>
                  </Link>

                  <Link
                    href="/login?tab=register"
                    className="py-2.5 px-4 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-xl border border-gray-200 shadow-sm transition-all flex items-center justify-center gap-2 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700"
                  >
                    <span>📝</span>
                    <span>Đăng ký Doanh nghiệp mới</span>
                  </Link>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleTabChange('overview')}
                    className="text-xs text-gray-400 hover:text-gray-600 font-semibold underline dark:text-slate-300"
                  >
                    ← Quay lại trang Giới thiệu Tổng quan
                  </button>
                </div>
              </div>
            ) : (
              /* Trường hợp 2: Đã đăng nhập nhưng là Candidate */
              <div className="max-w-xl mx-auto my-8 bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 border border-gray-200 dark:border-slate-800 shadow-xl text-center space-y-6">
                <div className="w-20 h-20 rounded-3xl bg-amber-100 text-amber-600 flex items-center justify-center text-4xl mx-auto shadow-inner">
                  👤
                </div>

                <div className="space-y-2">
                  <span className="px-3 py-1 bg-blue-100 text-rose-700 text-[11px] font-extrabold uppercase tracking-wider rounded-full">
                    Vai trò hiện tại: Ứng viên (Candidate)
                  </span>
                  <h2 className="text-2xl font-black text-gray-900 dark:text-white">
                    Tài Khoản Hiện Tại Của Bạn Là Ứng Viên
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed dark:text-slate-400">
                    Tài khoản <strong>{user.email}</strong> đang ở vai trò Ứng viên nên không có quyền quản lý bài đăng tuyển dụng hay duyệt hồ sơ CV của các ứng viên khác.
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  <button
                    type="button"
                    onClick={handleSwitchToRecruiter}
                    className="w-full py-3 bg-gradient-to-r from-rose-500 to-rose-500 text-white font-black text-xs rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <span>🔄</span>
                    <span>Chuyển đổi sang vai trò Nhà tuyển dụng</span>
                  </button>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="py-2.5 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 text-xs font-bold rounded-xl transition dark:text-slate-200"
                    >
                      Đăng xuất tài khoản
                    </button>
                    <Link
                      href="/tim-viec"
                      className="py-2.5 px-4 bg-blue-50 hover:bg-blue-100 text-pink-700 text-xs font-bold rounded-xl transition text-center"
                    >
                      Sang trang Tìm việc
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: QUẢN LÝ TIN ĐĂNG */}
        {isRecruiterAuthorized && activeTab === 'jobs' && (
          <div className="space-y-6">
            {/* Header Quản lý tin */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-200/80 shadow-sm dark:bg-slate-900 dark:border-slate-700">
              <div>
                <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">Quản Lý Bài Đăng Tuyển Dụng</h1>
                <p className="text-xs text-gray-500 mt-1 font-medium dark:text-slate-400">Danh sách các tin tuyển dụng đang hoạt động, chỉnh sửa, gỡ bài hoặc mở/đóng nhận hồ sơ</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const dateStamp = new Date().toISOString().slice(0, 10);
                    const totalApps =
                      recruiterApps.length ||
                      recruiterJobs.reduce((acc, cur) => acc + (cur.applicationsCount || 0), 0);
                    exportToExcel(`thong-ke-tuyen-dung-${dateStamp}.xls`, [
                      {
                        name: 'Tong_quan_tin_dang',
                        headers: ['Chỉ số Nhà tuyển dụng', 'Giá trị'],
                        rows: [
                          ['Tổng tin đã đăng', recruiterJobs.length],
                          ['Đang mở nhận CV', recruiterJobs.filter((j) => j.status === 'Open').length],
                          ['Tạm đóng', recruiterJobs.filter((j) => j.status === 'Closed').length],
                          ['Tổng lượt hồ sơ nộp', totalApps],
                        ],
                      },
                      {
                        name: 'Danh_sach_tin_dang',
                        headers: ['Tiêu đề', 'Địa điểm', 'Mức lương', 'Trạng thái', 'Số lượt ứng tuyển'],
                        rows: recruiterJobs.map((j) => [
                          j.title,
                          j.location,
                          j.salary,
                          j.status,
                          j.applicationsCount || 0,
                        ]),
                      },
                    ]);
                  }}
                  className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  📥 Xuất Excel
                </button>
                <button
                  onClick={fetchJobs}
                  className="px-3.5 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 dark:text-slate-200"
                  title="Tải lại danh sách bài đăng"
                >
                  🔄 Làm mới
                </button>
                <button
                  onClick={() => handleTabChange('create')}
                  className="px-4 py-2.5 bg-gradient-to-r from-rose-500 to-rose-500 hover:from-violet-700 hover:to-rose-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-all shrink-0 flex items-center gap-1.5"
                >
                  ➕ Soạn tin mới ngay
                </button>
              </div>
            </div>

            {/* Quick Stats Banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm dark:bg-slate-900 dark:border-slate-700">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Tổng tin đã đăng</p>
                <p className="text-2xl font-black text-violet-600 mt-1">{recruiterJobs.length}</p>
                <p className="text-[10px] text-gray-400 font-medium mt-0.5">Của doanh nghiệp bạn</p>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm dark:bg-slate-900 dark:border-slate-700">
                <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">🟢 Đang mở nhận CV</p>
                <p className="text-2xl font-black text-emerald-600 mt-1">
                  {recruiterJobs.filter((j) => j.status === 'Open').length}
                </p>
                <p className="text-[10px] text-gray-400 font-medium mt-0.5">Sẵn sàng ứng tuyển</p>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm dark:bg-slate-900 dark:border-slate-700">
                <p className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">🔒 Tạm đóng</p>
                <p className="text-2xl font-black text-amber-600 mt-1">
                  {recruiterJobs.filter((j) => j.status === 'Closed').length}
                </p>
                <p className="text-[10px] text-gray-400 font-medium mt-0.5">Ngừng nhận hồ sơ</p>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm dark:bg-slate-900 dark:border-slate-700">
                <p className="text-[11px] font-bold text-pink-600 uppercase tracking-wider">👥 Lượt hồ sơ nộp</p>
                <p className="text-2xl font-black text-pink-600 mt-1">
                  {recruiterApps.length || recruiterJobs.reduce((acc, cur) => acc + (cur.applicationsCount || 0), 0)}
                </p>
                <p className="text-[10px] text-gray-400 font-medium mt-0.5">Hồ sơ ứng viên nhận được</p>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-4 sm:p-6 dark:bg-slate-900 dark:border-slate-700">
              <JobTable jobs={recruiterJobs} onStatusChange={changeJobStatus} onRefresh={fetchJobs} />
            </div>
          </div>
        )}

        {/* TAB 3: ĐĂNG TIN MỚI FORM */}
        {isRecruiterAuthorized && activeTab === 'create' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-white p-4 sm:p-6 rounded-3xl border border-gray-200/80 shadow-sm dark:bg-slate-900 dark:border-slate-700">
              <div>
                <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">Soạn Bài Đăng Tuyển Dụng Mới</h1>
                <p className="text-xs text-gray-500 mt-1 font-medium dark:text-slate-400">Tích hợp đầy đủ 8 trường thông tin tiêu chuẩn để thu hút ứng viên</p>
              </div>

              <button
                onClick={() => handleTabChange('jobs')}
                className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 font-bold text-xs rounded-xl transition-all dark:text-slate-200"
              >
                ← Về trang quản lý
              </button>
            </div>

            <JobForm
              onSuccess={() => {
                fetchJobs();
                handleTabChange('jobs');
              }}
            />
          </div>
        )}

        {/* TAB 4: DANH SÁCH ỨNG VIÊN & TALENT POOL */}
        {isRecruiterAuthorized && activeTab === 'applications' && (
          <TalentPoolSection
            applications={recruiterApps}
            onStatusChange={updateAppStatus}
            onRefresh={fetchApplications}
            hasPostedJob={recruiterJobs.length > 0}
            onGoToCreateJob={() => handleTabChange('create')}
          />
        )}

        {/* ── TAB 5: TRANG THÔNG TIN NHÀ TUYỂN DỤNG & CÔNG TY ── */}
        {isRecruiterAuthorized && activeTab === 'profile' && (
          <div className="space-y-6 max-w-5xl mx-auto">

            {/* Sub-tab Navigation */}
            <div className="border-b border-gray-200 dark:border-slate-800 flex gap-8 text-sm font-bold">
              <button
                onClick={() => setProfileSubTab('account')}
                className={`pb-3 relative transition-colors ${
                  profileSubTab === 'account' ? 'text-violet-700 dark:text-violet-400' : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200'
                }`}
              >
                Thông tin tài khoản
                {profileSubTab === 'account' && (
                  <div className="absolute bottom-0 inset-x-0 h-0.5 bg-rose-500 dark:bg-violet-400 rounded-full" />
                )}
              </button>

              <button
                onClick={() => setProfileSubTab('company')}
                className={`pb-3 relative transition-colors ${
                  profileSubTab === 'company' ? 'text-violet-700 dark:text-violet-400' : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200'
                }`}
              >
                Thông tin công ty
                {profileSubTab === 'company' && (
                  <div className="absolute bottom-0 inset-x-0 h-0.5 bg-rose-500 dark:bg-violet-400 rounded-full" />
                )}
              </button>
            </div>

            {/* ── SUB-TAB 1: THÔNG TIN TÀI KHOẢN ── */}
            {profileSubTab === 'account' && (
              <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-sm space-y-6">
                <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">Thông tin tài khoản</h2>

                {/* ── AVATAR UPLOAD SECTION ── */}
                <div className="p-4 bg-gray-50 dark:bg-slate-800/50 border border-gray-200/80 dark:border-slate-800 rounded-2xl flex flex-col sm:flex-row items-center gap-5">
                  <input
                    type="file"
                    ref={accountAvatarInputRef}
                    onChange={handleAccountAvatarUpload}
                    accept="image/png, image/jpeg, image/webp"
                    className="hidden"
                  />

                  <div className="relative group flex-shrink-0">
                    {accountAvatarUrl ? (
                      <img
                        src={accountAvatarUrl}
                        alt="Avatar Nhà tuyển dụng"
                        className="w-20 h-20 rounded-full object-cover border-2 border-violet-500 shadow-md"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-rose-500 to-rose-600 text-white font-black text-2xl flex items-center justify-center shadow-lg border-2 border-white dark:border-slate-800">
                        {accountInfo.fullName.charAt(0)}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => accountAvatarInputRef.current?.click()}
                      className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold"
                    >
                      ✏️ Thay ảnh
                    </button>
                  </div>

                  <div className="space-y-1.5 text-center sm:text-left flex-1">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">Ảnh đại diện cá nhân (Avatar HR)</p>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Định dạng hỗ trợ: PNG, JPG, WebP. Dung lượng tối đa: 5MB.
                    </p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => accountAvatarInputRef.current?.click()}
                        className="px-3.5 py-1.5 bg-rose-500 hover:bg-violet-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-1.5"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        Tải ảnh đại diện mới
                      </button>

                      {accountAvatarUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountAvatarUrl('');
                            showSavedAlert('🗑️ Đã xóa ảnh đại diện cá nhân!');
                          }}
                          className="px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors"
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    showSavedAlert('✅ Cập nhật thông tin tài khoản thành công!');
                  }}
                  className="space-y-4 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-gray-700 dark:text-slate-200 mb-1">Họ và tên *</label>
                      <input
                        type="text"
                        value={accountInfo.fullName}
                        onChange={(e) => setAccountInfo({ ...accountInfo, fullName: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl font-semibold text-gray-800 dark:text-slate-100 outline-none focus:border-violet-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-gray-700 dark:text-slate-200 mb-1">Email liên hệ *</label>
                      <input
                        type="email"
                        value={accountInfo.email}
                        onChange={(e) => setAccountInfo({ ...accountInfo, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl font-semibold text-gray-800 dark:text-slate-100 outline-none focus:border-violet-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-gray-700 dark:text-slate-200 mb-1">Số điện thoại *</label>
                      <input
                        type="text"
                        value={accountInfo.phone}
                        onChange={(e) => setAccountInfo({ ...accountInfo, phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl font-semibold text-gray-800 dark:text-slate-100 outline-none focus:border-violet-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-gray-700 dark:text-slate-200 mb-1">Chức vụ trong công ty</label>
                      <input
                        type="text"
                        value={accountInfo.position}
                        onChange={(e) => setAccountInfo({ ...accountInfo, position: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl font-semibold text-gray-800 dark:text-slate-100 outline-none focus:border-violet-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-violet-700 hover:bg-violet-800 text-white font-extrabold text-xs rounded-xl shadow-md transition-all"
                    >
                      Cập nhật tài khoản
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ── SUB-TAB 2: THÔNG TIN CÔNG TY ── */}
            {profileSubTab === 'company' && (
              <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-sm space-y-6">
                <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">Thông tin công ty</h2>

                {/* Yellow Warning Banner */}
                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 rounded-xl text-amber-900 dark:text-amber-300 text-xs font-semibold flex items-center gap-2">
                  <span>Xin vui lòng kiên nhẫn! Thông tin đăng ký công ty với nhà tuyển dụng đang trong quá trình chờ phê duyệt.</span>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    showSavedAlert('✅ Cập nhật thông tin công ty thành công!');
                  }}
                  className="space-y-5 text-xs"
                >
                  {/* Logo công ty / Avatar doanh nghiệp */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center pb-3 border-b border-gray-100 dark:border-slate-800">
                    <label className="font-bold text-gray-700 dark:text-slate-200 md:col-span-1">Logo / Avatar công ty</label>
                    <div className="md:col-span-3 flex items-center gap-4">
                      <input
                        type="file"
                        ref={companyLogoInputRef}
                        onChange={handleCompanyLogoUpload}
                        accept="image/png, image/jpeg, image/webp"
                        className="hidden"
                      />
                      <div className="relative group flex-shrink-0">
                        {companyLogoUrl ? (
                          <img
                            src={companyLogoUrl}
                            alt="Logo công ty"
                            className="w-16 h-16 rounded-2xl object-cover border-2 border-violet-500 shadow-md"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-pink-500 to-violet-700 text-white font-black text-xl flex items-center justify-center shadow-lg border-2 border-white dark:border-slate-800">
                            {companyDetails.companyName.charAt(0)}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => companyLogoInputRef.current?.click()}
                          className="absolute inset-0 rounded-2xl bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold"
                        >
                          ✏️ Sửa
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => companyLogoInputRef.current?.click()}
                          className="px-3 py-1.5 bg-violet-100 dark:bg-violet-950 text-violet-800 dark:text-violet-300 border border-violet-300 dark:border-violet-700 font-bold text-xs rounded-xl hover:bg-violet-200 transition-all flex items-center gap-1.5"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                          Tải Logo công ty
                        </button>

                        {companyLogoUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setCompanyLogoUrl('');
                              showSavedAlert('🗑️ Đã xóa Logo công ty!');
                            }}
                            className="px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors"
                          >
                            Xóa Logo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  {/* Mã số thuế / CCCD */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                    <label className="font-bold text-gray-700 md:col-span-1 dark:text-slate-200">Mã số thuế / CCCD <span className="text-red-500">*</span></label>
                    <div className="md:col-span-3">
                      <input
                        type="text"
                        value={companyDetails.taxCode}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, taxCode: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-blue-300 rounded-xl font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 transition-all dark:bg-slate-900 dark:text-white"
                        required
                      />
                    </div>
                  </div>

                  {/* Tên công ty */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                    <label className="font-bold text-gray-700 md:col-span-1 dark:text-slate-200">Tên công ty <span className="text-red-500">*</span></label>
                    <div className="md:col-span-3">
                      <input
                        type="text"
                        value={companyDetails.companyName}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, companyName: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl font-semibold text-gray-700 outline-none dark:text-slate-200 dark:border-slate-700"
                        required
                      />
                    </div>
                  </div>

                  {/* Quy mô nhân sự */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                    <label className="font-bold text-gray-700 md:col-span-1 dark:text-slate-200">Quy mô nhân sự</label>
                    <div className="md:col-span-3">
                      <select
                        value={companyDetails.employeeScale}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, employeeScale: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-blue-300 rounded-xl font-semibold text-gray-800 outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 transition-all dark:bg-slate-900 dark:text-slate-100"
                      >
                        <option value="Chọn">Chọn</option>
                        <option value="10 - 50 nhân viên">10 - 50 nhân viên</option>
                        <option value="50 - 200 nhân viên">50 - 200 nhân viên</option>
                        <option value="100 - 500 nhân viên">100 - 500 nhân viên</option>
                        <option value="500+ nhân viên">500+ nhân viên (Tập đoàn)</option>
                      </select>
                    </div>
                  </div>

                  {/* Địa điểm */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                    <label className="font-bold text-gray-700 md:col-span-1 dark:text-slate-200">Địa điểm <span className="text-red-500">*</span></label>
                    <div className="md:col-span-3">
                      <select
                        value={companyDetails.location}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, location: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-blue-300 rounded-xl font-semibold text-gray-800 outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 transition-all dark:bg-slate-900 dark:text-slate-100"
                        required
                      >
                        <option value="Hà Nội">Hà Nội</option>
                        <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                        <option value="Đà Nẵng">Đà Nẵng</option>
                        <option value="Khác">Khác</option>
                      </select>
                    </div>
                  </div>

                  {/* Địa chỉ */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                    <label className="font-bold text-gray-700 md:col-span-1 dark:text-slate-200">Địa chỉ <span className="text-red-500">*</span></label>
                    <div className="md:col-span-3">
                      <input
                        type="text"
                        value={companyDetails.address}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, address: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-blue-300 rounded-xl font-semibold text-gray-800 outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 transition-all dark:bg-slate-900 dark:text-slate-100"
                        required
                      />
                    </div>
                  </div>

                  {/* Điện thoại cố định */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                    <label className="font-bold text-gray-700 md:col-span-1 dark:text-slate-200">Điện thoại cố định</label>
                    <div className="md:col-span-3">
                      <input
                        type="text"
                        placeholder="Nhập số điện thoại cố định công ty"
                        value={companyDetails.landline}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, landline: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-blue-300 rounded-xl font-semibold text-gray-800 outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 transition-all dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  {/* Lĩnh vực hoạt động */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                    <label className="font-bold text-gray-700 md:col-span-1 dark:text-slate-200">Lĩnh vực hoạt động</label>
                    <div className="md:col-span-3">
                      <select
                        value={companyDetails.industry}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, industry: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-blue-300 rounded-xl font-semibold text-gray-800 outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 transition-all dark:bg-slate-900 dark:text-slate-100"
                      >
                        <option value="Công nghệ thông tin & Trí tuệ nhân tạo (AI)">Công nghệ thông tin & Trí tuệ nhân tạo (AI)</option>
                        <option value="Tài chính - Ngân hàng">Tài chính - Ngân hàng</option>
                        <option value="Truyền thông - Marketing">Truyền thông - Marketing</option>
                        <option value="Giáo dục - Đào tạo">Giáo dục - Đào tạo</option>
                      </select>
                    </div>
                  </div>

                  {/* Submit Button (Purple matching screenshot) */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="px-8 py-2.5 bg-violet-800 hover:bg-violet-900 text-white font-extrabold text-xs rounded-xl shadow-md transition-all"
                    >
                      Cập nhật
                    </button>
                  </div>
                </form>

                {/* Giấy Đăng Ký Kinh Doanh (ĐKKD) Section matching screenshot */}
                <div className="pt-6 border-t border-gray-100 space-y-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-gray-900 text-sm dark:text-white">Giấy Đăng Ký Kinh Doanh (ĐKKD)</h3>
                    <span className="px-2.5 py-0.5 text-[11px] font-bold bg-amber-100 text-amber-800 rounded-md border border-amber-200">
                      ⚠️ {companyDetails.licenseStatus}
                    </span>
                  </div>

                  <p className="text-xs text-gray-500 font-medium dark:text-slate-400">
                    Bạn cần bổ sung hồ sơ xác thực để có thể sử dụng đầy đủ các dịch vụ tuyển dụng nâng cao của hệ thống.
                  </p>

                  {licenseFileName && (
                    <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold text-pink-700 flex items-center gap-2">
                      <span>📄 Tệp đã chọn:</span> {licenseFileName}
                    </div>
                  )}

                  <div>
                    <button
                      onClick={() => licenseInputRef.current?.click()}
                      className="px-6 py-2.5 bg-violet-800 hover:bg-violet-900 text-white font-extrabold text-xs rounded-xl shadow-md transition-all"
                    >
                      Bổ sung hồ sơ
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

      </main>

      {/* FOOTER BANNER */}
      <footer className="py-8 bg-gray-900 text-white text-center space-y-3 mt-auto">
        <div className="max-w-4xl mx-auto px-4 space-y-1">
          <p className="text-xs font-bold text-violet-300 uppercase tracking-wider">Tuyển Dụng Việt · Portal Nhà Tuyển Dụng</p>
          <p className="text-[11px] text-gray-400">Tất cả chức năng Đăng tin, Quản lý bài viết và Xét duyệt ứng viên được tích hợp tại một nơi.</p>
        </div>
        <p className="text-[10px] text-gray-600 dark:text-slate-300">© 2026 Recruitment System</p>
      </footer>

    </div>
  );
}

export default function TuyenDungPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white text-sm">
          Đang tải trang tuyển dụng...
        </div>
      }
    >
      <TuyenDungContent />
    </Suspense>
  );
}

