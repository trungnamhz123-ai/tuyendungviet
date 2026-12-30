'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { JobItem, mockJobs, getRegionByLocation } from '@/features/jobs/data/mockJobs';
import { ThemeToggle, BrandLogo, NotificationBell } from '@/components/common';
import { PublicNavLinks } from '@/components/layout/PublicNavLinks';
import { UserAccountMenu } from '@/components/layout/UserAccountMenu';
import { FooterLinksSection } from '@/features/jobs/components/FooterLinksSection';
import { authStorage } from '@/core/storage/auth.storage';
import { jobStorage } from '@/features/jobs/utils/jobStorage';
import { cvStorage, readCvFile, StoredCvData } from '@/lib/ai/cvStorage';
import { MockInterviewModal } from '@/components/ai/MockInterviewModal';
import { User } from '@/types/common';

const KNOWN_SKILLS = [
  'Python',
  'TypeScript',
  'JavaScript',
  'React',
  'Next.js',
  'Node.js',
  'Java',
  'Go',
  'Docker',
  'Kubernetes',
  'AWS',
  'LLM',
  'RAG',
  'LangChain',
  'PyTorch',
  'SQL',
  'MongoDB',
  'PostgreSQL',
  'Redis',
  'Figma',
  'UI/UX',
  'AI',
  'Machine Learning',
  'DevOps',
  'CI/CD',
];

function extractSkillTags(job: JobItem): string[] {
  const haystack = `${job.title} ${job.requirements} ${job.description}`.toLowerCase();
  const matched = KNOWN_SKILLS.filter((skill) => haystack.includes(skill.toLowerCase()));
  if (matched.length >= 3) return matched.slice(0, 6);
  return [...new Set([...matched, 'Kỹ năng chuyên môn', 'Làm việc nhóm', 'Giải quyết vấn đề'])].slice(0, 6);
}

