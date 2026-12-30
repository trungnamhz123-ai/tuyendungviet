'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { JobItem, REGIONS, RegionType, getRegionByLocation } from '@/features/jobs/data/mockJobs';
import { PublicJobCard } from '@/features/jobs/components/PublicJobCard';
import { UrgentJobsSection } from '@/features/jobs/components/UrgentJobsSection';
import { ImmediateJobsSection } from '@/features/jobs/components/ImmediateJobsSection';
import { CareerHandbookSection } from '@/features/jobs/components/CareerHandbookSection';
import { FooterLinksSection } from '@/features/jobs/components/FooterLinksSection';
import { HotlineBannerSection } from '@/features/jobs/components/HotlineBannerSection';
import { ThemeToggle, BrandLogo, NotificationBell } from '@/components/common';
import { PublicNavLinks } from '@/components/layout/PublicNavLinks';
import { authStorage } from '@/core/storage/auth.storage';
import { jobStorage } from '@/features/jobs/utils/jobStorage';
import { cvStorage, readCvFile, StoredCvData } from '@/lib/ai/cvStorage';
import { User } from '@/types/common';

type ActiveRole = 'Candidate' | 'Recruiter';
const ACTIVE_ROLE_KEY = 'active_role';

const EMPLOYMENT_TYPES = ['Tất cả', 'Full-time', 'Part-time', 'Remote', 'Contract'];
const EXPERIENCE_LEVELS = ['Tất cả', 'Chưa có kinh nghiệm', '1 - 3 năm', '3 - 5 năm', 'Trên 5 năm'];
const TECH_CATEGORIES = ['Tất cả', 'AI & Machine Learning', 'Frontend / Backend', 'Data & Analytics', 'DevOps & Cloud'];
const SORT_OPTIONS = [
  { value: 'newest', label: '⚡ Mới nhất' },
  { value: 'salary_desc', label: '💎 Lương cao nhất' },
  { value: 'popular', label: '🔥 Ứng tuyển nhiều nhất' },
];
const SALARY_RANGES = [
  { label: 'Tất cả mức lương', min: 0, max: Infinity },
  { label: 'Dưới 20 triệu', min: 0, max: 20_000_000 },
  { label: '20 - 30 triệu', min: 20_000_000, max: 30_000_000 },
  { label: '30 - 50 triệu', min: 30_000_000, max: 50_000_000 },
  { label: 'Trên 50 triệu', min: 50_000_000, max: Infinity },
];

function StatCard({ value, label, icon }: { value: number | string; label: string; icon: React.ReactNode }) {
  return (
    <div className="bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 hover:border-white/40 rounded-2xl px-6 py-4 text-center hover-lift shine-card group cursor-pointer transition-all duration-300 tap-press dark:bg-slate-900">
      <div className="flex justify-center mb-2 text-white/80 group-hover:text-yellow-300 group-hover:scale-125 transition-all duration-300">{icon}</div>
      <div className="text-2xl font-black text-white tracking-tight">{value}</div>
      <div className="text-xs font-medium text-white/75 mt-0.5">{label}</div>
    </div>
  );
}

