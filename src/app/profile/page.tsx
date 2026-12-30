'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authStorage } from '@/core/storage/auth.storage';
import { User } from '@/types/common';
import { Input } from '@/components/common/Input';
import { Textarea } from '@/components/common/Textarea';
import { Button } from '@/components/common/Button';
import { ThemeToggle, BrandLogo, NotificationBell } from '@/components/common';
import { PublicNavLinks } from '@/components/layout/PublicNavLinks';
import { FooterLinksSection } from '@/features/jobs/components/FooterLinksSection';
import { mockJobs, JobItem } from '@/features/jobs/data/mockJobs';
import { jobStorage } from '@/features/jobs/utils/jobStorage';
import { cvStorage, readCvFile, StoredCvData } from '@/lib/ai/cvStorage';

interface UserProfileData {
  fullName: string;
  email: string;
  phone: string;
  title: string;
  location: string;
  bio: string;
  skills: string;
  experience: string;
  education: string;
}

interface AppliedJobItem {
  id: string;
  jobId: string;
  title: string;
  companyName: string;
  location: string;
  salary: number;
  employmentType: string;
  appliedDate: string;
  status: 'Đã tiếp nhận' | 'AI Đánh giá cao' | 'Mời phỏng vấn' | 'Từ chối';
  aiScore: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'cv' | 'applied' | 'favorites' | 'vip' | 'security'>('cv');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // VIP Management state
  const [vipLoading, setVipLoading] = useState(false);
  const [vipActivePackages, setVipActivePackages] = useState<
    Array<{
      transactionCode: string;
      packageId: string;
      packageName: string;
      cycleLabel: string;
      paymentMethod: string;
      finalPrice: number;
      activatedAt: string;
      expiresAt: string;
      remainingDays: number;
    }>
  >([]);
  const [vipHistory, setVipHistory] = useState<
    Array<{
      transactionCode: string;
      packageName: string;
      paymentMethod: string;
      finalPrice: number;
      status: string;
      createdAt: string;
    }>
  >([]);
  const [cancellingVipCode, setCancellingVipCode] = useState<string | null>(null);
  const [vipNotice, setVipNotice] = useState<string | null>(null);

  // Interactive status & visibility preferences
  const [jobSearchActive, setJobSearchActive] = useState(true);
  const [allowRecruiterSearch, setAllowRecruiterSearch] = useState(true);
  const [hideCurrentCompany, setHideCurrentCompany] = useState(true);
  const [emailJobAlerts, setEmailJobAlerts] = useState(true);

  // Jobs & Applications state
  const [postedJobs, setPostedJobs] = useState<JobItem[]>([]);
  const [favoriteJobs, setFavoriteJobs] = useState<JobItem[]>([]);
  const [appliedJobs, setAppliedJobs] = useState<AppliedJobItem[]>([]);
  const [loadingApps, setLoadingApps] = useState(true);