function splitBullets(text: string): string[] {
  if (!text) return [];
  const lines = text
    .split(/\r?\n|•|(?<=[.!?])\s+(?=[A-ZÀ-Ỹ0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 4);
  return lines.length > 0 ? lines : [text];
}

export default function JobDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [job, setJob] = useState<JobItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [applied, setApplied] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applySuccessModalOpen, setApplySuccessModalOpen] = useState(false);
  const [mockInterviewOpen, setMockInterviewOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userCv, setUserCv] = useState<StoredCvData | null>(null);
  const [attachedCv, setAttachedCv] = useState<{ name: string; size: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMatchResult, setAiMatchResult] = useState<{ score: number; reason: string } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  useEffect(() => {
    const currentUser = authStorage.getUser();
    setUser(currentUser);
    setIsFavorite(jobStorage.isFavorite(params.id, currentUser?.email));

    try {
      const email = currentUser?.email || 'default';
      const userAppliedRaw = localStorage.getItem(`applied_jobs_${email}`);
      const globalAppliedRaw = localStorage.getItem('applied_job_ids');
      const userList: string[] = userAppliedRaw ? JSON.parse(userAppliedRaw) : [];
      const globalList: string[] = globalAppliedRaw ? JSON.parse(globalAppliedRaw) : [];
      if (userList.includes(params.id) || globalList.includes(params.id)) {
        setApplied(true);
      }
    } catch {}

    if (currentUser?.email) {
      const existingCv = cvStorage.getCv(currentUser.email);
      if (existingCv && (existingCv.isUploaded || existingCv.extractedText || existingCv.base64)) {
        setUserCv(existingCv);
        setAttachedCv({ name: existingCv.name, size: existingCv.size });
      } else {
        setUserCv(null);
      }

      cvStorage.syncFromDb(currentUser.email).then((synced) => {
        if (synced?.cv && (synced.cv.isUploaded || synced.cv.extractedText || synced.cv.base64)) {
          setUserCv(synced.cv);
          setAttachedCv({ name: synced.cv.name, size: synced.cv.size });
        }
        const savedRec = synced?.aiEvaluation?.recommendations?.find((r) => r.jobId === params.id);
        if (savedRec) {
          setAiMatchResult({ score: Number(savedRec.score) || 0, reason: savedRec.reason });
        }
      });
    } else {
      setUserCv(null);
      setAiMatchResult(null);
    }

    fetch(`/api/jobs/${params.id}`)
      .then((res) => res.json())
      .then((res) => {
        if (res.success && res.data) {
          setJob(res.data);
        } else {
          const found = mockJobs.find((j) => j.id === params.id) || mockJobs[0];
          setJob(found);
        }
      })
      .catch(() => {
        const found = mockJobs.find((j) => j.id === params.id) || mockJobs[0];
        setJob(found);
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  useEffect(() => {
    if (typeof window === 'undefined' || !job) return;
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('apply') === 'true') {
      const currentUser = user || authStorage.getUser();
      if (currentUser) {
        setApplyModalOpen(true);
      }
    }
  }, [job, user]);

  const handleOpenApplyModal = () => {
    const currentUser = user || authStorage.getUser();
    if (!currentUser) {
      router.push(`/login?from=${encodeURIComponent(`/tim-viec/${params.id}?apply=true`)}&notice=apply_required`);
      return;
    }
    setApplyModalOpen(true);
  };

  const handleToggleFavorite = () => {
    const currentUser = user || authStorage.getUser();
    if (!currentUser) {
      router.push(`/login?from=${encodeURIComponent(`/tim-viec/${params.id}`)}&notice=apply_required`);
      return;
    }
    const nextFav = jobStorage.toggleFavorite(params.id, currentUser.email);
    setIsFavorite(nextFav);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('storage'));
    }
    showToast(nextFav ? 'Đã thêm việc làm vào mục yêu thích.' : 'Đã bỏ việc làm khỏi mục yêu thích.');
  };

  const handleShare = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    showToast('Đã sao chép liên kết việc làm.');
  };

  const handleModalCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const parsedCv = await readCvFile(file);
      const currentUser = user || authStorage.getUser();
      cvStorage.saveCv(parsedCv, currentUser?.email);
      setUserCv(parsedCv);
      setAttachedCv({ name: parsedCv.name, size: parsedCv.size });
      showToast(`Đã tải lên CV "${parsedCv.name}" thành công.`);
      return parsedCv;
    }
    return null;
  };

  const handleRunAiEvaluation = async (cvOverride?: StoredCvData | null) => {
    const currentUser = user || authStorage.getUser();
    const targetCv = cvOverride !== undefined ? cvOverride : userCv;

    if (!currentUser) {
      setAiError('Vui lòng đăng nhập tài khoản Ứng viên trước khi sử dụng đánh giá bằng AI.');
      showToast('Vui lòng đăng nhập để sử dụng đánh giá bằng AI.');
      return;
    }
    if (!targetCv) {
      setAiError('Vui lòng tải lên CV của bạn trước khi thực hiện đánh giá bằng AI.');
      showToast('Vui lòng tải lên CV để AI đánh giá.');
      return;
    }
    if (!job) return;

    setAiLoading(true);
    setAiError(null);
    try {
      const profile = cvStorage.getProfile(currentUser.email) || {};
      const res = await fetch('/api/ai/recommend-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'auto',
          email: currentUser.email,
          cvFileName: targetCv.name,
          cvText: targetCv.extractedText || '',
          cvBase64: targetCv.base64,
          cvMimeType: targetCv.mimeType,
          profile,
          jobs: [
            {
              id: job.id,
              title: job.title,
              companyName: job.companyName,
              location: job.location,
              salary: job.salary,
              employmentType: job.employmentType,
              requirements: job.requirements,
              description: job.description,
            },
          ],
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Không thể đánh giá CV bằng AI lúc này.');
      }

      const rec = Array.isArray(json.data?.recommendations)
        ? json.data.recommendations.find((r: { jobId?: string }) => String(r?.jobId) === job.id) ||
          json.data.recommendations[0]
        : null;

      const score = Number(rec?.score ?? json.data?.cvScore ?? 0);
      const reason = String(
        rec?.reason || json.data?.cvSummary || 'Đã hoàn tất phân tích mức độ phù hợp giữa CV của bạn và công việc.'
      );
      setAiMatchResult({ score, reason });
      showToast(`AI đã đánh giá độ phù hợp: ${score}%`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Có lỗi xảy ra khi đánh giá bằng AI.';
      setAiError(msg);
      showToast(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAiBannerCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploaded = await handleModalCvUpload(e);
    if (uploaded) {
      await handleRunAiEvaluation(uploaded);
    }
  };

  const formatSalary = (salary: number) => {
    const m = salary / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)} triệu`;
  };

  const handleConfirmApply = async () => {
    const currentUser = user || authStorage.getUser();
    if (!currentUser) {
      router.push(`/login?from=${encodeURIComponent(`/tim-viec/${params.id}?apply=true`)}&notice=apply_required`);
      return;
    }

    setApplied(true);
    setApplyModalOpen(false);
    setApplySuccessModalOpen(true);
    showToast('Hồ sơ của bạn đã được gửi đến nhà tuyển dụng!');

    try {
      const email = currentUser.email || 'default';
      const userKey = `applied_jobs_${email}`;
      const existingUser = localStorage.getItem(userKey);
      const userList: string[] = existingUser ? JSON.parse(existingUser) : [];
      if (!userList.includes(job?.id || params.id)) {
        userList.push(job?.id || params.id);
        localStorage.setItem(userKey, JSON.stringify(userList));
      }

      const globalKey = 'applied_job_ids';
      const existingGlobal = localStorage.getItem(globalKey);
      const globalList: string[] = existingGlobal ? JSON.parse(existingGlobal) : [];
      if (!globalList.includes(job?.id || params.id)) {
        globalList.push(job?.id || params.id);
        localStorage.setItem(globalKey, JSON.stringify(globalList));
      }
    } catch {}

    try {
      await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: job?.id || params.id,
          jobTitle: job?.title || 'Vị trí tuyển dụng',
          candidateName: currentUser.name || (currentUser.email ? currentUser.email.split('@')[0] : 'Ứng viên'),
          candidateEmail: currentUser.email || 'candidate@gmail.com',
          cvUrl: attachedCv?.name || 'CV_NguyenVanAnh_Frontend_2026.pdf',
        }),
      });
    } catch (err) {
      console.error('Failed to submit application to API:', err);
    }
  };

  const skillTags = useMemo(() => (job ? extractSkillTags(job) : []), [job]);
  const descriptionLines = useMemo(() => (job ? splitBullets(job.description) : []), [job]);
  const requirementLines = useMemo(() => (job ? splitBullets(job.requirements) : []), [job]);
  const similarJobs = useMemo(() => {
    if (!job) return [];
    const currentRegion = job.region || getRegionByLocation(job.location);
    return mockJobs
      .filter((item) => item.id !== job.id)
      .sort((a, b) => {
        const aMatch = (a.region || getRegionByLocation(a.location)) === currentRegion ? 1 : 0;
        const bMatch = (b.region || getRegionByLocation(b.location)) === currentRegion ? 1 : 0;
        return bMatch - aMatch;
      })
      .slice(0, 3);
  }, [job]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fdf7fb] dark:bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-gray-600 dark:text-slate-400">Đang tải chi tiết công việc...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-[#fdf7fb] dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="text-center bg-white dark:bg-slate-900 p-8 rounded-3xl border border-pink-100 dark:border-slate-800 shadow-sm max-w-md">
          <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">Không tìm thấy việc làm</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">
            Công việc này có thể đã hết hạn hoặc bị gỡ bỏ.
          </p>
          <Link
            href="/tim-viec"
            className="px-5 py-2.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-semibold text-sm rounded-xl transition-all inline-block"
          >
            ← Quay lại trang tìm việc
          </Link>
        </div>
      </div>
    );
  }

  const regionName = job.region || getRegionByLocation(job.location);
  const companyName = job.companyName || 'Công ty Cổ phần Tuyển Dụng Việt Nam';
  const canEvaluateAi = Boolean(user && userCv);
  const matchPercent = canEvaluateAi && aiMatchResult ? aiMatchResult.score : 0;
  const circumference = 163.36;
  const dashOffset = circumference * (1 - matchPercent / 100);

  return (
    <div className="min-h-screen bg-[#fdf7fb] dark:bg-slate-950 text-gray-900 dark:text-slate-100 font-sans antialiased flex flex-col selection:bg-pink-500 selection:text-white transition-colors">
      {/* TopNavBar */}
      <header className="sticky top-0 z-50 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md shadow-xs border-b border-pink-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex items-center justify-between h-16 w-full gap-4">
          <div className="flex items-center gap-4 lg:gap-8 min-w-0">
            <BrandLogo variant="candidate" subtitle="Cổng Ứng Viên" />
            <PublicNavLinks />
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/tuyen-dung"
              className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-full bg-pink-50 dark:bg-slate-800 border border-pink-200 dark:border-slate-700 text-pink-600 dark:text-pink-400 text-xs font-bold hover:bg-pink-100 dark:hover:bg-slate-700 transition-all"
            >
              Chuyển sang Nhà Tuyển Dụng
            </Link>
            <ThemeToggle showLabel={false} />
            <NotificationBell email={user?.email ?? null} />
            <UserAccountMenu
              loginRedirectPath={`/tim-viec/${params.id}`}
              userOverride={user}
              onLogoutComplete={() => {
                setUser(null);
                setUserCv(null);
                setAiMatchResult(null);
              }}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-8 py-6 md:py-10">
        {/* 1. Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-gray-500 dark:text-slate-400 text-xs mb-6 overflow-x-auto whitespace-nowrap"
        >
          <Link href="/" className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors">
            Trang chủ
          </Link>
          <span className="text-gray-400 dark:text-slate-600">›</span>
          <Link href="/tim-viec" className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors">
            Việc làm
          </Link>
          <span className="text-gray-400 dark:text-slate-600">›</span>
          <span className="text-gray-900 dark:text-slate-100 font-semibold truncate">{job.title}</span>
        </nav>

        {/* Applied Notification Banner */}
        {applied && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3 text-emerald-900 dark:text-emerald-100 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🎉</span>
              <div>
                <p className="font-extrabold text-xs sm:text-sm">Bạn đã ứng tuyển vị trí này thành công!</p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                  Hồ sơ và CV của bạn đã được chuyển đến nhà tuyển dụng. Bạn có thể theo dõi tiến độ xét duyệt bất cứ lúc nào.
                </p>
              </div>
            </div>
            <Link
              href="/profile?tab=applied"
              className="hidden sm:inline-flex px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shrink-0"
            >
              ✓ Xem đơn đã nộp
            </Link>
          </div>
        )}

        {/* 2. Job Hero Card */}
        <section className="backdrop-blur-xl bg-white/95 dark:bg-slate-900/90 border border-pink-100 dark:border-slate-800 rounded-2xl p-6 md:p-8 mb-8 relative overflow-hidden shadow-xs hover:shadow-lg hover:shadow-pink-500/5 transition-all duration-300">
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 relative z-10">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 border border-pink-200 dark:border-rose-800 flex items-center justify-center text-white font-black text-2xl md:text-3xl shrink-0 shadow-md">
                {companyName.charAt(0).toUpperCase()}
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(job.isUrgent || job.isImmediate) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pink-600 text-white text-[10px] font-extrabold tracking-wider">
                      🔥 HOT
                    </span>
                  )}
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-pink-50 dark:bg-rose-950/60 border border-pink-200 dark:border-rose-900/60 text-pink-600 dark:text-pink-400 text-[10px] font-bold">
                    {job.isImmediate ? 'Đi làm ngay' : 'Không cần CV'}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 text-[10px] font-bold">
                    {job.employmentType}
                  </span>
                </div>

                <h1 className="text-2xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight">
                  {job.title}
                </h1>

                <div className="flex items-center gap-2 text-gray-600 dark:text-slate-300 text-sm md:text-base font-semibold">
                  <span>{companyName}</span>
                  <span
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-pink-100 dark:bg-rose-950 text-pink-600 dark:text-pink-400 text-xs"
                    title="Đã xác thực"
                  >
                    ✓
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
              {applied ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm shadow-md cursor-default"
                >
                  ✓ Đã nộp hồ sơ
                </button>
              ) : (
                <button
                  id="header-apply-btn"
                  type="button"
                  onClick={handleOpenApplyModal}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-sm shadow-md shadow-pink-200 dark:shadow-none transition-all active:scale-95 cursor-pointer"
                >
                  <span>🚀</span>
                  <span>Ứng tuyển ngay</span>
                </button>
              )}

              <button
                id="header-mock-interview-btn"
                type="button"
                onClick={() => {
                  if (!user) {
                    showToast('Vui lòng đăng nhập để AI đọc CV của bạn và phỏng vấn thử.');
                    router.push(`/login?from=${encodeURIComponent(`/tim-viec/${params.id}`)}`);
                    return;
                  }
                  if (!userCv) {
                    showToast('Vui lòng tải CV lên (hoặc tạo CV) để AI phỏng vấn đúng theo CV của bạn.');
                    setApplyModalOpen(true);
                    return;
                  }
                  setMockInterviewOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-200 dark:shadow-none transition-all active:scale-95 cursor-pointer"
              >
                <span>🎙️</span>
                <span>Phỏng vấn thử AI</span>
              </button>

              <button
                id="saveBtn"
                type="button"
                onClick={handleToggleFavorite}
                className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border font-bold text-sm transition-all active:scale-95 cursor-pointer ${
                  isFavorite
                    ? 'bg-pink-50 dark:bg-rose-950/60 border-pink-400 dark:border-pink-700 text-pink-600 dark:text-pink-400'
                    : 'bg-white dark:bg-slate-800 border-pink-100 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-pink-300 hover:text-pink-600 dark:hover:text-pink-400'
                }`}
              >
                <svg
                  className={`w-4 h-4 ${isFavorite ? 'fill-pink-500 text-pink-500' : 'fill-none'}`}
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
                <span>{isFavorite ? 'Đã yêu thích' : 'Yêu thích'}</span>
              </button>

              <button
                id="shareBtn"
                type="button"
                aria-label="Chia sẻ"
                onClick={handleShare}
                className="inline-flex items-center justify-center p-3 rounded-xl bg-white dark:bg-slate-800 border border-pink-100 dark:border-slate-700 text-gray-500 dark:text-slate-300 hover:border-pink-300 hover:text-pink-600 dark:hover:text-pink-400 transition-all active:scale-95 cursor-pointer"
              >
                <span>🔗</span>
              </button>
            </div>
          </div>

          {/* Highlights Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-pink-100 dark:border-slate-800">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-pink-50/70 dark:bg-slate-800/80 border border-pink-100 dark:border-slate-700/70">
              <div className="w-10 h-10 rounded-lg bg-pink-100 dark:bg-rose-950/70 flex items-center justify-center text-lg shrink-0">
                💰
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Mức lương</p>
                <p className="text-sm font-extrabold text-pink-600 dark:text-pink-400">
                  {formatSalary(job.salary)}/tháng
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-pink-50/40 dark:bg-slate-800/80 border border-pink-100/80 dark:border-slate-700/70">
              <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center text-lg shrink-0">
                📍
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Địa điểm</p>
                <p className="text-sm font-bold text-gray-900 dark:text-slate-100">
                  {job.location} ({regionName})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-pink-50/40 dark:bg-slate-800/80 border border-pink-100/80 dark:border-slate-700/70">
              <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center text-lg shrink-0">
                💼
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Hình thức</p>
                <p className="text-sm font-bold text-gray-900 dark:text-slate-100">{job.employmentType}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-pink-50/40 dark:bg-slate-800/80 border border-pink-100/80 dark:border-slate-700/70">
              <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center text-lg shrink-0">
                ⏳
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Hạn nộp</p>
                <p className="text-sm font-bold text-gray-900 dark:text-slate-100">
                  {job.deadline || 'Còn 15 ngày'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Two-Column Layout (8 Left - 4 Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* AI Matching Banner */}
            <div className="backdrop-blur-xl bg-gradient-to-r from-pink-50 via-white to-rose-50 dark:from-slate-900 dark:to-slate-900/90 border border-pink-200 dark:border-pink-800/50 rounded-2xl p-5 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                    <circle
                      className="text-pink-100 dark:text-slate-800"
                      cx="32"
                      cy="32"
                      fill="none"
                      r="26"
                      stroke="currentColor"
                      strokeWidth="6"
                    />
                    <circle
                      className={canEvaluateAi && aiMatchResult ? 'text-pink-500 transition-all duration-500' : 'text-pink-200 dark:text-slate-700'}
                      cx="32"
                      cy="32"
                      fill="none"
                      r="26"
                      stroke="currentColor"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="round"
                      strokeWidth="6"
                    />
                  </svg>
                  <span className="absolute text-sm font-black text-gray-900 dark:text-slate-100">
                    {aiLoading ? '...' : canEvaluateAi && aiMatchResult ? `${matchPercent}%` : '?'}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base">✨</span>
                    <h2 className="text-base md:text-lg font-extrabold text-gray-900 dark:text-slate-100">
                      Đánh giá độ phù hợp AI Matching
                    </h2>
                  </div>

                  {!user ? (
                    <p className="text-xs sm:text-sm text-amber-700 dark:text-amber-300 font-medium">
                      🔒 Yêu cầu <strong>đăng nhập</strong> và <strong>tải CV lên</strong> để thực hiện đánh giá mức độ phù hợp bằng AI.
                    </p>
                  ) : !userCv ? (
                    <p className="text-xs sm:text-sm text-amber-700 dark:text-amber-300 font-medium">
                      📄 Tài khoản <strong>{user.email}</strong> chưa có CV. Vui lòng <strong>tải CV lên</strong> để AI đánh giá độ phù hợp.
                    </p>
                  ) : aiMatchResult ? (
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400">
                      CV <strong className="text-gray-900 dark:text-white">{userCv.name}</strong> phù hợp{' '}
                      <span className="text-pink-600 dark:text-pink-400 font-bold">{matchPercent}%</span>: {aiMatchResult.reason}
                    </p>
                  ) : (
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400">
                      Đã sẵn sàng CV <strong className="text-gray-900 dark:text-white">{userCv.name}</strong>. Bấm nút bên phải để AI chấm điểm độ phù hợp với vị trí này.
                    </p>
                  )}

                  {aiError && (
                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{aiError}</p>
                  )}
                </div>
              </div>

              <div className="w-full sm:w-auto shrink-0 flex flex-wrap sm:flex-nowrap items-center gap-2">
                {!user ? (
                  <Link
                    href={`/login?from=${encodeURIComponent(`/tim-viec/${params.id}`)}`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs sm:text-sm shadow-sm transition-all"
                  >
                    <span>🔑</span>
                    <span>Đăng nhập để đánh giá</span>
                  </Link>
                ) : !userCv ? (
                  <label className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs sm:text-sm shadow-sm cursor-pointer transition-all">
                    <span>📤</span>
                    <span>Tải CV lên ngay</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleAiBannerCvUpload}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={() => handleRunAiEvaluation()}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer disabled:opacity-60"
                    >
                      <span>✨</span>
                      <span>{aiLoading ? 'Đang phân tích...' : aiMatchResult ? 'Đánh giá lại' : 'Đánh giá bằng AI'}</span>
                    </button>
                    <Link
                      href="/tao-cv"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-pink-50 dark:bg-rose-950/60 border border-pink-200 dark:border-rose-800 text-pink-600 dark:text-pink-400 font-bold text-xs hover:bg-pink-500 hover:text-white transition-all"
                    >
                      <span>🪄</span>
                      <span>Tối ưu CV</span>
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Mô tả công việc */}
            <section className="backdrop-blur-xl bg-white/95 dark:bg-slate-900/90 border border-pink-100 dark:border-slate-800 rounded-2xl p-6 md:p-8 space-y-4 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="text-lg">📄</span>
                <h2 className="text-lg md:text-xl font-extrabold text-gray-900 dark:text-slate-100">
                  Mô tả công việc
                </h2>
              </div>
              <ul className="space-y-3 text-sm text-gray-700 dark:text-slate-300 list-none leading-relaxed">
                {descriptionLines.map((line, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-pink-500 mt-2 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Yêu cầu ứng viên */}
            <section className="backdrop-blur-xl bg-white/95 dark:bg-slate-900/90 border border-pink-100 dark:border-slate-800 rounded-2xl p-6 md:p-8 space-y-4 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="text-lg">✅</span>
                <h2 className="text-lg md:text-xl font-extrabold text-gray-900 dark:text-slate-100">
                  Yêu cầu ứng viên
                </h2>
              </div>
              <ul className="space-y-3 text-sm text-gray-700 dark:text-slate-300 list-none leading-relaxed">
                {requirementLines.map((line, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-pink-500 mt-2 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
                <li className="flex items-start gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500 mt-2 shrink-0" />
                  <span>Có tư duy hệ thống, chủ động giải quyết vấn đề và phối hợp tốt trong nhóm.</span>
                </li>
              </ul>
            </section>

            {/* Quyền lợi & Phúc lợi */}
            <section className="backdrop-blur-xl bg-white/95 dark:bg-slate-900/90 border border-pink-100 dark:border-slate-800 rounded-2xl p-6 md:p-8 space-y-4 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="text-lg">🎁</span>
                <h2 className="text-lg md:text-xl font-extrabold text-gray-900 dark:text-slate-100">
                  Quyền lợi &amp; Phúc lợi
                </h2>
              </div>
              {job.benefits && (
                <p className="text-sm text-gray-600 dark:text-slate-400 leading-relaxed">{job.benefits}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-pink-50/40 dark:bg-slate-800/80 border border-pink-100/80 dark:border-slate-700/60 flex items-start gap-3">
                  <span className="text-xl shrink-0">💰</span>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-1">
                      Lương tháng 13 &amp; Thưởng
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Thu nhập {formatSalary(job.salary)}/tháng, thưởng hiệu suất theo quý và thưởng dự án.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-pink-50/40 dark:bg-slate-800/80 border border-pink-100/80 dark:border-slate-700/60 flex items-start gap-3">
                  <span className="text-xl shrink-0">🏥</span>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-1">Bảo hiểm cao cấp</h3>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Đóng full BHXH, BHYT và gói chăm sóc sức khỏe toàn diện cho nhân viên.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-pink-50/40 dark:bg-slate-800/80 border border-pink-100/80 dark:border-slate-700/60 flex items-start gap-3">
                  <span className="text-xl shrink-0">💻</span>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-1">Thiết bị hiện đại</h3>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Trang bị MacBook / Laptop cấu hình cao cùng màn hình rời phục vụ công việc.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-pink-50/40 dark:bg-slate-800/80 border border-pink-100/80 dark:border-slate-700/60 flex items-start gap-3">
                  <span className="text-xl shrink-0">🚀</span>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-1">
                      Môi trường linh hoạt
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Hỗ trợ làm việc Hybrid, lộ trình thăng tiến rõ ràng và ngân sách đào tạo.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column (Sidebar) */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Thông tin chung */}
            <section className="backdrop-blur-xl bg-white/95 dark:bg-slate-900/90 border border-pink-100 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="text-base font-extrabold text-gray-900 dark:text-slate-100">Thông tin chung</h2>
              <div className="space-y-3 text-xs sm:text-sm">
                <div className="flex items-center justify-between py-2 border-b border-pink-100/70 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-slate-400">Khu vực</span>
                  <span className="font-bold text-gray-900 dark:text-slate-100">{regionName}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-pink-100/70 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-slate-400">Hình thức</span>
                  <span className="font-bold text-gray-900 dark:text-slate-100">{job.employmentType}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-pink-100/70 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-slate-400">Đã ứng tuyển</span>
                  <span className="font-bold text-gray-900 dark:text-slate-100">
                    {job.applicationsCount} hồ sơ
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-gray-500 dark:text-slate-400">Mức lương</span>
                  <span className="font-extrabold text-pink-600 dark:text-pink-400">
                    {formatSalary(job.salary)}/tháng
                  </span>
                </div>
              </div>

              <div className="pt-1 space-y-2.5">
                {applied ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-sm cursor-default"
                  >
                    ✓ Bạn đã nộp hồ sơ
                  </button>
                ) : (
                  <button
                    id="sidebar-apply-btn"
                    type="button"
                    onClick={handleOpenApplyModal}
                    className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs rounded-xl shadow-md shadow-pink-200 dark:shadow-none transition-all cursor-pointer"
                  >
                    Ứng tuyển vị trí này
                  </button>
                )}
              </div>
            </section>

            {/* Kỹ năng chuyên môn */}
            <section className="backdrop-blur-xl bg-white/95 dark:bg-slate-900/90 border border-pink-100 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="text-base font-extrabold text-gray-900 dark:text-slate-100">Kỹ năng chuyên môn</h2>
              <div className="flex flex-wrap gap-2">
                {skillTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1.5 rounded-lg bg-pink-50/70 dark:bg-slate-800 border border-pink-100 dark:border-slate-700 text-gray-800 dark:text-slate-200 text-xs font-semibold hover:border-pink-300 hover:text-pink-600 dark:hover:text-pink-400 transition-colors cursor-default"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </section>

            {/* Thông tin công ty */}
            <section className="backdrop-blur-xl bg-white/95 dark:bg-slate-900/90 border border-pink-100 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="text-base font-extrabold text-gray-900 dark:text-slate-100">Thông tin công ty</h2>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 text-white font-black text-lg flex items-center justify-center shrink-0">
                  {companyName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100">{companyName}</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Công nghệ &amp; Nền tảng AI</p>
                </div>
              </div>
              <div className="space-y-2 pt-1 text-xs sm:text-sm text-gray-600 dark:text-slate-400">
                <div className="flex items-center gap-2.5">
                  <span>👥</span>
                  <span>Quy mô: 100–499 nhân viên</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span>🏢</span>
                  <span>Địa điểm: {job.location}</span>
                </div>
              </div>
              <Link
                href="/tim-viec"
                className="inline-flex items-center gap-1.5 text-pink-600 dark:text-pink-400 text-xs font-bold hover:underline pt-1"
              >
                <span>Xem thêm việc làm khác</span>
                <span>→</span>
              </Link>
            </section>

            {/* Việc làm tương tự */}
            <section className="backdrop-blur-xl bg-white/95 dark:bg-slate-900/90 border border-pink-100 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="text-base font-extrabold text-gray-900 dark:text-slate-100">Việc làm tương tự</h2>
              <div className="space-y-3">
                {similarJobs.map((item) => (
                  <Link
                    key={item.id}
                    href={`/tim-viec/${item.id}`}
                    className="block p-4 rounded-xl bg-pink-50/40 dark:bg-slate-800/80 border border-pink-100/80 dark:border-slate-700 hover:border-pink-300 dark:hover:border-pink-700 transition-all group"
                  >
                    <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                      {item.companyName || 'Doanh nghiệp đối tác'}
                    </p>
                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-pink-100/70 dark:border-slate-700">
                      <span className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
                        {formatSalary(item.salary)}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-slate-400">{item.location}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </main>

      <FooterLinksSection />

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-900 border border-pink-500/50 text-white shadow-2xl text-xs font-bold">
          <span>✅</span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* APPLY MODAL */}
      {applyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setApplyModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5">
            <button
              type="button"
              onClick={() => setApplyModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 transition-colors cursor-pointer"
            >
              ✕
            </button>

            <div>
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-white mb-1">Nộp hồ sơ ứng tuyển</h3>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Bạn đang ứng tuyển vị trí{' '}
                <strong className="text-gray-800 dark:text-white">{job.title}</strong> tại khu vực {regionName}.
              </p>
            </div>

            {!user ? (
              <div className="py-2 text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-pink-50 dark:bg-slate-800 text-pink-600 dark:text-pink-400 flex items-center justify-center text-3xl mx-auto">
                  🔒
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-base font-extrabold text-gray-900 dark:text-white">
                    Vui lòng đăng nhập để ứng tuyển
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
                    Để nộp hồ sơ CV vào vị trí này, bạn cần đăng nhập tài khoản Ứng viên để theo dõi tiến độ.
                  </p>
                </div>

                <div className="pt-2 flex flex-col gap-2.5">
                  <Link
                    href={`/login?from=${encodeURIComponent(`/tim-viec/${params.id}?apply=true`)}&notice=apply_required`}
                    className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2"
                  >
                    <span>🔑</span>
                    <span>Đăng nhập ngay để nộp hồ sơ</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setApplyModalOpen(false)}
                    className="w-full py-2 text-gray-400 hover:text-gray-600 text-xs font-medium"
                  >
                    Hủy bỏ
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="p-3 bg-pink-50/70 dark:bg-slate-800 border border-pink-200 dark:border-slate-700 rounded-xl text-xs flex items-center gap-2.5">
                  <span className="text-base">👤</span>
                  <div className="min-w-0">
                    <p className="font-bold truncate text-gray-900 dark:text-white">
                      {user?.name || (user?.email ? user.email.split('@')[0] : 'Ứng viên')}
                    </p>
                    <p className="text-[11px] text-pink-600 dark:text-pink-400 truncate">{user?.email}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                      File CV đính kèm:
                    </label>
                    <div className="p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-800 dark:text-white truncate max-w-[200px]">
                        {attachedCv?.name || 'Chưa tải lên CV'}
                      </span>
                      <span className="text-gray-400">{attachedCv?.size}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                      Thay đổi CV khác (nếu có):
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleModalCvUpload}
                      className="block w-full text-xs text-gray-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-pink-50 dark:file:bg-slate-800 file:text-pink-600 dark:file:text-pink-400 hover:file:bg-pink-100"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setApplyModalOpen(false)}
                    className="flex-1 py-2.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmApply}
                    className="flex-1 py-2.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
                  >
                    Xác nhận nộp đơn ✓
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* APPLY SUCCESS MODAL */}
      {applySuccessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-pink-100 dark:border-slate-800 text-center relative">
            <button
              type="button"
              onClick={() => setApplySuccessModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 cursor-pointer"
            >
              ✕
            </button>

            <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-3xl mx-auto mb-4">
              ✓
            </div>

            <span className="inline-block px-3 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs rounded-full mb-2 border border-emerald-200 dark:border-emerald-800">
              Nộp Đơn Thành Công
            </span>

            <h3 className="text-xl font-black text-gray-900 dark:text-white mb-2">Hồ sơ đã được gửi đi!</h3>

            <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed mb-6">
              Bạn đã nộp đơn ứng tuyển vị trí{' '}
              <strong className="text-gray-800 dark:text-white">{job.title}</strong> thành công. Nhà tuyển dụng
              sẽ xem xét CV và liên hệ phản hồi sớm nhất.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setApplySuccessModalOpen(false)}
                className="w-full py-3 px-4 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>🔍</span>
                <span>Tiếp tục xem việc</span>
              </button>

              <Link
                href="/profile?tab=applied"
                className="w-full py-3 px-4 bg-gradient-to-r from-pink-500 to-rose-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2"
              >
                <span>📄</span>
                <span>Xem thông tin đơn nộp</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* AI MOCK INTERVIEW MODAL (Theo đúng CV thật & JD vị trí này + Giọng nói Web Speech API) */}
      <MockInterviewModal
        isOpen={mockInterviewOpen}
        onClose={() => setMockInterviewOpen(false)}
        candidateName={user?.name || user?.email?.split('@')[0]}
        cvName={userCv?.name}
        cvText={userCv?.extractedText || ''}
        jobTitle={job.title}
        jobRequirements={`${job.requirements || ''}\n${job.description || ''}`.trim()}
        detectedSkills={extractSkillTags(job)}
      />
    </div>
  );
}