export default function TimViecPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState<RegionType>('Tất cả');
  const [location, setLocation] = useState('Tất cả');
  const [employmentType, setEmploymentType] = useState('Tất cả');
  const [salaryRange, setSalaryRange] = useState(0);
  const [experienceLevel, setExperienceLevel] = useState('Tất cả');
  const [techCategory, setTechCategory] = useState('Tất cả');
  const [onlyUrgent, setOnlyUrgent] = useState(false);
  const [onlyImmediate, setOnlyImmediate] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [applyModal, setApplyModal] = useState<JobItem | null>(null);
  const [applySuccessJob, setApplySuccessJob] = useState<JobItem | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const JOBS_PER_PAGE = 6;

  // Active Tab state: 'normal' (Việc Làm Thường) vs 'ai' (Gợi Ý Việc Làm Bằng AI)
  const [activeTab, setActiveTab] = useState<'normal' | 'ai'>('normal');

  // AI & CV recommendation state
  const [userCv, setUserCv] = useState<StoredCvData | null>(null);
  const [aiProvider, setAiProvider] = useState<'auto' | 'gemini' | 'openai'>('auto');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{
    usedProvider: string;
    modelName: string;
    cvScore: number;
    cvLevel: string;
    cvSummary: string;
    cvStrengths: string[];
    cvImprovements: string[];
    detectedSkills: string[];
    note?: string;
    scores: Record<string, { score: number; reason: string }>;
  } | null>(null);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [activeRole, setActiveRole] = useState<ActiveRole>('Candidate');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authAlert, setAuthAlert] = useState<string | null>(null);

  // Redirect ?tab=ai to the dedicated /goi-y-ai page
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'ai') {
        router.replace('/goi-y-ai');
      } else {
        setActiveTab('normal');
      }
    }
  }, [router]);

  const switchTab = useCallback((tab: 'normal' | 'ai') => {
    if (tab === 'ai') {
      router.push('/goi-y-ai');
      return;
    }
    setActiveTab('normal');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('tab');
      window.history.pushState({}, '', url.toString());
    }
  }, [router]);

  // AI Matching score and reason generator for jobs (prioritize real AI CV analysis)
  const getAiMatch = useCallback((job: JobItem) => {
    const aiMatched = aiResult?.scores?.[job.id];
    if (aiMatched) {
      return aiMatched;
    }
    const text = (job.title + ' ' + (job.requirements || '') + ' ' + (job.description || '')).toLowerCase();
    if (text.includes('ai') || text.includes('machine learning') || text.includes('python')) {
      return { score: 85, reason: 'Đang chờ đối chiếu chi tiết với CV' };
    }
    return { score: 75, reason: 'Đang chờ AI chấm điểm theo nội dung CV' };
  }, [aiResult]);

  const runAiAnalysis = useCallback(async (cvOverride?: StoredCvData | null, providerOverride?: 'auto' | 'gemini' | 'openai') => {
    const currentUser = user || authStorage.getUser();
    const targetCv = cvOverride !== undefined ? cvOverride : userCv;
    if (!currentUser || !targetCv || jobs.length === 0) return;

    setAiLoading(true);
    setAiError(null);
    try {
      const profile = cvStorage.getProfile(currentUser.email) || {};
      const res = await fetch('/api/ai/recommend-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: providerOverride || aiProvider,
          email: currentUser.email,
          cvFileName: targetCv.name,
          cvText: targetCv.extractedText || '',
          cvBase64: targetCv.base64,
          cvMimeType: targetCv.mimeType,
          profile,
          jobs: jobs.slice(0, 40).map((j) => ({
            id: j.id,
            title: j.title,
            companyName: j.companyName,
            location: j.location,
            salary: j.salary,
            employmentType: j.employmentType,
            requirements: j.requirements,
            description: j.description,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Không thể phân tích CV bằng AI');
      }
      const data = json.data;
      const scores: Record<string, { score: number; reason: string }> = {};
      if (Array.isArray(data.recommendations)) {
        for (const rec of data.recommendations) {
          if (rec?.jobId) {
            scores[String(rec.jobId)] = {
              score: Number(rec.score) || 75,
              reason: String(rec.reason || 'Phù hợp với hồ sơ CV của bạn'),
            };
          }
        }
      }
      setAiResult({
        usedProvider: data.usedProvider,
        modelName: data.modelName,
        cvScore: Number(data.cvScore) || 80,
        cvLevel: String(data.cvLevel || 'Junior'),
        cvSummary: data.cvSummary,
        cvStrengths: Array.isArray(data.cvStrengths) ? data.cvStrengths : [],
        cvImprovements: Array.isArray(data.cvImprovements) ? data.cvImprovements : [],
        detectedSkills: Array.isArray(data.detectedSkills) ? data.detectedSkills : [],
        note: data.note,
        scores,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi kết nối AI');
    } finally {
      setAiLoading(false);
    }
  }, [user, userCv, jobs, aiProvider]);

  const handleQuickCvUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const currentUser = user || authStorage.getUser();
    if (!currentUser) {
      router.push('/login');
      return;
    }
    const parsed = await readCvFile(file);
    cvStorage.saveCvToDb(parsed, currentUser.email);
    setUserCv(parsed);
    setAiResult(null);
    await runAiAnalysis(parsed, aiProvider);
    e.target.value = '';
  }, [user, router, runAiAnalysis, aiProvider]);

  // Sync user CV from localStorage
  useEffect(() => {
    const syncCv = () => {
      const currentUser = user || authStorage.getUser();
      if (!currentUser) {
        setUserCv(null);
        setAiResult(null);
        return;
      }
      const storedCv = cvStorage.getCv(currentUser.email);
      setUserCv(storedCv);
    };
    syncCv();
    window.addEventListener('user_cv_changed', syncCv);
    return () => window.removeEventListener('user_cv_changed', syncCv);
  }, [user]);

  // Auto-run AI analysis when switching to AI tab with logged-in user and uploaded CV
  useEffect(() => {
    if (activeTab === 'ai' && user && userCv && jobs.length > 0 && !aiResult && !aiLoading && !aiError) {
      runAiAnalysis(userCv, aiProvider);
    }
  }, [activeTab, user, userCv, jobs.length, aiResult, aiLoading, aiError, runAiAnalysis, aiProvider]);

  useEffect(() => {
    const storedUser = authStorage.getUser();
    setUser(storedUser);
    if (storedUser) {
      const storedRole = (localStorage.getItem(ACTIVE_ROLE_KEY) as ActiveRole) || 'Candidate';
      setActiveRole(storedRole);
    }
    const favs = jobStorage.getFavoriteJobIds(storedUser?.email);
    setFavoriteIds(new Set(favs));

    const onFavChange = () => {
      const u = authStorage.getUser();
      setFavoriteIds(new Set(jobStorage.getFavoriteJobIds(u?.email)));
    };
    window.addEventListener('favorite_jobs_changed', onFavChange);

    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      if (p.get('error') === 'forbidden_admin') {
        setAuthAlert('🚫 TỪ CHỐI TRUY CẬP: Bạn không có quyền truy cập vào giao diện Quản trị viên (Admin)! Hệ thống đã bảo vệ và chuyển hướng bạn an toàn về Cổng Ứng viên.');
        setTimeout(() => setAuthAlert(null), 7000);
      }
    }

    return () => window.removeEventListener('favorite_jobs_changed', onFavChange);
  }, []);

  const isRecruiter = user && (user.role === 'Recruiter' || activeRole === 'Recruiter');
  const isAdmin = Boolean(user && (user.role === 'Admin' || user.email.toLowerCase().includes('admin')));
  const isRecruiterUser = Boolean(user && (user.role === 'Recruiter' || user.email.toLowerCase().includes('recruiter') || user.email.toLowerCase().includes('hr')));

  const switchRole = useCallback((role: ActiveRole) => {
    setActiveRole(role);
    localStorage.setItem(ACTIVE_ROLE_KEY, role);
    document.cookie = `user_role=${role}; path=/; max-age=86400`;
  }, []);

  const handleLogout = useCallback(async () => {
    // 1. Gọi API xóa cookies server-side
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch { }

    // 2. Xóa cookies client-side
    authStorage.clearAuth();
    document.cookie = 'auth_token=; path=/; max-age=0';
    document.cookie = 'user_role=; path=/; max-age=0';
    localStorage.removeItem(ACTIVE_ROLE_KEY);

    // 3. Reset state
    setUser(null);
    setActiveRole('Candidate');
    setUserMenuOpen(false);
    // 4. Xóa applied IDs khỏi state (không xóa localStorage — dữ liệu lịch sử vẫn giữ theo email)
    setAppliedIds(new Set());
  }, []);

  useEffect(() => {
    fetch('/api/jobs')
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setJobs(res.data);
      })
      .catch(() => { })
      .finally(() => setLoading(false));
  }, []);

  // Compute available city options based on region selection
  const availableCities = useMemo(() => {
    if (region === 'Tất cả') {
      return ['Tất cả', 'Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Hải Phòng', 'Nha Trang', 'Bình Dương', 'Remote'];
    }
    const targetRegion = REGIONS.find((r) => r.id === region);
    return targetRegion ? ['Tất cả', ...targetRegion.cities] : ['Tất cả'];
  }, [region]);

  const handleRegionChange = (newRegion: RegionType) => {
    setRegion(newRegion);
    setLocation('Tất cả'); // reset city selection when region changes
  };

  const resetAllFilters = useCallback(() => {
    setSearch('');
    setRegion('Tất cả');
    setLocation('Tất cả');
    setEmploymentType('Tất cả');
    setSalaryRange(0);
    setExperienceLevel('Tất cả');
    setTechCategory('Tất cả');
    setOnlyUrgent(false);
    setOnlyImmediate(false);
    setSortBy('newest');
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (search) count++;
    if (region !== 'Tất cả') count++;
    if (location !== 'Tất cả') count++;
    if (employmentType !== 'Tất cả') count++;
    if (salaryRange !== 0) count++;
    if (experienceLevel !== 'Tất cả') count++;
    if (techCategory !== 'Tất cả') count++;
    if (onlyUrgent) count++;
    if (onlyImmediate) count++;
    return count;
  }, [search, region, location, employmentType, salaryRange, experienceLevel, techCategory, onlyUrgent, onlyImmediate]);

  const filtered = useMemo(() => {
    const range = SALARY_RANGES[salaryRange];
    let list = jobs.filter((j) => {
      const jobRegion = j.region || getRegionByLocation(j.location);
      const matchSearch =
        !search ||
        j.title.toLowerCase().includes(search.toLowerCase()) ||
        j.description.toLowerCase().includes(search.toLowerCase()) ||
        j.requirements.toLowerCase().includes(search.toLowerCase()) ||
        j.location.toLowerCase().includes(search.toLowerCase()) ||
        jobRegion.toLowerCase().includes(search.toLowerCase());

      const matchRegion = region === 'Tất cả' || jobRegion === region;
      const matchLocation = location === 'Tất cả' || j.location === location;
      const matchType = employmentType === 'Tất cả' || j.employmentType === employmentType;
      const matchSalary = j.salary >= range.min && j.salary < range.max;
      const matchUrgent = !onlyUrgent || Boolean(j.isUrgent);
      const matchImmediate = !onlyImmediate || Boolean(j.isImmediate);

      // Experience Level filter matching logic
      let matchExp = true;
      if (experienceLevel !== 'Tất cả') {
        const req = (j.requirements || '').toLowerCase();
        const title = (j.title || '').toLowerCase();
        if (experienceLevel === 'Chưa có kinh nghiệm') {
          matchExp = req.includes('fresher') || req.includes('intern') || req.includes('chưa có') || req.includes('không yêu cầu');
        } else if (experienceLevel === '1 - 3 năm') {
          matchExp = req.includes('1 năm') || req.includes('2 năm') || req.includes('3 năm') || (!req.includes('5 năm') && !title.includes('senior'));
        } else if (experienceLevel === '3 - 5 năm') {
          matchExp = req.includes('3 năm') || req.includes('4 năm') || req.includes('5 năm') || title.includes('senior');
        } else if (experienceLevel === 'Trên 5 năm') {
          matchExp = req.includes('5 năm') || title.includes('lead') || title.includes('manager') || title.includes('principal');
        }
      }

      // Tech Category filter matching logic
      let matchCategory = true;
      if (techCategory !== 'Tất cả') {
        const text = (j.title + ' ' + j.description + ' ' + j.requirements).toLowerCase();
        if (techCategory === 'AI & Machine Learning') {
          matchCategory = text.includes('ai') || text.includes('ml') || text.includes('machine learning') || text.includes('nlp') || text.includes('python') || text.includes('model');
        } else if (techCategory === 'Frontend / Backend') {
          matchCategory = text.includes('frontend') || text.includes('backend') || text.includes('react') || text.includes('next.js') || text.includes('node') || text.includes('ui/ux');
        } else if (techCategory === 'Data & Analytics') {
          matchCategory = text.includes('data') || text.includes('sql') || text.includes('analyst') || text.includes('bi');
        } else if (techCategory === 'DevOps & Cloud') {
          matchCategory = text.includes('devops') || text.includes('aws') || text.includes('cloud') || text.includes('kubernetes') || text.includes('docker');
        }
      }

      return matchSearch && matchRegion && matchLocation && matchType && matchSalary && matchExp && matchCategory && matchUrgent && matchImmediate;
    });

    // Favorite filter
    if (onlyFavorites) {
      list = list.filter((j) => favoriteIds.has(j.id));
    }

    // Strict Grounding: Khi ở tab AI và đã có kết quả AI, chỉ hiển thị các JD đạt ngưỡng >= 40%
    if (activeTab === 'ai' && aiResult) {
      list = list.filter((j) => Boolean(aiResult.scores[j.id]));
    }

    // Apply sorting
    return list.sort((a, b) => {
      if (sortBy === 'salary_desc') return b.salary - a.salary;
      if (sortBy === 'popular') return (b.applicationsCount || 0) - (a.applicationsCount || 0);
      if (activeTab === 'ai' && sortBy === 'newest') {
        return getAiMatch(b).score - getAiMatch(a).score;
      }
      // default: newest
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [jobs, search, region, location, employmentType, salaryRange, experienceLevel, techCategory, onlyUrgent, onlyImmediate, onlyFavorites, favoriteIds, sortBy, activeTab, aiResult, getAiMatch]);

  // Reset về trang 1 khi thay đổi bộ lọc, tìm kiếm hoặc tab
  useEffect(() => {
    setCurrentPage(1);
  }, [search, region, location, employmentType, salaryRange, experienceLevel, techCategory, onlyUrgent, onlyImmediate, onlyFavorites, sortBy, activeTab]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / JOBS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedJobs = useMemo(() => {
    const start = (safePage - 1) * JOBS_PER_PAGE;
    return filtered.slice(start, start + JOBS_PER_PAGE);
  }, [filtered, safePage]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      if (typeof window !== 'undefined') {
        const jobsSection = document.getElementById('all-jobs-section');
        if (jobsSection) {
          jobsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }
  };

  const openJobs = jobs.filter((j) => j.status === 'Open');
  const totalApplications = jobs.reduce((s, j) => s + j.applicationsCount, 0);

  // Kiểm tra danh sách công việc đã ứng tuyển trước đó
  // CHỈ load khi người dùng đã đăng nhập để tránh hiển thị sai badge "Đã ứng tuyển"
  useEffect(() => {
    const currentUser = user || authStorage.getUser();
    if (!currentUser) {
      // Chưa đăng nhập: reset applied IDs về rỗng, không load từ localStorage
      setAppliedIds(new Set());
      return;
    }
    try {
      const email = currentUser.email;
      const userRaw = localStorage.getItem(`applied_jobs_${email}`);
      const userList: string[] = userRaw ? JSON.parse(userRaw) : [];
      const merged = new Set(userList);
      setAppliedIds(merged);
    } catch { }
  }, [user]);

  const handleToggleFavorite = (job: JobItem) => {
    const currentUser = user || authStorage.getUser();
    if (!currentUser) {
      router.push(`/login?from=${encodeURIComponent('/tim-viec')}&notice=apply_required`);
      return;
    }
    const nextFav = jobStorage.toggleFavorite(job.id, currentUser.email);
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (nextFav) next.add(job.id);
      else next.delete(job.id);
      return next;
    });
  };

  const handleApply = (job: JobItem) => {
    const currentUser = user || authStorage.getUser();
    if (!currentUser) {
      router.push(`/login?from=${encodeURIComponent(`/tim-viec?apply=${job.id}`)}&notice=apply_required`);
      return;
    }
    setApplyModal(job);
  };

  // Tự động mở form ứng tuyển nếu vừa đăng nhập xong và quay lại kèm query apply=jobId
  useEffect(() => {
    if (typeof window === 'undefined' || jobs.length === 0) return;
    const urlParams = new URLSearchParams(window.location.search);
    const applyJobId = urlParams.get('apply');
    if (applyJobId) {
      const targetJob = jobs.find((j) => j.id === applyJobId);
      const currentUser = user || authStorage.getUser();
      if (targetJob && currentUser) {
        setApplyModal(targetJob);
      }
    }
  }, [jobs, user]);

  const confirmApply = async () => {
    const currentUser = user || authStorage.getUser();
    if (!currentUser) {
      if (applyModal) {
        router.push(`/login?from=${encodeURIComponent(`/tim-viec?apply=${applyModal.id}`)}&notice=apply_required`);
      }
      return;
    }

    if (applyModal) {
      const targetJob = applyModal;
      setAppliedIds((prev) => {
        const next = new Set([...prev, targetJob.id]);
        try {
          const email = currentUser.email;
          if (email) {
            const list = Array.from(next);
            // Lưu theo email user, KHÔNG lưu global key để tránh leak sang tài khoản khác
            localStorage.setItem(`applied_jobs_${email}`, JSON.stringify(list));
          }
        } catch { }
        return next;
      });

      let cvName = 'CV_NguyenVanAnh_Frontend_2026.pdf';
      const savedCv = localStorage.getItem('user_cv_file');
      if (savedCv) {
        try {
          cvName = JSON.parse(savedCv).name || cvName;
        } catch { }
      }

      try {
        await fetch('/api/applications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobId: targetJob.id,
            jobTitle: targetJob.title,
            candidateName: currentUser.name || (currentUser.email ? currentUser.email.split('@')[0] : 'Ứng viên'),
            candidateEmail: currentUser.email || 'candidate@gmail.com',
            cvUrl: cvName,
          }),
        });
      } catch (err) {
        console.error('Failed to submit application to API:', err);
      }

      setApplySuccessJob(targetJob);
      setApplyModal(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 font-sans text-gray-900 dark:text-slate-100 transition-colors duration-200">
      {/* Auth Alert Banner */}
      {authAlert && (
        <div className="fixed top-20 inset-x-4 max-w-2xl mx-auto z-50 p-4 bg-red-600 text-white rounded-2xl shadow-2xl flex items-center justify-between gap-3 animate-fade-in-up border-2 border-red-400">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🛡️</span>
            <p className="text-xs font-bold leading-relaxed">{authAlert}</p>
          </div>
          <button
            onClick={() => setAuthAlert(null)}
            className="text-white/80 hover:text-white p-1 rounded-lg text-xs font-black"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── NAVBAR ── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">

          {/* Left: Brand Logo & Navigation Links */}
          <div className="flex items-center gap-2 xl:gap-6 min-w-0 flex-1">
            <div className="shrink-0">
              <BrandLogo variant="candidate" subtitle="Cổng Ứng Viên" />
            </div>

            <PublicNavLinks />
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
            {/* Dark/Light Mode Theme Toggle & Notification Bell */}
            <ThemeToggle showLabel={false} />
            <NotificationBell />

            {/* Lối tắt nhanh dành riêng cho từng vai trò */}
            {!user ? (
              <Link
                href="/tuyen-dung"
                id="nav-to-recruiter-page"
                className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold rounded-full shadow-[0_4px_16px_rgba(244,114,182,0.35)] transition-all duration-200 hover:scale-[1.02] whitespace-nowrap"
                title="Chuyển sang giao diện Dành cho Nhà tuyển dụng"
              >
                <span>Nhà tuyển dụng →</span>
              </Link>
            ) : isAdmin ? (
              <Link
                href="/dashboard"
                id="nav-to-admin-dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 hover:from-rose-700 hover:to-rose-600 text-white text-xs font-black shadow-md shadow-rose-500/25 transition-all hover:scale-105 border border-rose-400/30 whitespace-nowrap"
                title="Chuyển sang Bảng Điều Khiển Quản Trị Hệ Thống"
              >
                <span>🛡️</span>
                <span>Trang Quản Trị →</span>
              </Link>
            ) : isRecruiterUser ? (
              <Link
                href="/tuyen-dung"
                id="nav-to-recruiter-dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-rose-500 hover:from-violet-700 hover:to-rose-600 text-white text-xs font-bold shadow-md transition-all hover:scale-105 border border-violet-400/30 whitespace-nowrap"
                title="Chuyển sang Bàn Làm Việc Nhà Tuyển Dụng"
              >
                <span>🏢</span>
                <span>Bàn Làm Việc NTD →</span>
              </Link>
            ) : null}

            {user ? (
              <div className="relative">
                <button
                  id="user-menu-btn"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors border border-gray-200/80 dark:border-slate-700"
                >
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-sm ${isAdmin
                    ? 'bg-gradient-to-br from-rose-600 to-rose-500 ring-2 ring-rose-400/50'
                    : isRecruiterUser
                      ? 'bg-gradient-to-br from-rose-500 to-rose-500 ring-2 ring-pink-400/50'
                      : 'bg-gradient-to-br from-pink-500 to-rose-500'
                    }`}>
                    {isAdmin ? '🛡️' : user.email.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs font-bold text-gray-700 dark:text-slate-200 hidden sm:block max-w-[120px] truncate">
                    {user.email.split('@')[0]}
                  </span>
                  <svg className="w-3.5 h-3.5 text-gray-400 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Dropdown */}
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 py-1.5 z-50 overflow-hidden animate-fadeIn">
                    {/* Header thông tin người dùng với Role chuẩn xác */}
                    <div className="px-4 py-2.5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/60">
                      {isAdmin ? (
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                          <p className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                            🛡️ Quản trị viên hệ thống
                          </p>
                        </div>
                      ) : isRecruiterUser ? (
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-2 h-2 rounded-full bg-pink-400 animate-pulse" />
                          <p className="text-[10px] font-black text-pink-600 dark:text-pink-400 uppercase tracking-wider">
                            🏢 Nhà tuyển dụng
                          </p>
                        </div>
                      ) : (
                        <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-0.5">
                          👤 Ứng viên đang đăng nhập
                        </p>
                      )}
                      <p className="text-xs font-bold text-gray-800 dark:text-slate-100 truncate">{user.email}</p>
                    </div>

                    {/* Menu items dành riêng cho Admin */}
                    {isAdmin && (
                      <div className="p-2 space-y-1.5 border-b border-gray-100 dark:border-slate-800 bg-rose-50/40 dark:bg-rose-950/20">
                        <Link
                          href="/dashboard"
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-left px-3 py-2 text-xs font-bold text-white bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 hover:from-rose-700 hover:to-rose-600 rounded-xl transition-all flex items-center justify-between shadow-sm"
                        >
                          <div className="flex items-center gap-2">
                            <span>⚡</span>
                            <span>Bảng Điều Khiển Admin</span>
                          </div>
                          <span>→</span>
                        </Link>
                        <Link
                          href="/admin-jobs"
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-left px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-rose-600 rounded-lg transition-colors flex items-center gap-2 dark:bg-slate-900"
                        >
                          <span>📋</span>
                          <span>Quản lý tin tuyển dụng</span>
                        </Link>
                        <Link
                          href="/users"
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-left px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-rose-600 rounded-lg transition-colors flex items-center gap-2 dark:bg-slate-900"
                        >
                          <span>👥</span>
                          <span>Quản lý người dùng</span>
                        </Link>
                      </div>
                    )}

                    {/* Menu items dành cho Recruiter */}
                    {isRecruiterUser && !isAdmin && (
                      <div className="py-1 border-b border-pink-50 dark:border-slate-800">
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
                        <Link
                          href="/tim-viec"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                        >
                          <span>💼</span>
                          <span>Việc làm</span>
                        </Link>
                      </div>
                    )}

                    {/* Menu items dành cho Ứng viên */}
                    {!isAdmin && !isRecruiterUser && (
                      <>
                        <Link
                          href="/profile"
                          id="user-profile-link"
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-left px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <svg className="w-4 h-4 text-gray-400 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          Hồ sơ cá nhân &amp; CV
                        </Link>

                        <Link
                          href="/tao-cv"
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <span>✨</span>
                          <span>Tạo CV Online (AI)</span>
                        </Link>

                        <Link
                          href="/profile?tab=applied"
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <span>📝</span>
                          <span>Việc làm đã ứng tuyển ({appliedIds.size})</span>
                        </Link>

                        <Link
                          href="/profile?tab=favorites"
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <svg className="w-3.5 h-3.5 text-gray-500 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                          <span>Mục yêu thích ({favoriteIds.size})</span>
                        </Link>
                      </>
                    )}

                    <Link
                      href="/goi-vip/kiem-tra#wallet"
                      onClick={() => setUserMenuOpen(false)}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800 dark:bg-slate-950"
                    >
                      <span>💰</span>
                      <span>Ví tiền hoàn &amp; Ngân hàng</span>
                    </Link>

                    <button
                      id="download-app-btn"
                      onClick={() => {
                        setUserMenuOpen(false);
                        if (typeof window !== 'undefined') {
                          window.dispatchEvent(new CustomEvent('open-pwa-install'));
                        }
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-pink-600 dark:text-pink-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors flex items-center gap-2 border-b border-gray-50 dark:border-slate-800"
                    >
                      <svg className="w-4 h-4 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Tải về App Di Động (PWA)
                    </button>

                    <button
                      id="logout-btn"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2.5 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors flex items-center gap-2 pt-2"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Desktop Buttons */}
                <div className="hidden md:flex items-center gap-2">
                  <Link
                    href="/login"
                    className="text-xs font-bold text-gray-700 dark:text-slate-200 hover:text-pink-600 dark:hover:text-pink-400 transition-colors px-3 py-2 rounded-full hover:bg-pink-50 dark:hover:bg-slate-800"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    href="/login?tab=register"
                    className="px-5 py-2 bg-gradient-to-r from-pink-400 to-pink-500 hover:from-pink-500 hover:to-pink-600 text-white text-xs font-bold rounded-full transition-all shadow-[0_4px_16px_rgba(244,114,182,0.35)] whitespace-nowrap"
                  >
                    Đăng ký Ứng viên
                  </Link>
                </div>

                {/* Mobile Login Button (nhỏ gọn, không tràn lề) */}
                <Link
                  href="/login"
                  className="md:hidden inline-flex items-center px-3 py-1.5 bg-pink-50 dark:bg-rose-950/60 text-pink-600 dark:text-pink-400 hover:bg-pink-100 dark:hover:bg-rose-900/60 rounded-full text-xs font-bold transition-all border border-pink-200 dark:border-rose-900 whitespace-nowrap"
                >
                  Đăng nhập
                </Link>
              </>
            )}

            {/* Mobile Hamburger Menu Toggle Button (< md) */}
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Mở menu điều hướng di động"
              className="md:hidden p-1.5 rounded-xl text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200/80 dark:border-slate-700 transition-colors"
            >
              {mobileMenuOpen ? (
                <svg className="w-5 h-5 text-gray-700 dark:text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-gray-700 dark:text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* ── ROW 2 CHO MOBILE/TABLET: Thanh điều hướng ── */}
        <div className="lg:hidden px-3 pb-2 pt-0.5 border-t border-gray-100/70 dark:border-slate-800/70 flex items-center justify-center">
          <PublicNavLinks mobileVariant />
        </div>

        {/* ── MOBILE MENU ACCORDION / DRAWER ── */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-b border-gray-200 dark:border-slate-800 px-4 py-4 space-y-3 shadow-xl">
            {/* Navigation links */}
            <div className="space-y-1">
              <Link
                href="/"
                onClick={() => {
                  switchTab('normal');
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors ${activeTab === 'normal' && typeof window !== 'undefined' && window.location.pathname === '/'
                  ? 'text-pink-600 dark:text-pink-400 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-rose-800/50'
                  : 'text-gray-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-slate-800'
                  }`}
              >
                <span className="text-base">🏠</span>
                <span>Trang Chủ</span>
              </Link>
              <Link
                href="/tim-viec"
                onClick={() => {
                  switchTab('normal');
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors ${activeTab === 'normal'
                  ? 'text-pink-600 dark:text-pink-400 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-rose-800/50'
                  : 'text-gray-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-slate-800'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-base">💼</span>
                  <span>Việc Làm Thường</span>
                </div>
              </Link>
              <Link
                href="/goi-y-ai"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors text-gray-800 dark:text-slate-100 hover:bg-indigo-50 dark:hover:bg-slate-800"
              >
                <div className="flex items-center gap-3">
                  <span className="text-base">⚡</span>
                  <span>Gợi Ý Việc Làm Bằng AI</span>
                </div>
                <span className="px-1.5 py-0.5 text-[9px] font-black bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-md animate-pulse">
                  AI
                </span>
              </Link>
              <Link
                href="/lien-he"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-gray-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-base">📞</span>
                  <span>Liên Hệ</span>
                </div>
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              </Link>
            </div>

            <div className="h-px bg-gray-100 dark:bg-slate-800 w-full" />

            {/* Actions for Mobile */}
            <div className="space-y-2 pt-1">
              {!user ? (
                <>
                  <Link
                    href="/login?tab=register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-pink-400 to-pink-500 hover:from-pink-500 hover:to-pink-600 text-white text-xs font-bold rounded-full transition-all shadow-[0_4px_16px_rgba(244,114,182,0.35)]"
                  >
                    <span>✨ Đăng ký Ứng viên Miễn phí</span>
                  </Link>
                  <Link
                    href="/tuyen-dung"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold rounded-full shadow-[0_4px_16px_rgba(244,114,182,0.35)] transition-all"
                  >
                    <span>🏢 Dành cho Nhà tuyển dụng →</span>
                  </Link>
                </>
              ) : isAdmin ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 hover:from-rose-700 text-white text-xs font-black rounded-xl transition-all shadow-md shadow-rose-600/30"
                >
                  <span>🛡️ Vào Bảng Điều Khiển Admin →</span>
                </Link>
              ) : isRecruiterUser ? (
                <Link
                  href="/tuyen-dung"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-rose-500 to-rose-500 text-white text-xs font-bold rounded-xl transition-all shadow-md"
                >
                  <span>🏢 Bàn Làm Việc Nhà Tuyển Dụng →</span>
                </Link>
              ) : (
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold rounded-xl transition-all"
                >
                  <span>Xem Hồ Sơ &amp; CV Cá Nhân</span>
                </Link>
              )}

              {/* PWA download button on mobile */}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('open-pwa-install'));
                  }
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-pink-600 dark:text-pink-400 bg-blue-50/60 dark:bg-slate-800/60 border border-blue-200/50 dark:border-slate-700"
              >
                <svg className="w-4 h-4 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Cài Đặt App Di Động (PWA)</span>
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* ── HERO SECTION WITH SOFT PASTEL PINK BLUSH AURA (NGUYÊN MẪU STITCH) ── */}
      <section className="relative w-full bg-gradient-to-b from-pink-50/70 via-white to-[#fff8fa] dark:from-slate-900 dark:via-slate-950 dark:to-slate-950 pt-28 pb-10 md:pb-14 border-b border-pink-100/60 dark:border-slate-800 transition-colors">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 relative z-10 flex flex-col items-center text-center">

          <div className="inline-flex items-center gap-2 bg-pink-50/90 dark:bg-rose-950/60 border border-pink-200/60 dark:border-rose-900 px-3.5 py-1 rounded-full mb-4 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs text-pink-700 dark:text-pink-300 font-semibold">{openJobs.length} vị trí đang mở tuyển dụng trên toàn quốc</span>
          </div>

          <div className="relative w-full max-w-3xl mx-auto">
            <h1 className="text-3xl md:text-5xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-tight">
              Tìm việc làm phù hợp theo vùng miền <span className="block mt-1 text-pink-600 dark:text-pink-400">ứng dụng trí tuệ nhân tạo</span>
            </h1>
            <p className="text-sm md:text-base text-gray-600 dark:text-slate-300 max-w-2xl mx-auto mt-3 leading-relaxed">
              Kết nối thông minh ứng viên tài năng với các doanh nghiệp công nghệ uy tín tại Miền Bắc, Miền Trung, Miền Nam và Remote.
            </p>
          </div>

          {/* Form tìm kiếm con nhộng Stitch */}
          <div className="w-full max-w-2xl mt-6">
            <form onSubmit={(e) => e.preventDefault()} className="flex items-center bg-white dark:bg-slate-900 p-1.5 pl-4 rounded-full shadow-[0_4px_20px_rgba(244,114,182,0.12)] dark:shadow-none border border-pink-200 dark:border-slate-700 focus-within:border-pink-400 dark:focus-within:border-pink-500 focus-within:shadow-[0_6px_24px_rgba(244,114,182,0.18)] transition-all">
              <span className="material-symbols-outlined text-[22px] text-pink-400 mr-2">search</span>
              <input
                className="w-full bg-transparent py-2 text-sm md:text-base text-gray-800 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none"
                placeholder="Tìm chức danh, công nghệ, công ty..."
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} className="text-gray-400 hover:text-pink-500 mr-2 text-xs font-bold">
                  ✕
                </button>
              )}
              <button
                type="button"
                className="text-sm font-semibold text-white bg-pink-500 hover:bg-pink-600 px-6 py-2.5 rounded-full shadow-sm transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <span>Tìm kiếm</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </form>
          </div>

          {/* Ticker 4 khối thống kê Stitch */}
          <div className="w-full max-w-3xl grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8">
            <div className="bg-white/80 dark:bg-slate-900/90 p-3 rounded-xl border border-pink-100 dark:border-slate-800 flex items-center gap-3 shadow-xs hover:border-pink-200 dark:hover:border-pink-800 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-pink-50 dark:bg-rose-950/60 flex items-center justify-center text-pink-500 dark:text-pink-400 shrink-0">
                <span className="material-symbols-outlined text-[18px]">work</span>
              </div>
              <div className="text-left">
                <div className="text-lg font-bold text-gray-800 dark:text-white leading-tight">{openJobs.length}</div>
                <div className="text-[11px] text-gray-500 dark:text-slate-400 font-medium">Việc đang tuyển</div>
              </div>
            </div>

            <div className="bg-white/80 dark:bg-slate-900/90 p-3 rounded-xl border border-pink-100 dark:border-slate-800 flex items-center gap-3 shadow-xs hover:border-pink-200 dark:hover:border-pink-800 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-pink-50 dark:bg-rose-950/60 flex items-center justify-center text-pink-500 dark:text-pink-400 shrink-0">
                <span className="material-symbols-outlined text-[18px]">assignment</span>
              </div>
              <div className="text-left">
                <div className="text-lg font-bold text-gray-800 dark:text-white leading-tight">{jobs.length}</div>
                <div className="text-[11px] text-gray-500 dark:text-slate-400 font-medium">Tổng tin đăng</div>
              </div>
            </div>

            <div className="bg-white/80 dark:bg-slate-900/90 p-3 rounded-xl border border-pink-100 dark:border-slate-800 flex items-center gap-3 shadow-xs hover:border-pink-200 dark:hover:border-pink-800 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-pink-50 dark:bg-rose-950/60 flex items-center justify-center text-pink-500 dark:text-pink-400 shrink-0">
                <span className="material-symbols-outlined text-[18px]">group</span>
              </div>
              <div className="text-left">
                <div className="text-lg font-bold text-gray-800 dark:text-white leading-tight">{totalApplications}</div>
                <div className="text-[11px] text-gray-500 dark:text-slate-400 font-medium">Lượt ứng tuyển</div>
              </div>
            </div>

            <div className="bg-white/80 dark:bg-slate-900/90 p-3 rounded-xl border border-pink-100 dark:border-slate-800 flex items-center gap-3 shadow-xs hover:border-pink-200 dark:hover:border-pink-800 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-pink-50 dark:bg-rose-950/60 flex items-center justify-center text-pink-500 dark:text-pink-400 shrink-0">
                <span className="material-symbols-outlined text-[18px]">psychology</span>
              </div>
              <div className="text-left">
                <div className="text-lg font-bold text-gray-800 dark:text-white leading-tight">24/7</div>
                <div className="text-[11px] text-gray-500 dark:text-slate-400 font-medium">Hỗ trợ AI</div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── NAVIGATION TABS & FILTERS IN PASTEL PALETTE (STITCH NGUYÊN MẪU) ── */}
      <section className="w-full bg-white dark:bg-slate-900 py-4 shadow-xs border-b border-pink-100/80 dark:border-slate-800 transition-colors">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 flex flex-col gap-3">

          {/* Top row: Tab Việc Làm Thường vs Gợi ý AI & Counter/Sort */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-pink-50 dark:border-slate-800">
            <div className="inline-flex items-center p-1 bg-pink-50 dark:bg-slate-800 rounded-xl border border-pink-100/80 dark:border-slate-700 w-fit">
              <button
                type="button"
                onClick={() => switchTab('normal')}
                className={`flex items-center gap-1.5 font-semibold text-xs md:text-sm px-4 py-1.5 rounded-lg shadow-xs cursor-pointer transition-all ${activeTab === 'normal'
                  ? 'bg-pink-500 text-white shadow-xs'
                  : 'text-gray-600 dark:text-slate-300 hover:text-pink-600 dark:hover:text-pink-400'
                  }`}
              >
                <span className="material-symbols-outlined text-[18px]">business_center</span>
                <span>Việc Làm Thường</span>
                <span className="bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 text-[10px] font-bold px-1.5 py-0.2 rounded-full">{jobs.length}</span>
              </button>

              <Link
                href="/goi-y-ai"
                className="flex items-center gap-1.5 font-semibold text-xs md:text-sm px-4 py-1.5 rounded-lg transition-all cursor-pointer text-gray-600 dark:text-slate-300 hover:text-pink-600 dark:hover:text-pink-400"
              >
                <span className="material-symbols-outlined text-[18px] text-pink-500">bolt</span>
                <span>Gợi Ý Bằng AI</span>
                <span className="bg-pink-100 dark:bg-rose-950/70 text-pink-600 dark:text-pink-300 text-[10px] font-semibold px-1.5 py-0.2 rounded-full">MATCH</span>
              </Link>
            </div>

            <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-slate-300">
              <span>Hiển thị: <strong className="text-gray-900 dark:text-white font-semibold">{filtered.length} việc làm phù hợp</strong></span>
              <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-slate-400">
                <span className="material-symbols-outlined text-[16px] text-pink-500">sort</span>
                <span>Sắp xếp:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-pink-50/70 dark:bg-slate-800 border border-pink-200/60 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                >
                  <option value="newest">Mới nhất</option>
                  <option value="salary_desc">Lương cao nhất</option>
                  <option value="popular">Ứng tuyển nhiều nhất</option>
                </select>
              </div>
            </div>
          </div>

          {/* Bottom row: Lọc vùng miền & Dropdown */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 mr-1">Vùng miền:</span>
              {(['Tất cả', 'Miền Bắc', 'Miền Trung', 'Miền Nam', 'Remote'] as RegionType[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRegion(r)}
                  className={`text-xs px-3 py-1 rounded-lg transition-colors cursor-pointer ${region === r
                    ? 'bg-pink-500 text-white font-medium shadow-xs'
                    : 'bg-pink-50 dark:bg-slate-800 hover:bg-pink-100 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 font-medium border border-pink-100 dark:border-slate-700'
                    }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="bg-pink-50/60 dark:bg-slate-800 hover:bg-pink-50 dark:hover:bg-slate-700 border border-pink-100 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-xs font-medium px-3 py-1 rounded-lg focus:outline-none cursor-pointer"
              >
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t === 'Tất cả' ? 'Hình thức: Tất cả' : t}</option>
                ))}
              </select>

              <select
                value={salaryRange}
                onChange={(e) => setSalaryRange(Number(e.target.value))}
                className="bg-pink-50/60 dark:bg-slate-800 hover:bg-pink-50 dark:hover:bg-slate-700 border border-pink-100 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-xs font-medium px-3 py-1 rounded-lg focus:outline-none cursor-pointer"
              >
                {SALARY_RANGES.map((s, idx) => (
                  <option key={s.label} value={idx}>{idx === 0 ? 'Mức lương: Tất cả' : s.label}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnlyUrgent((prev) => !prev)}
                className={`text-xs px-3 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer border ${onlyUrgent
                  ? 'bg-pink-500 text-white font-bold border-pink-500 shadow-xs'
                  : 'bg-pink-50 dark:bg-slate-800 hover:bg-pink-100 dark:hover:bg-slate-700 text-pink-600 dark:text-pink-400 font-medium border-pink-200/60 dark:border-slate-700'
                  }`}
              >
                <span className="material-symbols-outlined text-[15px]">local_fire_department</span>
                <span>Tuyển Gấp</span>
              </button>

              <button
                type="button"
                onClick={() => setOnlyFavorites((prev) => !prev)}
                className={`text-xs px-3 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer border ${onlyFavorites
                  ? 'bg-pink-500 text-white font-bold border-pink-500 shadow-xs'
                  : 'bg-pink-50 dark:bg-slate-800 hover:bg-pink-100 dark:hover:bg-slate-700 text-gray-600 dark:text-slate-200 font-medium border-pink-100 dark:border-slate-700'
                  }`}
              >
                <span className="material-symbols-outlined text-[15px] text-pink-400">favorite</span>
                <span>Đã lưu ({favoriteIds.size})</span>
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* ── REGION & FILTER BAR (Cuộn tự nhiên theo trang, không bị ghim cứng đè màn hình) ── */}
      <section className="relative z-20 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 shadow-sm transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 space-y-3">

          {/* Row 1: Phân loại Vùng Miền (Region Classification Tabs) - Mobile Responsive Wrap */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5 flex-shrink-0 mr-1">
              <svg className="w-4 h-4 text-pink-600 dark:text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 002 2h1.5a2.5 2.5 0 002.5-2.5V7.8m-4.5 10.3A9 9 0 103.055 11" />
              </svg>
              Vùng miền:
            </span>

            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {REGIONS.map((r) => {
                const isActive = region === r.id;
                const shortName = r.id === 'Tất cả' ? 'Tất cả' : r.id === 'Remote' ? 'Remote' : r.name;
                return (
                  <button
                    key={r.id}
                    onClick={() => handleRegionChange(r.id)}
                    className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 border tap-press hover:scale-105 active:scale-95 ${isActive
                      ? 'bg-pink-500 text-white border-pink-500 shadow-md shadow-blue-500/20 scale-105'
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200/80 dark:border-slate-700 hover:bg-gray-200 dark:hover:bg-slate-700 hover:shadow-sm'
                      }`}
                  >
                    <span className="text-xs">{r.icon}</span>
                    <span className="sm:hidden">{shortName}</span>
                    <span className="hidden sm:inline">{r.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-px bg-gray-100 dark:bg-slate-800 w-full" />

          {/* Row 2: Secondary filters (City, Employment Type, Salary, Sort, Toggle Advanced) */}
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex flex-wrap gap-2 items-center">
              {/* City Location Filter Pills */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-gray-400 dark:text-slate-500 hidden sm:inline">Địa điểm:</span>
                <div className="flex gap-1 flex-wrap">
                  {availableCities.map((loc) => (
                    <button
                      key={loc}
                      onClick={() => setLocation(loc)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-all tap-press hover:scale-105 active:scale-95 ${location === loc
                        ? 'bg-pink-500 text-white shadow-sm'
                        : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                        }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="w-px h-4 bg-gray-200 dark:bg-slate-800 hidden md:block" />

              {/* Employment type */}
              <div className="flex gap-1 flex-wrap">
                {EMPLOYMENT_TYPES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setEmploymentType(t)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${employmentType === t
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                      }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="w-px h-4 bg-gray-200 dark:bg-slate-800 hidden md:block" />

              {/* Salary Dropdown */}
              <select
                value={salaryRange}
                onChange={(e) => setSalaryRange(Number(e.target.value))}
                className="text-xs font-semibold text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-800 border-0 rounded-full px-3 py-1.5 cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors outline-none"
              >
                {SALARY_RANGES.map((r, i) => (
                  <option key={i} value={i} className="bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200">
                    {r.label}
                  </option>
                ))}
              </select>

              <div className="w-px h-4 bg-gray-200 dark:bg-slate-800 hidden md:block" />

              {/* Quick Filter: Tuyển Gấp 🔥 */}
              <button
                onClick={() => setOnlyUrgent((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all border ${onlyUrgent
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white border-red-500 shadow-md shadow-red-500/20 scale-105 animate-pulse'
                  : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800 hover:bg-red-100'
                  }`}
              >
                <span>🔥</span>
                <span>Tuyển Gấp</span>
              </button>

              {/* Quick Filter: Việc làm Yêu thích (Icon không màu) */}
              <button
                type="button"
                onClick={() => setOnlyFavorites((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all border ${onlyFavorites
                  ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white shadow-sm scale-105'
                  : 'bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700'
                  }`}
              >
                <svg
                  className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : 'fill-none'}`}
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <span>Yêu thích ({favoriteIds.size})</span>
              </button>

              {/* Advanced Filter Toggle Button */}
              <button
                onClick={() => setShowAdvancedFilters((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${showAdvancedFilters || activeFilterCount > 0
                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-pink-600 text-pink-600 dark:text-pink-400'
                  : 'bg-gray-100 dark:bg-slate-800 border-transparent text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                  }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                <span>Bộ lọc chuyên sâu</span>
                {activeFilterCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-pink-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Right: Sort & Results count */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-xs">
                <span className="text-gray-400 dark:text-slate-500 font-medium">Sắp xếp:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="text-xs font-semibold text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-800 border-0 rounded-lg px-2.5 py-1 cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors outline-none"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {activeFilterCount > 0 && (
                <button
                  onClick={resetAllFilters}
                  className="text-xs font-bold text-red-500 hover:text-red-600 dark:text-red-400 hover:underline flex items-center gap-1"
                  title="Xóa tất cả bộ lọc"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Xóa lọc
                </button>
              )}

              <div className="text-xs text-gray-500 dark:text-slate-400 font-medium border-l border-gray-200 dark:border-slate-800 pl-3">
                Tìm thấy <span className="text-pink-600 dark:text-pink-400 font-bold">{filtered.length}</span> việc làm
              </div>
            </div>
          </div>

          {/* Row 3: Advanced Filters Panel (Expandable) */}
          {showAdvancedFilters && (
            <div className="pt-3 border-t border-gray-100 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50/70 dark:bg-slate-800/40 p-3.5 rounded-2xl animate-fadeIn">
              {/* Filter 1: Kinh nghiệm */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  Kinh nghiệm làm việc:
                </label>
                <div className="flex gap-1.5 flex-wrap">
                  {EXPERIENCE_LEVELS.map((exp) => (
                    <button
                      key={exp}
                      onClick={() => setExperienceLevel(exp)}
                      className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${experienceLevel === exp
                        ? 'bg-pink-500 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-pink-300'
                        }`}
                    >
                      {exp}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filter 2: Chuyên môn */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                  </svg>
                  Chuyên môn &amp; Lĩnh vực:
                </label>
                <div className="flex gap-1.5 flex-wrap">
                  {TECH_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setTechCategory(cat)}
                      className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${techCategory === cat
                        ? 'bg-gradient-to-r from-rose-500 to-rose-500 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-violet-400'
                        }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── JOB LISTINGS ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {activeTab === 'ai' && !user ? (
          <div className="mb-8 p-6 sm:p-10 rounded-3xl bg-gradient-to-br from-pink-50 via-rose-50/70 to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 border border-pink-200 dark:border-pink-900/50 text-center shadow-sm">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 text-white flex items-center justify-center text-2xl shadow-md">
              🔐
            </div>
            <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white mb-2">
              Đăng nhập &amp; Tải CV lên để AI gợi ý việc làm phù hợp
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 max-w-xl mx-auto mb-6 leading-relaxed">
              Hệ thống AI (Gemini / ChatGPT) cần đọc nội dung CV thực tế của bạn để phân tích kỹ năng, kinh nghiệm và chấm điểm mức độ phù hợp cho từng công việc.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs sm:text-sm font-bold shadow-md transition-all"
              >
                Đăng nhập để tiếp tục →
              </Link>
              <button
                type="button"
                onClick={() => switchTab('normal')}
                className="px-5 py-2.5 rounded-xl border border-pink-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs sm:text-sm font-semibold hover:bg-pink-50 dark:hover:bg-slate-700 transition-colors"
              >
                Xem tất cả việc làm thường
              </button>
            </div>
          </div>
        ) : activeTab === 'ai' && user && !userCv ? (
          <div className="mb-8 p-6 sm:p-10 rounded-3xl bg-gradient-to-br from-pink-50 via-rose-50/70 to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 border border-pink-200 dark:border-pink-900/50 text-center shadow-sm">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 text-white flex items-center justify-center text-2xl shadow-md">
              📄
            </div>
            <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white mb-2">
              Bạn chưa tải CV lên hệ thống
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 max-w-xl mx-auto mb-6 leading-relaxed">
              Xin chào <span className="font-bold text-pink-600 dark:text-pink-400">{user.name || user.email}</span>! Hãy tải CV của bạn lên (PDF, DOC, DOCX hoặc TXT) để AI phân tích nội dung CV và gợi ý các công việc phù hợp nhất.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <label className="cursor-pointer px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs sm:text-sm font-bold shadow-md transition-all inline-flex items-center gap-2">
                <span>📤 Tải CV lên ngay</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleQuickCvUpload}
                  className="hidden"
                />
              </label>
              <Link
                href="/profile?tab=cv"
                className="px-5 py-2.5 rounded-xl border border-pink-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-pink-600 dark:text-pink-400 text-xs sm:text-sm font-semibold hover:bg-pink-50 dark:hover:bg-slate-700 transition-colors"
              >
                Quản lý CV trong Hồ sơ →
              </Link>
            </div>
          </div>
        ) : (
          <>
            {!loading && activeFilterCount === 0 && (
              <>
                <UrgentJobsSection jobs={jobs} onApply={handleApply} />
                <ImmediateJobsSection jobs={jobs} onApply={handleApply} />
              </>
            )}

            {loading ? (
              /* Skeleton loading state */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-6 animate-pulse">
                    <div className="flex gap-3 mb-4">
                      <div className="w-12 h-12 bg-gray-200 dark:bg-slate-800 rounded-xl flex-shrink-0" />
                      <div className="flex-1 space-y-2 pt-1">
                        <div className="h-3 bg-gray-200 dark:bg-slate-800 rounded-full w-2/3" />
                        <div className="h-3 bg-gray-200 dark:bg-slate-800 rounded-full w-1/3" />
                      </div>
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded-full" />
                      <div className="h-3 bg-gray-200 dark:bg-slate-800 rounded-full w-4/5" />
                      <div className="h-3 bg-gray-200 dark:bg-slate-800 rounded-full w-3/5" />
                    </div>
                    <div className="flex gap-2 mb-4">
                      <div className="h-6 bg-gray-200 dark:bg-slate-800 rounded-full w-20" />
                      <div className="h-6 bg-gray-200 dark:bg-slate-800 rounded-full w-24" />
                    </div>
                    <div className="h-10 bg-gray-100 dark:bg-slate-800 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              /* Empty state */
              <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm max-w-xl mx-auto p-8">
                <div className="w-20 h-20 bg-blue-50 dark:bg-slate-800 text-pink-600 dark:text-pink-400 rounded-full flex items-center justify-center mx-auto mb-5">
                  <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-gray-800 dark:text-slate-100 mb-2">Không tìm thấy việc làm phù hợp</h3>
                <p className="text-gray-500 dark:text-slate-400 text-sm mb-6">Thử thay đổi từ khóa, chọn vùng miền khác hoặc đặt lại bộ lọc.</p>
                <button
                  onClick={resetAllFilters}
                  className="px-5 py-2.5 bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold rounded-xl transition-colors shadow-md"
                >
                  Đặt lại tất cả bộ lọc
                </button>
              </div>
            ) : (
              <>
                {/* AI Recommendation Banner */}
                {activeTab === 'ai' && user && userCv && (
                  <div className="mb-8 space-y-6">
                    {/* AI Matcher Hero Panel (Stitch Pastel Pink) */}
                    <section className="relative w-full bg-white/95 dark:bg-slate-900 backdrop-blur-md rounded-3xl p-6 md:p-8 shadow-lg shadow-pink-200/30 dark:shadow-none border border-pink-100 dark:border-slate-800 overflow-hidden">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-pink-300 text-xs font-bold border border-rose-100 dark:border-rose-900">
                          <span className="animate-pulse">✨</span>
                          <span>{aiLoading ? 'Đang phân tích CV...' : (aiResult?.modelName || 'AI Smart Matching Engine')}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-slate-400">
                          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                          <span>Dữ liệu thời gian thực: {jobs.length} việc làm mở tuyển</span>
                        </div>
                      </div>

                      <div className="max-w-3xl mb-6">
                        <h3 className="text-xl md:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-snug mb-2">
                          Trợ Lý AI Đề Xuất Việc Làm Tương Thích &amp; Phân Tích CV
                        </h3>
                        <p className="text-xs md:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
                          {aiResult?.cvSummary || 'AI đọc trực tiếp nội dung CV của bạn và đối chiếu với các tin tuyển dụng đang mở để chọn ra cơ hội phù hợp nhất.'}
                        </p>
                      </div>

                      {/* CV Active Card Bar */}
                      <div className="bg-rose-50/70 dark:bg-slate-800/80 rounded-2xl p-4 md:p-5 border border-rose-100/80 dark:border-slate-700 space-y-4">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center text-white text-xl shadow-md shrink-0">
                              📄
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-gray-900 dark:text-white text-sm md:text-base">{userCv.name}</span>
                                {aiResult && (
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                                    ATS Score: {aiResult.cvScore}/100
                                  </span>
                                )}
                                {aiResult?.cvLevel && (
                                  <span className="px-2 py-0.5 rounded-md bg-pink-100 dark:bg-rose-900/60 text-pink-700 dark:text-pink-300 text-xs font-bold">
                                    {aiResult.cvLevel}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                                Dung lượng: {userCv.size} • Đã bóc tách {aiResult?.detectedSkills?.length || 0} kỹ năng từ CV thật
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-slate-700 p-0.5">
                              {([
                                { id: 'auto', label: 'Tự động' },
                                { id: 'gemini', label: 'Gemini' },
                                { id: 'openai', label: 'ChatGPT' },
                              ] as const).map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => {
                                    setAiProvider(p.id);
                                    runAiAnalysis(userCv, p.id);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${aiProvider === p.id
                                    ? 'bg-pink-500 text-white'
                                    : 'text-gray-600 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800'
                                    }`}
                                >
                                  {p.label}
                                </button>
                              ))}
                            </div>

                            <label className="cursor-pointer px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-rose-100/60 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 hover:text-rose-600 border border-pink-200/70 dark:border-slate-700 font-semibold text-xs transition-all shadow-xs">
                              ⇄ Đổi CV khác
                              <input
                                type="file"
                                accept=".pdf,.doc,.docx,.txt"
                                onChange={handleQuickCvUpload}
                                className="hidden"
                              />
                            </label>

                            <button
                              type="button"
                              disabled={aiLoading}
                              onClick={() => runAiAnalysis(userCv, aiProvider)}
                              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 disabled:opacity-50 text-white font-bold text-xs shadow-sm transition-all"
                            >
                              {aiLoading ? '⏳ Đang phân tích...' : '🔄 Phân tích lại'}
                            </button>
                          </div>
                        </div>

                        {aiError && (
                          <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                            ⚠️ {aiError}
                          </p>
                        )}
                        {aiResult?.note && (
                          <p className="text-xs text-amber-700 dark:text-amber-300">
                            ℹ️ {aiResult.note}
                          </p>
                        )}
                      </div>
                    </section>

                    {/* AI Insights Dashboard Metric Strip (4 Cards) */}
                    {aiResult && !aiLoading && (
                      <>
                        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-pink-100/80 dark:border-slate-800 shadow-xs">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-500">Độ Tương Thích Cao Nhất</span>
                              <span>🎯</span>
                            </div>
                            <div className="text-3xl font-extrabold text-gray-900 dark:text-white">
                              {filtered.length > 0 ? Math.max(...filtered.map((j) => getAiMatch(j).score)) : 0}%
                            </div>
                            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                              Dựa trên {aiResult.detectedSkills.length} kỹ năng đọc từ CV
                            </p>
                          </div>

                          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-pink-100/80 dark:border-slate-800 shadow-xs">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-500">Cơ Hội Phù Hợp</span>
                              <span>💼</span>
                            </div>
                            <div className="text-3xl font-extrabold text-gray-900 dark:text-white">{filtered.length}</div>
                            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                              Việc làm đạt ngưỡng tương thích ≥ 40%
                            </p>
                          </div>

                          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-pink-100/80 dark:border-slate-800 shadow-xs">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-500">Điểm Đánh Giá CV</span>
                              <span>📊</span>
                            </div>
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-3xl font-extrabold text-pink-600 dark:text-pink-400">{aiResult.cvScore}</span>
                              <span className="text-xs font-bold text-gray-400">/100</span>
                            </div>
                            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                              Cấp độ ước tính: {aiResult.cvLevel}
                            </p>
                          </div>

                          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-pink-100/80 dark:border-slate-800 shadow-xs">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-500">Kỹ Năng Nổi Trội</span>
                              <span>🧠</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              {aiResult.detectedSkills.slice(0, 5).map((skill) => (
                                <span
                                  key={skill}
                                  className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-pink-300 font-bold text-[11px]"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        </section>

                        {/* Điểm mạnh & Góp ý nâng cấp CV */}
                        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/40 shadow-xs">
                            <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 mb-2">
                              ✅ Điểm mạnh trích xuất từ CV
                            </div>
                            <ul className="space-y-1.5">
                              {(aiResult.cvStrengths.length > 0 ? aiResult.cvStrengths : ['Hồ sơ rõ ràng, sẵn sàng ứng tuyển']).map((item, idx) => (
                                <li key={idx} className="text-xs text-gray-700 dark:text-slate-300 leading-relaxed flex items-start gap-1.5">
                                  <span className="text-emerald-500 mt-0.5">•</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-100 dark:border-amber-900/40 shadow-xs">
                            <div className="text-xs font-extrabold text-amber-700 dark:text-amber-400 mb-2">
                              💡 Góp ý nâng cấp CV để tăng % Match
                            </div>
                            <ul className="space-y-1.5">
                              {(aiResult.cvImprovements.length > 0 ? aiResult.cvImprovements : ['Bổ sung số liệu kết quả dự án để tăng tỷ lệ phỏng vấn']).map((item, idx) => (
                                <li key={idx} className="text-xs text-gray-700 dark:text-slate-300 leading-relaxed flex items-start gap-1.5">
                                  <span className="text-amber-500 mt-0.5">•</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </section>
                      </>
                    )}
                  </div>
                )}

                {activeTab === 'ai' && aiLoading ? (
                  <div className="py-14 text-center rounded-2xl border border-pink-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60">
                    <div className="w-10 h-10 mx-auto mb-3 rounded-full border-4 border-pink-200 border-t-pink-500 animate-spin dark:border-rose-900/60" />
                    <p className="text-sm font-bold text-gray-800 dark:text-slate-200">
                      AI đang đọc và đối chiếu nội dung CV của bạn với danh sách việc làm...
                    </p>
                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                      Vui lòng chờ vài giây.
                    </p>
                  </div>
                ) : (
                  <>
                    <div id="all-jobs-section" className="flex items-center justify-between mb-6 scroll-mt-24">
                      <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                        <span>
                          {activeTab === 'ai'
                            ? '⚡ Danh sách việc làm được AI gợi ý theo CV'
                            : search
                              ? `Kết quả cho "${search}"`
                              : region !== 'Tất cả'
                                ? `Việc làm khu vực ${region}`
                                : 'Tất cả việc làm thường'}
                        </span>
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${activeTab === 'ai'
                          ? 'bg-pink-100 text-pink-700'
                          : 'bg-pink-50 text-pink-600 border border-pink-200/70'
                          }`}>
                          {filtered.length} việc
                        </span>
                      </h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {paginatedJobs.map((job) => (
                        <div key={job.id} className="relative">
                          {appliedIds.has(job.id) && (
                            <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500 text-white text-xs font-semibold rounded-full shadow-md">
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                              </svg>
                              Đã ứng tuyển
                            </div>
                          )}
                          <PublicJobCard
                            job={job}
                            onApply={handleApply}
                            isApplied={appliedIds.has(job.id)}
                            isFavorite={favoriteIds.has(job.id)}
                            onToggleFavorite={handleToggleFavorite}
                            aiMatchScore={activeTab === 'ai' ? getAiMatch(job).score : undefined}
                            aiMatchReason={activeTab === 'ai' ? getAiMatch(job).reason : undefined}
                          />
                        </div>
                      ))}
                    </div>

                    {totalPages > 1 && (
                      <div className="flex items-center justify-center gap-3 pt-6">
                        <button
                          type="button"
                          disabled={safePage === 1}
                          onClick={() => handlePageChange(safePage - 1)}
                          aria-label="Trang trước"
                          className="w-8 h-8 rounded-full border border-gray-200 dark:border-slate-700 flex items-center justify-center text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                          ‹
                        </button>
                        <span className="text-xs font-bold text-gray-700 dark:text-slate-300">
                          {safePage} / {totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safePage === totalPages}
                          onClick={() => handlePageChange(safePage + 1)}
                          aria-label="Trang sau"
                          className="w-8 h-8 rounded-full border border-gray-200 dark:border-slate-700 flex items-center justify-center text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                          ›
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}

        {/* ── HOTLINE BANNER, CAREER HANDBOOK & FOOTER LINKS SECTIONS ── */}
        <HotlineBannerSection />
        <CareerHandbookSection />
        <FooterLinksSection />
      </main>

      {/* ── FOOTER ── */}
      <footer className="bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 mt-16 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center text-white font-bold text-xs">
              VN
            </div>
            <span className="text-sm font-semibold text-gray-700 dark:text-slate-300">Tuyển Dụng Việt Platform</span>
          </div>
          <p className="text-xs text-gray-400 dark:text-slate-500">© 2026 Hệ thống Tìm việc &amp; Tuyển dụng Đa nền tảng. All rights reserved.</p>
          <div className="flex items-center gap-4 text-xs">
            <Link href="/lien-he" className="text-gray-500 dark:text-slate-400 hover:text-pink-600 dark:hover:text-pink-400 font-medium">
              Liên hệ &amp; Hỗ trợ
            </Link>
            <span className="text-gray-300 dark:text-slate-700">·</span>
            <Link href="/login" className="text-pink-600 dark:text-pink-400 hover:underline font-medium">
              Đăng nhập hệ thống →
            </Link>
          </div>
        </div>
      </footer>



      {/* ── APPLY MODAL ── */}
      {applyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setApplyModal(null)} />
          <div className="relative bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl shadow-2xl p-8 max-w-md w-full transition-all space-y-5">
            <button
              onClick={() => setApplyModal(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 dark:text-slate-500 transition-colors"
            >
              ✕
            </button>

            <div className="text-center">
              <div className="w-14 h-14 bg-gradient-to-br from-pink-400 to-rose-500 rounded-2xl flex items-center justify-center text-white text-2xl font-bold mx-auto mb-3 shadow-lg">
                {applyModal.title.charAt(0)}
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-1">{applyModal.title}</h3>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                {applyModal.region || getRegionByLocation(applyModal.location)} · {applyModal.location} · {applyModal.employmentType}
              </p>
            </div>

            {!user ? (
              <div className="py-2 text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center text-3xl mx-auto shadow-inner ring-8 ring-amber-50 dark:ring-amber-900/20">
                  🔒
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-base font-extrabold text-gray-900 dark:text-white">
                    Vui lòng đăng nhập để ứng tuyển
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
                    Để nộp hồ sơ CV vào vị trí này, bạn cần đăng nhập tài khoản Ứng viên để theo dõi tiến độ và nhận phản hồi trực tiếp từ nhà tuyển dụng.
                  </p>
                </div>

                <div className="pt-2 flex flex-col gap-2.5">
                  <Link
                    href={`/login?from=${encodeURIComponent(`/tim-viec?apply=${applyModal.id}`)}&notice=apply_required`}
                    className="w-full py-3 bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <span>🔑</span>
                    <span>Đăng nhập ngay để nộp hồ sơ</span>
                  </Link>
                  <Link
                    href={`/login?tab=register&from=${encodeURIComponent(`/tim-viec?apply=${applyModal.id}`)}&notice=apply_required`}
                    className="w-full py-2.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
                  >
                    <span>📝</span>
                    <span>Chưa có tài khoản? Đăng ký mới</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setApplyModal(null)}
                    className="w-full py-2 text-gray-400 hover:text-gray-600 text-xs font-medium transition-colors dark:text-slate-300"
                  >
                    Hủy bỏ
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Thông tin Ứng viên đang nộp */}
                <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-rose-600/50 rounded-xl text-xs text-rose-700 dark:text-blue-300 flex items-center gap-2">
                  <span className="text-base">👤</span>
                  <div className="min-w-0">
                    <p className="font-bold truncate">{user?.name || (user?.email ? user.email.split('@')[0] : 'Ứng viên')}</p>
                    <p className="text-[11px] text-pink-600 dark:text-pink-400 truncate">{user?.email}</p>
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/60 rounded-xl p-3 text-xs text-gray-600 dark:text-slate-300">
                  <p className="font-bold text-gray-800 dark:text-slate-200 mb-1">📋 Yêu cầu ứng tuyển:</p>
                  <p className="line-clamp-3">{applyModal.requirements}</p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setApplyModal(null)}
                    className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-semibold text-xs rounded-xl transition-colors"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    onClick={confirmApply}
                    className="flex-1 px-4 py-2.5 bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs rounded-xl transition-colors shadow-md shadow-blue-200 dark:shadow-none"
                  >
                    Xác nhận nộp đơn ✓
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {/* ── MODAL THÔNG BÁO NỘP HOÀN TẤT & 2 LỰA CHỌN ── */}
      {applySuccessJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-gray-100 dark:border-slate-800 text-center relative animate-scale-up">
            <button
              onClick={() => setApplySuccessJob(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 dark:text-slate-500 transition-colors"
            >
              ✕
            </button>

            <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-3xl mx-auto mb-4 shadow-inner ring-8 ring-emerald-50 dark:ring-emerald-900/20">
              ✓
            </div>

            <span className="inline-block px-3 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs rounded-full mb-2 border border-emerald-200 dark:border-emerald-800">
              Nộp Đơn Thành Công
            </span>

            <h3 className="text-xl font-black text-gray-900 dark:text-white mb-2">
              Hồ sơ đã được gửi đi!
            </h3>

            <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed mb-6">
              Bạn đã nộp đơn ứng tuyển vị trí <strong className="text-gray-800 dark:text-slate-200">{applySuccessJob.title}</strong> thành công. Nhà tuyển dụng sẽ xem xét hồ sơ và liên hệ sớm nhất.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setApplySuccessJob(null)}
                className="w-full py-3 px-4 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 border border-gray-200/80 dark:border-slate-700"
              >
                <span>🔍</span>
                <span>Tiếp tục xem việc</span>
              </button>

              <Link
                href="/profile?tab=applied"
                className="w-full py-3 px-4 bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-200 dark:shadow-none transition-all flex items-center justify-center gap-2"
              >
                <span>📄</span>
                <span>Xem thông tin đơn nộp</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