  // Form states (mặc định để trắng cho tài khoản mới)
  const [formData, setFormData] = useState<UserProfileData>({
    fullName: '',
    email: '',
    phone: '',
    title: '',
    location: '',
    bio: '',
    skills: '',
    experience: '',
    education: '',
  });
  const [profileErrors, setProfileErrors] = useState<Partial<Record<keyof UserProfileData, string>>>({});
  const [profileLoaded, setProfileLoaded] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // CV Upload state
  const [cvFile, setCvFile] = useState<StoredCvData | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Candidate Avatar Upload State
  const [candidateAvatarUrl, setCandidateAvatarUrl] = useState<string>('');
  const candidateAvatarInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedStatus = localStorage.getItem('candidate_job_search_active');
    if (savedStatus !== null) setJobSearchActive(savedStatus === 'true');
  }, []);

  const handleCandidateAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('Dung lượng ảnh đại diện tối đa là 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setCandidateAvatarUrl(result);
      if (user?.email) {
        localStorage.setItem(`candidate_avatar_url_${user.email.toLowerCase()}`, result);
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCandidateAvatar = () => {
    setCandidateAvatarUrl('');
    if (user?.email) {
      localStorage.removeItem(`candidate_avatar_url_${user.email.toLowerCase()}`);
    }
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  useEffect(() => {
    const currentUser = authStorage.getUser();
    if (!currentUser) {
      router.push('/login?from=/profile');
      return;
    }
    setUser(currentUser);
    const savedAvatar = localStorage.getItem(`candidate_avatar_url_${currentUser.email.toLowerCase()}`);
    if (savedAvatar) {
      setCandidateAvatarUrl(savedAvatar);
    } else if (currentUser.avatar) {
      setCandidateAvatarUrl(currentUser.avatar);
    } else {
      setCandidateAvatarUrl('');
    }

    // 1. Load local first (instant) - để trắng nếu người dùng mới chưa cập nhật
    const savedProfile = cvStorage.getProfile(currentUser.email);
    const initialProfile: UserProfileData = {
      fullName: savedProfile?.fullName || '',
      email: currentUser.email,
      phone: savedProfile?.phone || '',
      title: savedProfile?.title || '',
      location: savedProfile?.location || '',
      bio: savedProfile?.bio || '',
      skills: savedProfile?.skills || '',
      experience: savedProfile?.experience || '',
      education: savedProfile?.education || '',
    };
    setFormData(initialProfile);

    const p = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const explicitTab = p?.get('tab');
    const isMissingInitial =
      !initialProfile.fullName.trim() ||
      !initialProfile.phone.trim() ||
      !initialProfile.title.trim() ||
      !initialProfile.location.trim() ||
      !initialProfile.skills.trim();
    if (!explicitTab && isMissingInitial) {
      setActiveTab('info');
    }

    const savedCv = cvStorage.getCv(currentUser.email);
    if (savedCv) setCvFile(savedCv);

    // 2. Sync from DB (merge fresher data)
    cvStorage
      .syncFromDb(currentUser.email)
      .then((dbData) => {
        if (!dbData) return;
        if (dbData.profile) {
          const synced: UserProfileData = {
            fullName: dbData.profile.fullName || '',
            email: currentUser.email,
            phone: dbData.profile.phone || '',
            title: dbData.profile.title || '',
            location: dbData.profile.location || '',
            bio: dbData.profile.bio || '',
            skills: dbData.profile.skills || '',
            experience: dbData.profile.experience || '',
            education: dbData.profile.education || '',
          };
          setFormData(synced);
          const isMissingDb =
            !synced.fullName.trim() ||
            !synced.phone.trim() ||
            !synced.title.trim() ||
            !synced.location.trim() ||
            !synced.skills.trim();
          if (!explicitTab && isMissingDb) {
            setActiveTab('info');
          }
        }
        if (dbData.cv && dbData.cv.name) {
          setCvFile(dbData.cv);
        }
      })
      .catch(() => { })
      .finally(() => setProfileLoaded(true));

    // Check tab query param
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const tabParam = p.get('tab');
      if (tabParam && ['info', 'cv', 'applied', 'favorites', 'vip', 'security'].includes(tabParam)) {
        setActiveTab(tabParam as 'info' | 'cv' | 'applied' | 'favorites' | 'vip' | 'security');
      }
    }

    // Load user VIP transactions & active packages
    if (currentUser.email) {
      setVipLoading(true);
      fetch(`/api/vip-transactions?email=${encodeURIComponent(currentUser.email)}`)
        .then((r) => r.json())
        .then((json) => {
          if (json?.success && json.data) {
            setVipActivePackages(Array.isArray(json.data.activePackages) ? json.data.activePackages : []);
            setVipHistory(Array.isArray(json.data.userTransactions) ? json.data.userTransactions : []);
          }
        })
        .catch(() => {})
        .finally(() => setVipLoading(false));
    }

    // Load jobs & applications
    Promise.all([
      fetch('/api/jobs').then((r) => r.json()).catch(() => ({ success: true, data: mockJobs })),
      fetch('/api/applications').then((r) => r.json()).catch(() => ({ success: true, data: [] })),
    ]).then(([jobsRes, appsRes]) => {
      const loadedJobs: JobItem[] = jobsRes.success && jobsRes.data ? jobsRes.data : mockJobs;
      setPostedJobs(loadedJobs);

      const loadedApps = appsRes.success && appsRes.data ? appsRes.data : [];
      const appliedIds = jobStorage.getAppliedJobIds(currentUser.email);
      const favoriteIds = jobStorage.getFavoriteJobIds(currentUser.email);

      setFavoriteJobs(loadedJobs.filter((j) => favoriteIds.includes(j.id)));

      const candidateApps = loadedApps.filter(
        (a: { candidateEmail?: string }) => a.candidateEmail?.toLowerCase() === currentUser.email.toLowerCase()
      );

      const appliedList: AppliedJobItem[] = [];
      const seenJobIds = new Set<string>();

      candidateApps.forEach((app: { id?: string; jobId: string; jobTitle?: string; appliedAt?: string; status?: string }) => {
        seenJobIds.add(app.jobId);
        const targetJob = loadedJobs.find((j) => j.id === app.jobId);
        appliedList.push({
          id: app.id || `app-${app.jobId}`,
          jobId: app.jobId,
          title: app.jobTitle || targetJob?.title || 'Vị trí đã ứng tuyển',
          companyName: targetJob?.companyName || 'Công ty Tuyển dụng Đối tác',
          location: targetJob?.location || 'Toàn quốc',
          salary: targetJob?.salary || 25000000,
          employmentType: targetJob?.employmentType || 'Full-time',
          appliedDate: app.appliedAt || new Date().toISOString(),
          status:
            app.status === 'Approved'
              ? 'Mời phỏng vấn'
              : app.status === 'Reviewed'
              ? 'AI Đánh giá cao'
              : app.status === 'Rejected'
              ? 'Từ chối'
              : 'Đã tiếp nhận',
          aiScore: 88 + (app.jobId.charCodeAt(0) % 10),
        });
      });

      appliedIds.forEach((jobId) => {
        if (!seenJobIds.has(jobId)) {
          seenJobIds.add(jobId);
          const targetJob = loadedJobs.find((j) => j.id === jobId) || mockJobs.find((j) => j.id === jobId);
          appliedList.push({
            id: `app-local-${jobId}`,
            jobId,
            title: targetJob?.title || 'Vị trí đã ứng tuyển',
            companyName: targetJob?.companyName || 'Công ty Tuyển dụng Đối tác',
            location: targetJob?.location || 'Toàn quốc',
            salary: targetJob?.salary || 25000000,
            employmentType: targetJob?.employmentType || 'Full-time',
            appliedDate: new Date().toISOString(),
            status: 'Đã tiếp nhận',
            aiScore: 85 + (jobId.length % 12),
          });
        }
      });

      setAppliedJobs(appliedList);
      setLoadingApps(false);
    }).catch(() => {
      setLoadingApps(false);
    });
  }, [router]);

  const handleRemoveFavorite = (jobId: string) => {
    if (!user) return;
    jobStorage.toggleFavorite(jobId, user.email);
    setFavoriteJobs((prev) => prev.filter((j) => j.id !== jobId));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadProgress(30);

    try {
      const parsedCv = await readCvFile(file);
      setUploadProgress(80);
      setTimeout(() => {
        setUploadProgress(100);
        setUploading(false);
        setCvFile(parsedCv);
        cvStorage.saveCvToDb(parsedCv, user?.email);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }, 250);
    } catch {
      setUploading(false);
    }
  };

  const handleRemoveCv = () => {
    setCvFile(null);
    cvStorage.removeCvFromDb(user?.email);
  };

  const handleChange = (field: keyof UserProfileData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (profileErrors[field]) {
      setProfileErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const isProfileIncomplete = useMemo(() => {
    return (
      !formData.fullName.trim() ||
      !formData.phone.trim() ||
      !formData.title.trim() ||
      !formData.location.trim() ||
      !formData.skills.trim()
    );
  }, [formData.fullName, formData.phone, formData.title, formData.location, formData.skills]);

  const handleSaveInfo = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Partial<Record<keyof UserProfileData, string>> = {};
    if (!formData.fullName.trim()) errs.fullName = 'Vui lòng nhập Họ và tên.';
    if (!formData.phone.trim()) errs.phone = 'Vui lòng nhập Số điện thoại.';
    if (!formData.title.trim()) errs.title = 'Vui lòng nhập Chức danh chuyên môn.';
    if (!formData.location.trim()) errs.location = 'Vui lòng nhập Tỉnh / Thành phố.';
    if (!formData.skills.trim()) errs.skills = 'Vui lòng nhập ít nhất 1 Kỹ năng chuyên môn.';

    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      return;
    }

    setProfileErrors({});
    cvStorage.saveProfileToDb(formData, user?.email);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!currentPassword) {
      setPasswordError('Vui lòng nhập mật khẩu hiện tại');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Mật khẩu xác nhận không khớp');
      return;
    }
    setSaveSuccess(true);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const formatSalary = (salary: number) => {
    const m = salary / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)} triệu`;
  };

  const handleLogout = () => {
    authStorage.clearAuth();
    localStorage.removeItem('active_role');
    router.push('/login');
  };

  const skillChips = useMemo(
    () =>
      formData.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [formData.skills]
  );

  const experienceLines = useMemo(
    () =>
      formData.experience
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    [formData.experience]
  );

  // Dynamic AI profile completeness score
  const profileScore = useMemo(() => {
    let score = 35;
    if (formData.fullName.trim()) score += 10;
    if (formData.title.trim()) score += 10;
    if (skillChips.length >= 3) score += 15;
    if (formData.experience.trim()) score += 10;
    if (cvFile) score += 20;
    return Math.min(100, score);
  }, [formData.fullName, formData.title, skillChips.length, formData.experience, cvFile]);

  const strokeDashoffset = useMemo(() => {
    const circumference = 263.89;
    return circumference - (profileScore / 100) * circumference;
  }, [profileScore]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#f9f9ff] dark:bg-slate-950 font-sans text-gray-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* ── HEADER NAVBAR ── */}
      <header className="sticky top-0 z-50 bg-white/85 dark:bg-slate-900/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-pink-100/60 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 md:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 lg:gap-8 min-w-0">
            <BrandLogo variant="candidate" subtitle="Cổng Ứng Viên" />
            <PublicNavLinks />
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle showLabel={false} />
            <NotificationBell />

            <button
              id="profile-header-download-btn"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('open-pwa-install'));
                }
              }}
              className="hidden sm:inline-flex px-3.5 py-2 bg-pink-50 dark:bg-slate-800 hover:bg-pink-100 text-pink-600 dark:text-pink-400 text-xs font-bold rounded-xl transition-colors items-center gap-1.5 border border-pink-100 dark:border-slate-700"
            >
              <span>📲</span>
              <span>App (PWA)</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-full hover:bg-pink-50 dark:hover:bg-slate-800 transition-colors border border-pink-100 dark:border-slate-700"
              >
                {candidateAvatarUrl ? (
                  <img src={candidateAvatarUrl} alt="Avatar" className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#b10e6b] to-pink-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                    {user.email.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="hidden md:flex flex-col text-left">
                  <span className="text-xs font-bold text-gray-800 dark:text-slate-100 max-w-[130px] truncate leading-tight">
                    {formData.fullName || user.email.split('@')[0]}
                  </span>
                  <span className="text-[10px] text-gray-500 dark:text-slate-400 max-w-[130px] truncate">
                    {user.email}
                  </span>
                </div>
                <span className="text-xs text-gray-400">▾</span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-pink-100 dark:border-slate-800 py-1.5 z-50 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-pink-50 dark:border-slate-800 bg-rose-50/40 dark:bg-slate-800/60">
                    <p className="text-xs font-bold text-gray-800 dark:text-slate-100 truncate">
                      {formData.fullName || user.email.split('@')[0]}
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate">{user.email}</p>
                  </div>
                  <Link
                    href="/tim-viec"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                  >
                    <span>💼</span>
                    <span>Tìm việc làm</span>
                  </Link>
                  <Link
                    href="/goi-y-ai"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                  >
                    <span>⚡</span>
                    <span>Gợi Ý Việc Làm AI</span>
                  </Link>
                  <Link
                    href="/tao-cv"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                  >
                    <span>✨</span>
                    <span>Tạo CV Online (AI)</span>
                  </Link>
                  <button
                    id="profile-header-logout-btn"
                    onClick={handleLogout}
                    className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold border-t border-pink-50 dark:border-slate-800 mt-1"
                  >
                    <span>🚪</span>
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="xl:hidden px-3 pb-2 flex justify-center">
          <PublicNavLinks mobileVariant />
        </div>
      </header>

      {/* ── MAIN WORKSPACE ── */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-12 relative">
        <div className="absolute top-10 left-1/3 w-96 h-96 bg-pink-200/30 dark:bg-pink-900/10 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute top-96 right-10 w-80 h-80 bg-rose-200/30 dark:bg-rose-900/10 rounded-full blur-3xl pointer-events-none -z-10" />

        {/* Success Alert Toast */}
        {saveSuccess && (
          <div className="mb-5 p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center gap-3 text-emerald-800 dark:text-emerald-300 text-sm font-medium">
            <span>✅</span>
            <span>Lưu thông tin thành công! Các thay đổi của bạn đã được đồng bộ.</span>
          </div>
        )}

        {/* Required Profile Update Banner for new / incomplete accounts */}
        {profileLoaded && isProfileIncomplete && (
          <div className="mb-5 p-4 bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-700 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 dark:text-amber-200 text-sm shadow-sm">
            <div className="space-y-0.5">
              <p className="font-extrabold">Yêu cầu cập nhật thông tin hồ sơ</p>
              <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                Tài khoản của bạn đang để trống thông tin. Vui lòng cập nhật đầy đủ Họ và tên, Số điện thoại, Chức danh, Địa điểm và Kỹ năng chuyên môn trước khi ứng tuyển hoặc sử dụng AI.
              </p>
            </div>
            {activeTab !== 'info' && (
              <button
                type="button"
                onClick={() => setActiveTab('info')}
                className="shrink-0 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors"
              >
                Cập nhật ngay
              </button>
            )}
          </div>
        )}

        {/* 1. BREADCRUMB & CONTEXT ROW */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-500 dark:text-slate-400">
            <Link href="/" className="hover:text-pink-600 transition-colors flex items-center gap-1">
              <span>🏠</span>
              <span>Trang Chủ</span>
            </Link>
            <span>/</span>
            <span className="text-gray-900 dark:text-white font-semibold">Hồ Sơ &amp; Quản Lý CV</span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-mono text-pink-700 dark:text-pink-300 bg-pink-100/70 dark:bg-pink-950/50 px-3 py-1 rounded-full flex items-center gap-1.5 font-semibold">
              <span className="w-2 h-2 rounded-full bg-pink-600 animate-pulse" />
              ĐỒNG BỘ CLOUD MONGODB
            </span>
            <Link
              href="/tim-viec"
              className="bg-white dark:bg-slate-900 hover:bg-pink-50 dark:hover:bg-slate-800 text-gray-800 dark:text-slate-100 text-xs sm:text-sm font-semibold px-4 py-1.5 rounded-lg border border-pink-100 dark:border-slate-700 transition-all flex items-center gap-1.5 shadow-xs"
            >
              <span>Tìm việc làm phù hợp</span>
              <span className="text-pink-600">→</span>
            </Link>
          </div>
        </div>

        {/* 2. CANDIDATE HERO SUMMARY BANNER */}
        <section className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-pink-100/60 dark:border-slate-800 p-5 md:p-7 mb-6 overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#b10e6b] via-[#d23284] to-[#ffa6b1]" />

          <input
            type="file"
            ref={candidateAvatarInputRef}
            onChange={handleCandidateAvatarUpload}
            accept="image/png, image/jpeg, image/webp"
            className="hidden"
          />

          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 mt-1">
            {/* Left: Avatar + Identity details */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0">
              <div className="relative group shrink-0">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 bg-gradient-to-tr from-[#b10e6b] to-[#ffa6b1] shadow-md">
                  {candidateAvatarUrl ? (
                    <img
                      src={candidateAvatarUrl}
                      alt="Avatar Ứng viên"
                      className="w-full h-full object-cover rounded-full bg-pink-50"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center text-white text-3xl font-extrabold">
                      {user.email.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => candidateAvatarInputRef.current?.click()}
                  className="absolute inset-1 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-bold cursor-pointer"
                >
                  <span>📷 Sửa ảnh</span>
                </button>
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
                    {formData.fullName || user.email.split('@')[0]}
                  </h1>
                  <span className="bg-pink-100 dark:bg-pink-950/60 text-pink-800 dark:text-pink-300 text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                    ✓ ĐÃ XÁC THỰC
                  </span>
                  <span className="bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                    {user.role === 'Candidate' ? 'ỨNG VIÊN' : user.role}
                  </span>
                </div>

                <p className="text-base sm:text-lg text-[#b10e6b] dark:text-pink-400 font-semibold truncate">
                  {formData.title || 'Chưa cập nhật chức danh chuyên môn'}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-500 dark:text-slate-400 text-xs sm:text-sm pt-0.5">
                  <span className="font-mono">✉️ {user.email}</span>
                  <span className="font-mono">📞 {formData.phone || 'Chưa cập nhật SĐT'}</span>
                  <span>📍 {formData.location || 'Chưa cập nhật địa điểm'}</span>
                </div>
              </div>
            </div>

            {/* Right: Job Search Status Switch & Action CTAs */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 w-full lg:w-auto shrink-0 bg-pink-50/50 dark:bg-slate-800/50 lg:bg-transparent p-4 lg:p-0 rounded-xl">
              <div className="flex items-center gap-3 bg-white dark:bg-slate-800 px-4 py-2 rounded-full shadow-xs border border-pink-100 dark:border-slate-700">
                <div className="flex flex-col text-left lg:text-right">
                  <span className="text-[10px] text-gray-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                    Trạng thái tìm việc
                  </span>
                  <span className="text-xs font-semibold text-[#b10e6b] dark:text-pink-400 flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${jobSearchActive ? 'bg-pink-600 animate-ping' : 'bg-gray-400'}`} />
                    {jobSearchActive ? 'Đang bật tìm việc (Sẵn sàng)' : 'Đã tạm tắt tìm việc'}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={jobSearchActive}
                  onClick={() => {
                    const next = !jobSearchActive;
                    setJobSearchActive(next);
                    localStorage.setItem('candidate_job_search_active', String(next));
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                    jobSearchActive ? 'bg-[#b10e6b]' : 'bg-gray-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform mt-1 shadow-sm ${
                      jobSearchActive ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <Link
                  href="/goi-y-ai"
                  className="flex-1 sm:flex-initial px-4 py-2 rounded-lg bg-pink-50 dark:bg-slate-800 text-gray-800 dark:text-slate-200 hover:bg-pink-100 text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 border border-pink-100 dark:border-slate-700"
                >
                  <span>⚡ Gợi ý việc làm AI</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab('info')}
                  className="flex-1 sm:flex-initial px-4 py-2 rounded-lg bg-[#b10e6b] hover:bg-[#d23284] text-white text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 shadow-[0_4px_16px_rgba(177,14,107,0.25)]"
                >
                  <span>✏️ Chỉnh sửa thông tin</span>
                </button>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-t border-pink-100 dark:border-slate-800 mt-6 pt-1 gap-6 overflow-x-auto">
            <button
              id="tab-btn-cv"
              onClick={() => setActiveTab('cv')}
              className={`py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'cv'
                  ? 'border-[#b10e6b] text-[#b10e6b] dark:text-pink-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-800'
              }`}
            >
              Quản lý CV &amp; Kinh nghiệm
            </button>
            <button
              id="tab-btn-info"
              onClick={() => setActiveTab('info')}
              className={`py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'info'
                  ? 'border-[#b10e6b] text-[#b10e6b] dark:text-pink-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-800'
              }`}
            >
              Chỉnh sửa Hồ sơ
            </button>
            <button
              id="tab-btn-applied"
              onClick={() => setActiveTab('applied')}
              className={`py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'applied'
                  ? 'border-[#b10e6b] text-[#b10e6b] dark:text-pink-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-800'
              }`}
            >
              <span>Đã ứng tuyển</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-pink-100 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300">
                {appliedJobs.length}
              </span>
            </button>
            <button
              id="tab-btn-favorites"
              onClick={() => setActiveTab('favorites')}
              className={`py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'favorites'
                  ? 'border-[#b10e6b] text-[#b10e6b] dark:text-pink-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-800'
              }`}
            >
              <span>Việc đã lưu</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-pink-100 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300">
                {favoriteJobs.length}
              </span>
            </button>
            <button
              id="tab-btn-vip"
              onClick={() => setActiveTab('vip')}
              className={`py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'vip'
                  ? 'border-[#b10e6b] text-[#b10e6b] dark:text-pink-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-800'
              }`}
            >
              <span>👑 Quản lý VIP</span>
              {vipActivePackages.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                  {vipActivePackages.length}
                </span>
              )}
            </button>
            <button
              id="tab-btn-security"
              onClick={() => setActiveTab('security')}
              className={`py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'security'
                  ? 'border-[#b10e6b] text-[#b10e6b] dark:text-pink-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-800'
              }`}
            >
              Bảo mật &amp; Mật khẩu
            </button>
          </div>
        </section>

        {/* 3. AI PROFILE SCORE & OPTIMIZATION WIDGET */}
        <section className="bg-gradient-to-r from-white via-pink-50/60 to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 rounded-2xl p-5 md:p-6 shadow-sm border border-pink-100/80 dark:border-slate-800 mb-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle className="text-pink-100 dark:text-slate-800" cx="50" cy="50" fill="transparent" r="42" stroke="currentColor" strokeWidth="9" />
                <circle
                  className="text-[#b10e6b] dark:text-pink-500 transition-all duration-500"
                  cx="50"
                  cy="50"
                  fill="transparent"
                  r="42"
                  stroke="currentColor"
                  strokeDasharray="263.89"
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  strokeWidth="9"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-gray-900 dark:text-white leading-none">{profileScore}</span>
                <span className="text-[10px] text-gray-500 font-bold">/100</span>
              </div>
            </div>

            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <span className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">Độ mạnh hồ sơ AI:</span>
                <span className="bg-pink-100 dark:bg-pink-950/60 text-[#b10e6b] dark:text-pink-300 text-xs font-bold px-2.5 py-0.5 rounded">
                  {profileScore >= 85 ? 'RẤT MẠNH' : profileScore >= 65 ? 'KHÁ TỐT' : 'CẦN BỔ SUNG CV'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300">
                {cvFile
                  ? 'Hồ sơ của bạn đã có CV thật và sẵn sàng để AI đối chiếu với hàng trăm vị trí đang tuyển.'
                  : 'Hãy tải tệp CV (PDF/DOCX) của bạn lên để AI đọc nội dung và mở khóa tính năng Gợi ý việc làm thông minh.'}
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs pt-1">
                <span className="text-[#b10e6b] dark:text-pink-400 font-medium">
                  {skillChips.length >= 3 ? '✓ Kỹ năng đầy đủ' : '○ Bổ sung thêm kỹ năng'}
                </span>
                <span className="text-[#b10e6b] dark:text-pink-400 font-medium">
                  {formData.experience.trim() ? '✓ Kinh nghiệm rõ ràng' : '○ Bổ sung kinh nghiệm'}
                </span>
                <span className={cvFile ? 'text-emerald-600 font-medium' : 'text-amber-600 font-medium'}>
                  {cvFile ? '✓ Đã tải lên CV' : '⏳ Chưa tải lên CV'}
                </span>
              </div>
            </div>
          </div>

          <Link
            href="/goi-y-ai"
            className="w-full sm:w-auto px-6 py-2.5 bg-[#b10e6b] hover:bg-[#d23284] text-white text-sm font-semibold rounded-xl shadow-[0_8px_20px_-4px_rgba(177,14,107,0.35)] transition-all flex items-center justify-center gap-2 shrink-0"
          >
            <span>⚡ Quét việc làm bằng AI</span>
          </Link>
        </section>

        {/* ══════ TAB: QUẢN LÝ CV & KINH NGHIỆM (2-COL STITCH LAYOUT) ══════ */}
        {activeTab === 'cv' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT COLUMN (8 COLS) */}
            <div className="lg:col-span-8 space-y-6">
              {/* CV MANAGEMENT CARD */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-pink-50 dark:border-slate-800 p-5 md:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-gray-900 dark:text-white">Danh sách CV của bạn</h2>
                      <span className="bg-pink-50 dark:bg-slate-800 font-mono text-xs font-bold text-[#b10e6b] dark:text-pink-400 px-2.5 py-0.5 rounded-full">
                        {cvFile ? '1/5 CV' : '0/5 CV'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                      Tải CV chính để AI phân tích và giúp nhà tuyển dụng tìm thấy hồ sơ của bạn nhanh nhất
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="cursor-pointer bg-[#b10e6b] hover:bg-[#d23284] text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors flex items-center gap-1 shadow-sm">
                      <span>+ Tải lên CV mới</span>
                      <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleFileUpload} className="hidden" />
                    </label>
                    <Link
                      href="/tao-cv"
                      className="bg-pink-100 dark:bg-pink-950/60 hover:bg-pink-200 text-[#8c0053] dark:text-pink-300 text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors"
                    >
                      ✨ Tạo CV bằng AI
                    </Link>
                  </div>
                </div>

                {cvFile && (
                  <div className="p-4 rounded-xl bg-pink-50/50 dark:bg-slate-800/70 border border-pink-100 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-[#b10e6b] dark:text-pink-300 flex items-center justify-center font-bold text-xs shrink-0">
                        PDF
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-gray-900 dark:text-white truncate">{cvFile.name}</h3>
                          <span className="bg-[#b10e6b] text-white text-[10px] px-2 py-0.5 rounded font-bold uppercase">
                            CV MẶC ĐỊNH
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-slate-400 mt-1">
                          <span>🕒 {cvFile.uploadedAt}</span>
                          <span className="font-mono">{cvFile.size}</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">✓ Sẵn sàng cho AI Matching</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-pink-200 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-slate-200 hover:bg-pink-50">
                        Đổi CV
                        <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleFileUpload} className="hidden" />
                      </label>
                      <button
                        type="button"
                        onClick={handleRemoveCv}
                        className="p-2 rounded-lg text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        title="Xóa CV"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                )}

                {/* DROPZONE FILE UPLOADER */}
                <label className="rounded-xl p-6 text-center bg-pink-50/40 dark:bg-slate-800/40 hover:bg-pink-50/80 dark:hover:bg-slate-800 border-2 border-dashed border-pink-200 dark:border-slate-700 cursor-pointer transition-all flex flex-col items-center justify-center gap-2">
                  <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleFileUpload} className="hidden" />
                  {uploading ? (
                    <div className="space-y-2 w-full max-w-xs">
                      <div className="w-8 h-8 border-3 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
                      <p className="text-xs font-bold text-[#b10e6b]">Đang tải tệp lên... {uploadProgress}%</p>
                      <div className="w-full bg-pink-100 rounded-full h-2 overflow-hidden">
                        <div className="bg-[#b10e6b] h-full transition-all" style={{ width: `${uploadProgress}%` }} />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-full bg-pink-100 dark:bg-pink-950/60 flex items-center justify-center text-[#b10e6b] text-2xl">
                        ☁️
                      </div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        Kéo thả file CV của bạn vào đây hoặc <span className="text-[#b10e6b] hover:underline">Nhấn để duyệt file</span>
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 max-w-md">
                        Hỗ trợ định dạng PDF, DOCX, TXT. Hệ thống AI tự động đọc nội dung &amp; trích xuất kỹ năng.
                      </p>
                    </>
                  )}
                </label>
              </div>

              {/* WORK EXPERIENCE TIMELINE */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-pink-50 dark:border-slate-800 p-5 md:p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <span>💼</span>
                    <span>Kinh nghiệm làm việc &amp; Dự án tiêu biểu</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('info')}
                    className="text-[#b10e6b] dark:text-pink-400 text-xs font-semibold hover:underline"
                  >
                    + Chỉnh sửa
                  </button>
                </div>

                <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-pink-200 dark:before:bg-slate-700">
                  {(experienceLines.length > 0 ? experienceLines : ['Chưa cập nhật kinh nghiệm làm việc']).map((line, idx) => (
                    <div key={idx} className="relative">
                      <div className="absolute -left-6 top-1.5 w-5 h-5 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center">
                        <span className="w-3 h-3 rounded-full bg-[#b10e6b] ring-4 ring-pink-100 dark:ring-pink-950/60" />
                      </div>
                      <div className="bg-pink-50/40 dark:bg-slate-800/50 p-4 rounded-xl text-xs sm:text-sm text-gray-700 dark:text-slate-200 leading-relaxed">
                        {line}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* EDUCATION CARD */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-pink-50 dark:border-slate-800 p-5 md:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <span>🎓</span>
                    <span>Học vấn &amp; Chứng chỉ</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('info')}
                    className="text-[#b10e6b] dark:text-pink-400 text-xs font-semibold hover:underline"
                  >
                    + Chỉnh sửa
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-pink-50/40 dark:bg-slate-800/50 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-pink-100 dark:bg-pink-950/60 flex items-center justify-center text-lg shrink-0">
                    🏛️
                  </div>
                  <p className="text-xs sm:text-sm text-gray-700 dark:text-slate-200 whitespace-pre-line">
                    {formData.education || 'Chưa cập nhật thông tin học vấn.'}
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT SIDEBAR (4 COLS) */}
            <div className="lg:col-span-4 space-y-6">
              {/* SKILLS WIDGET */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-pink-50 dark:border-slate-800 p-5 md:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <span>💻</span>
                    <span>Kỹ năng chuyên môn</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('info')}
                    className="text-[#b10e6b] dark:text-pink-400 text-xs font-semibold hover:underline"
                  >
                    + Sửa
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(skillChips.length > 0 ? skillChips : ['Chưa thêm kỹ năng']).map((skill, idx) => (
                    <span
                      key={idx}
                      className="font-mono text-xs px-2.5 py-1 rounded-lg bg-pink-50 dark:bg-pink-950/50 text-[#8c0053] dark:text-pink-300 font-semibold"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* RECRUITER VISIBILITY CARD */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-pink-50 dark:border-slate-800 p-5 md:p-6 space-y-4">
                <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <span>👁️</span>
                  <span>Cài đặt hiển thị với NTD</span>
                </h3>
                <div className="space-y-3 text-xs sm:text-sm">
                  <label className="flex items-center justify-between p-2 rounded-lg hover:bg-pink-50/50 dark:hover:bg-slate-800 cursor-pointer">
                    <div>
                      <span className="font-semibold text-gray-900 dark:text-white block">Cho phép NTD tìm kiếm</span>
                      <span className="text-gray-500 dark:text-slate-400 text-[11px]">Hồ sơ hiển thị trong kho ứng viên</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowRecruiterSearch}
                      onChange={(e) => setAllowRecruiterSearch(e.target.checked)}
                      className="w-4 h-4 accent-[#b10e6b] rounded"
                    />
                  </label>
                  <label className="flex items-center justify-between p-2 rounded-lg hover:bg-pink-50/50 dark:hover:bg-slate-800 cursor-pointer">
                    <div>
                      <span className="font-semibold text-gray-900 dark:text-white block">Ẩn với công ty hiện tại</span>
                      <span className="text-gray-500 dark:text-slate-400 text-[11px]">Bảo mật thông tin tìm việc</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={hideCurrentCompany}
                      onChange={(e) => setHideCurrentCompany(e.target.checked)}
                      className="w-4 h-4 accent-[#b10e6b] rounded"
                    />
                  </label>
                  <label className="flex items-center justify-between p-2 rounded-lg hover:bg-pink-50/50 dark:hover:bg-slate-800 cursor-pointer">
                    <div>
                      <span className="font-semibold text-gray-900 dark:text-white block">Thông báo việc làm AI</span>
                      <span className="text-gray-500 dark:text-slate-400 text-[11px]">Nhận gợi ý phù hợp qua Email</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={emailJobAlerts}
                      onChange={(e) => setEmailJobAlerts(e.target.checked)}
                      className="w-4 h-4 accent-[#b10e6b] rounded"
                    />
                  </label>
                </div>
              </div>

              {/* RECENT JOB MATCHES PROMO WIDGET */}
              <div className="bg-gradient-to-br from-pink-100/70 via-rose-50 to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 rounded-2xl shadow-md border border-pink-100 dark:border-slate-800 p-5 md:p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#b10e6b] dark:text-pink-400">
                    GỢI Ý TỪ AI
                  </span>
                  <span>✨</span>
                </div>
                <h4 className="text-base font-bold text-gray-900 dark:text-white">
                  Có {postedJobs.length} vị trí đang tuyển sẵn sàng đối chiếu với CV của bạn
                </h4>
                <p className="text-xs text-gray-600 dark:text-slate-400">
                  Mở không gian AI Matching để xem phần trăm tương thích và nộp hồ sơ 1-Click.
                </p>
                <Link
                  href="/goi-y-ai"
                  className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl bg-[#b10e6b] hover:bg-[#d23284] text-white text-xs sm:text-sm font-semibold transition-all shadow-sm gap-1.5"
                >
                  <span>Xem việc làm phù hợp ngay</span>
                  <span>→</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ══════ TAB: CHỈNH SỬA HỒ SƠ (INFO) ══════ */}
        {activeTab === 'info' && (
          <form onSubmit={handleSaveInfo} className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-50 dark:border-slate-800 shadow-md p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Thông tin cá nhân &amp; Hồ sơ chuyên môn</h2>
              <p className="text-xs text-gray-400">Cập nhật thông tin chi tiết để đồng bộ lên MongoDB và tăng điểm AI Match.</p>
            </div>

            <div className="p-4 bg-pink-50/50 dark:bg-slate-800/50 border border-pink-100 dark:border-slate-700 rounded-2xl flex flex-col sm:flex-row items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 p-1 shadow-sm shrink-0">
                {candidateAvatarUrl ? (
                  <img src={candidateAvatarUrl} alt="Avatar" className="w-full h-full rounded-xl object-cover" />
                ) : (
                  <div className="w-full h-full rounded-xl bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center text-white text-xl font-bold">
                    {user.email.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="space-y-1 text-center sm:text-left flex-1">
                <p className="text-xs font-bold text-gray-900 dark:text-white">Ảnh đại diện ứng viên</p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => candidateAvatarInputRef.current?.click()}
                    className="px-3 py-1.5 bg-[#b10e6b] hover:bg-[#d23284] text-white text-xs font-bold rounded-xl transition-all"
                  >
                    Tải ảnh mới
                  </button>
                  {candidateAvatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveCandidateAvatar}
                      className="px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl"
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <Input
                  label="Họ và tên *"
                  placeholder="Nhập họ và tên đầy đủ"
                  value={formData.fullName}
                  onChange={(e) => handleChange('fullName', e.target.value)}
                  className={profileErrors.fullName ? 'border-red-500 focus:border-red-500' : ''}
                />
                {profileErrors.fullName && <p className="mt-1 text-xs font-semibold text-red-600">{profileErrors.fullName}</p>}
              </div>
              <Input label="Địa chỉ Email" value={formData.email} onChange={(e) => handleChange('email', e.target.value)} disabled />
              <div>
                <Input
                  label="Số điện thoại *"
                  placeholder="VD: 0912 345 678"
                  value={formData.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  className={profileErrors.phone ? 'border-red-500 focus:border-red-500' : ''}
                />
                {profileErrors.phone && <p className="mt-1 text-xs font-semibold text-red-600">{profileErrors.phone}</p>}
              </div>
              <div>
                <Input
                  label="Chức danh chuyên môn *"
                  placeholder="VD: Frontend Developer, Kế toán, Marketing..."
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  className={profileErrors.title ? 'border-red-500 focus:border-red-500' : ''}
                />
                {profileErrors.title && <p className="mt-1 text-xs font-semibold text-red-600">{profileErrors.title}</p>}
              </div>
              <div>
                <Input
                  label="Tỉnh / Thành phố *"
                  placeholder="VD: TP. Hồ Chí Minh, Hà Nội..."
                  value={formData.location}
                  onChange={(e) => handleChange('location', e.target.value)}
                  className={profileErrors.location ? 'border-red-500 focus:border-red-500' : ''}
                />
                {profileErrors.location && <p className="mt-1 text-xs font-semibold text-red-600">{profileErrors.location}</p>}
              </div>
            </div>

            <Textarea label="Giới thiệu bản thân" placeholder="Tóm tắt mục tiêu nghề nghiệp và thế mạnh của bạn..." value={formData.bio} onChange={(e) => handleChange('bio', e.target.value)} rows={3} />
            <div>
              <Textarea
                label="Kỹ năng chuyên môn * (cách nhau bằng dấu phẩy)"
                placeholder="VD: React, TypeScript, Giao tiếp, Excel..."
                value={formData.skills}
                onChange={(e) => handleChange('skills', e.target.value)}
                rows={2}
                className={profileErrors.skills ? 'border-red-500 focus:border-red-500' : ''}
              />
              {profileErrors.skills && <p className="mt-1 text-xs font-semibold text-red-600">{profileErrors.skills}</p>}
            </div>
            <Textarea label="Kinh nghiệm làm việc (mỗi dòng 1 vị trí)" placeholder="Mô tả kinh nghiệm làm việc hoặc dự án đã tham gia..." value={formData.experience} onChange={(e) => handleChange('experience', e.target.value)} rows={3} />
            <Textarea label="Học vấn & Chứng chỉ" placeholder="Trường học, chuyên ngành, bằng cấp hoặc chứng chỉ..." value={formData.education} onChange={(e) => handleChange('education', e.target.value)} rows={2} />

            <div className="flex justify-end gap-3 border-t border-gray-100 dark:border-slate-800 pt-5">
              <Button type="button" variant="secondary" onClick={() => setActiveTab('cv')}>
                Xem lại Hồ sơ CV
              </Button>
              <Button type="submit" variant="primary" className="px-6 py-2.5">
                Lưu thay đổi
              </Button>
            </div>
          </form>
        )}

        {/* ══════ TAB: ĐÃ ỨNG TUYỂN ══════ */}
        {activeTab === 'applied' && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-50 dark:border-slate-800 shadow-md p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Danh sách việc đã ứng tuyển ({appliedJobs.length})</h2>
                <p className="text-xs text-gray-400">Theo dõi trạng thái và tiến độ các hồ sơ ứng tuyển của bạn.</p>
              </div>
              <Link href="/tim-viec" className="text-xs font-semibold text-[#b10e6b] hover:underline">
                + Tìm thêm việc làm
              </Link>
            </div>

            {loadingApps ? (
              <div className="space-y-3 py-4">
                <div className="h-20 rounded-2xl bg-gray-100 dark:bg-slate-800 animate-pulse" />
                <div className="h-20 rounded-2xl bg-gray-100 dark:bg-slate-800 animate-pulse" />
              </div>
            ) : appliedJobs.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-pink-50 text-[#b10e6b] flex items-center justify-center text-3xl mx-auto">📋</div>
                <h3 className="font-bold text-gray-900 dark:text-white text-base">Bạn chưa nộp hồ sơ vào công việc nào</h3>
                <Link href="/tim-viec" className="inline-block px-5 py-2.5 bg-[#b10e6b] text-white text-xs font-bold rounded-xl">
                  Khám phá việc làm ngay →
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {appliedJobs.map((item) => (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl border border-pink-100/70 dark:border-slate-800 bg-pink-50/20 dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 bg-pink-100 text-[#b10e6b] text-[10px] font-bold rounded-full">
                          {item.employmentType}
                        </span>
                        <span className="text-xs font-bold text-emerald-600">{formatSalary(item.salary)}/tháng</span>
                      </div>
                      <Link href={`/tim-viec/${item.jobId}`} className="font-bold text-gray-900 dark:text-white text-base hover:text-[#b10e6b] block">
                        {item.title}
                      </Link>
                      <p className="text-xs text-gray-500 dark:text-slate-400">{item.companyName} • {item.location}</p>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end gap-2">
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-pink-50 dark:bg-pink-950/60 text-[#b10e6b] dark:text-pink-300">
                        {item.status}
                      </span>
                      <Link href={`/tim-viec/${item.jobId}`} className="text-xs font-semibold text-gray-600 dark:text-slate-300 hover:underline">
                        Xem việc làm →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══════ TAB: VIỆC ĐÃ LƯU ══════ */}
        {activeTab === 'favorites' && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-50 dark:border-slate-800 shadow-md p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Việc làm đã lưu ({favoriteJobs.length})</h2>
                <p className="text-xs text-gray-400">Danh sách các việc làm bạn đã đánh dấu để xem sau.</p>
              </div>
              <Link href="/tim-viec" className="text-xs font-semibold text-[#b10e6b] hover:underline">
                + Tìm thêm việc phù hợp
              </Link>
            </div>

            {favoriteJobs.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <h3 className="font-bold text-gray-900 dark:text-white text-base">Chưa có việc làm nào trong mục yêu thích</h3>
                <Link href="/tim-viec" className="inline-block px-5 py-2.5 bg-[#b10e6b] text-white text-xs font-bold rounded-xl">
                  Khám phá việc làm phù hợp →
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {favoriteJobs.map((j) => (
                  <div
                    key={j.id}
                    className="p-5 rounded-2xl border border-pink-100/70 dark:border-slate-800 bg-pink-50/20 dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <Link href={`/tim-viec/${j.id}`} className="font-bold text-gray-900 dark:text-white text-base hover:text-[#b10e6b] block truncate">
                        {j.title}
                      </Link>
                      <p className="text-xs text-gray-500 dark:text-slate-400">
                        📍 {j.location} • {formatSalary(j.salary)}/tháng
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRemoveFavorite(j.id)}
                        className="px-3 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-semibold rounded-xl"
                      >
                        Bỏ lưu
                      </button>
                      <Link href={`/tim-viec/${j.id}`} className="px-4 py-2 bg-[#b10e6b] text-white text-xs font-bold rounded-xl">
                        Xem chi tiết →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══════ TAB: QUẢN LÝ VIP ══════ */}
        {activeTab === 'vip' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100 dark:border-slate-800 shadow-md p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                    <span>👑</span>
                    <span>Quản Lý Gói VIP Của Tôi ({vipActivePackages.length} còn hạn)</span>
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                    Xem các gói VIP đang hoạt động, kiểm tra ngày hết hạn hoặc hủy gói bất kỳ lúc nào.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/goi-vip/kiem-tra"
                    className="px-3.5 py-2 rounded-xl bg-pink-50 dark:bg-slate-800 border border-pink-200 dark:border-slate-700 text-[#b10e6b] dark:text-pink-300 text-xs font-bold hover:bg-pink-100"
                  >
                    Hóa đơn &amp; VAT
                  </Link>
                  <Link
                    href={user?.role === 'Recruiter' ? '/goi-vip/doanh-nghiep' : '/goi-vip/ung-vien'}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#b10e6b] to-pink-500 text-white text-xs font-bold shadow-sm hover:opacity-95"
                  >
                    + Mua / Nâng cấp VIP
                  </Link>
                </div>
              </div>

              {vipNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {vipNotice}
                </div>
              )}

              {vipLoading ? (
                <div className="py-8 text-center text-xs text-gray-400">Đang tải thông tin gói VIP...</div>
              ) : vipActivePackages.length === 0 ? (
                <div className="p-8 rounded-2xl bg-pink-50/40 dark:bg-slate-800/60 border border-dashed border-pink-200 dark:border-slate-700 text-center space-y-3">
                  <div className="text-3xl">👑</div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    Bạn chưa có gói VIP nào đang còn hạn
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400 max-w-md mx-auto">
                    Nâng cấp VIP để mở khóa đặc quyền AI Matching không giới hạn, xuất CV chuẩn ATS và ưu tiên hiển thị.
                  </p>
                  <Link
                    href={user?.role === 'Recruiter' ? '/goi-vip/doanh-nghiep' : '/goi-vip/ung-vien'}
                    className="inline-block px-5 py-2.5 rounded-xl bg-[#b10e6b] text-white text-xs font-bold"
                  >
                    Xem Bảng Giá Gói VIP →
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {vipActivePackages.map((pkg) => (
                    <div
                      key={pkg.transactionCode}
                      className="p-5 rounded-2xl bg-pink-50/50 dark:bg-slate-800/80 border border-pink-200/80 dark:border-slate-700 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-base font-extrabold text-gray-900 dark:text-white">
                              {pkg.packageName}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                              Còn {pkg.remainingDays} ngày
                            </span>
                          </div>
                          <p className="text-xs font-mono text-gray-500 dark:text-slate-400 mt-1">
                            Mã GD: {pkg.transactionCode} · Chu kỳ: {pkg.cycleLabel}
                          </p>
                        </div>
                        <span className="text-sm font-black text-[#b10e6b] dark:text-pink-400 shrink-0">
                          {pkg.finalPrice.toLocaleString('vi-VN')}đ
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-pink-100 dark:border-slate-700 text-xs text-gray-500 dark:text-slate-400">
                        <div>
                          Hết hạn:{' '}
                          <strong className="text-gray-900 dark:text-white">
                            {new Date(pkg.expiresAt).toLocaleDateString('vi-VN')}
                          </strong>
                        </div>
                        <button
                          type="button"
                          disabled={cancellingVipCode === pkg.transactionCode}
                          onClick={async () => {
                            if (!user?.email) return;
                            if (
                              typeof window !== 'undefined' &&
                              !window.confirm(`Bạn có chắc chắn muốn hủy gói "${pkg.packageName}" (${pkg.transactionCode}) không?`)
                            ) {
                              return;
                            }
                            setCancellingVipCode(pkg.transactionCode);
                            try {
                              const res = await fetch('/api/vip-transactions', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  action: 'cancel',
                                  transactionCode: pkg.transactionCode,
                                  userEmail: user.email,
                                }),
                              });
                              const json = await res.json();
                              if (!res.ok || !json?.success) {
                                setVipNotice(json?.message || 'Không thể hủy gói VIP.');
                                return;
                              }
                              setVipActivePackages(Array.isArray(json.data?.activePackages) ? json.data.activePackages : []);
                              setVipHistory(Array.isArray(json.data?.userTransactions) ? json.data.userTransactions : []);
                              setVipNotice(`Đã hủy gói "${pkg.packageName}" thành công.`);
                            } catch {
                              setVipNotice('Có lỗi xảy ra khi hủy gói VIP.');
                            } finally {
                              setCancellingVipCode(null);
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-600 hover:text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {cancellingVipCode === pkg.transactionCode ? 'Đang hủy...' : '✕ Hủy gói'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Lịch sử giao dịch VIP */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100 dark:border-slate-800 shadow-md overflow-hidden">
              <div className="p-5 sm:px-8 border-b border-pink-50 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-gray-900 dark:text-white">
                  Lịch sử thanh toán gói VIP ({vipHistory.length})
                </h3>
              </div>
              {vipHistory.length === 0 ? (
                <div className="p-6 text-center text-xs text-gray-400">Chưa có giao dịch nạp VIP nào.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-pink-50/50 dark:bg-slate-800/80 text-gray-500 dark:text-slate-400 font-bold border-b border-pink-100 dark:border-slate-800">
                        <th className="py-3 px-6">Mã GD</th>
                        <th className="py-3 px-6">Ngày thanh toán</th>
                        <th className="py-3 px-6">Gói dịch vụ</th>
                        <th className="py-3 px-6">Phương thức</th>
                        <th className="py-3 px-6">Số tiền</th>
                        <th className="py-3 px-6">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-pink-50 dark:divide-slate-800">
                      {vipHistory.map((tx) => (
                        <tr key={tx.transactionCode} className="hover:bg-pink-50/30 dark:hover:bg-slate-800/40">
                          <td className="py-3.5 px-6 font-mono font-bold text-gray-900 dark:text-white">
                            {tx.transactionCode}
                          </td>
                          <td className="py-3.5 px-6 text-gray-500 dark:text-slate-400">
                            {new Date(tx.createdAt).toLocaleString('vi-VN')}
                          </td>
                          <td className="py-3.5 px-6 font-semibold">{tx.packageName}</td>
                          <td className="py-3.5 px-6 uppercase font-bold text-[11px]">{tx.paymentMethod}</td>
                          <td className="py-3.5 px-6 font-extrabold text-[#b10e6b] dark:text-pink-400">
                            {tx.finalPrice.toLocaleString('vi-VN')}đ
                          </td>
                          <td className="py-3.5 px-6">
                            {tx.status === 'COMPLETED' ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                Thành công
                              </span>
                            ) : tx.status === 'CANCELLED' ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                                Đã hủy gói
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                                Lỗi / Thất bại
                              </span>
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
        )}

        {/* ══════ TAB: BẢO MẬT & ĐỔI MẬT KHẨU ══════ */}
        {activeTab === 'security' && (
          <form onSubmit={handleChangePassword} className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-50 dark:border-slate-800 shadow-md p-6 sm:p-8 space-y-6 max-w-2xl">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Đổi mật khẩu</h2>
              <p className="text-xs text-gray-400">Đảm bảo tài khoản của bạn luôn được bảo vệ bằng mật khẩu mạnh.</p>
            </div>
            {passwordError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700">
                {passwordError}
              </div>
            )}
            <Input type="password" label="Mật khẩu hiện tại" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            <Input type="password" label="Mật khẩu mới" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            <Input type="password" label="Xác nhận mật khẩu mới" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" className="px-6 py-2.5">
                Cập nhật mật khẩu
              </Button>
            </div>
          </form>
        )}

        <div className="mt-12">
          <FooterLinksSection />
        </div>
      </main>
    </div>
  );
}
