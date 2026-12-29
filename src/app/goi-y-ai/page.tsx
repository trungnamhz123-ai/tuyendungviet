'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { JobItem, mockJobs, REGIONS, RegionType, getRegionByLocation } from '@/features/jobs/data/mockJobs';
import { FooterLinksSection } from '@/features/jobs/components/FooterLinksSection';
import { ThemeToggle, BrandLogo, NotificationBell } from '@/components/common';
import { PublicNavLinks } from '@/components/layout/PublicNavLinks';
import { authStorage } from '@/core/storage/auth.storage';
import { jobStorage } from '@/features/jobs/utils/jobStorage';
import { cvStorage, readCvFile, StoredCvData } from '@/lib/ai/cvStorage';
import { User } from '@/types/common';

const JOBS_PER_PAGE = 6;

const ROLE_OPTIONS = [
  { value: 'all', label: 'Tất cả vị trí theo CV' },
  { value: 'frontend', label: 'Frontend / Next.js / UI' },
  { value: 'fullstack', label: 'Fullstack / Backend Engineer' },
  { value: 'ai', label: 'AI / Machine Learning / Data' },
  { value: 'mobile', label: 'Mobile / DevOps / Cloud' },
];

const SALARY_OPTIONS = [
  { value: 'all', label: 'Tất cả mức lương' },
  { value: '20+', label: 'Từ 20 triệu trở lên' },
  { value: '30+', label: 'Từ 30 triệu trở lên' },
  { value: '45+', label: 'Từ 45 triệu trở lên' },
];

export default function GoiYAiPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);

  // Auth & CV state
  const [user, setUser] = useState<User | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [userCv, setUserCv] = useState<StoredCvData | null>(null);

  // AI consent & recommendation state
  const [aiConsentAccepted, setAiConsentAccepted] = useState(false);
  const [aiConsentAt, setAiConsentAt] = useState<string | null>(null);
  const [aiConsentLoading, setAiConsentLoading] = useState(false);
  const [aiConsentChecked, setAiConsentChecked] = useState(false);
  const [showFullTermsModal, setShowFullTermsModal] = useState(false);
  const [aiTermsConfig, setAiTermsConfig] = useState<{
    requireAiConsent: boolean;
    policyVersion: string;
    title: string;
    contentText: string;
    checkboxLabel: string;
    documentName?: string;
    documentUrl?: string;
    fullDocumentText?: string;
  }>({
    requireAiConsent: true,
    policyVersion: 'v3.4',
    title: 'Điều khoản Sử dụng AI & Bảo vệ Dữ liệu Cá nhân (v3.4)',
    contentText:
      '• Mục đích xử lý: Đọc nội dung CV, bóc tách kỹ năng/kinh nghiệm và chấm điểm gợi ý việc làm phù hợp.\n' +
      '• Phạm vi dữ liệu & Đối tác AI: Chỉ gửi nội dung chuyên môn tới đối tác AI (Google Gemini / OpenAI); hệ thống lọc ẩn thông tin định danh nhạy cảm (SĐT, số CCCD, địa chỉ nhà riêng) trong phạm vi kỹ thuật phù hợp.\n' +
      '• Cam kết bảo mật: Không sử dụng dữ liệu CV của bạn để quảng cáo hay huấn luyện mô hình AI.\n' +
      '• Giá trị tham khảo & Quyền rút lại: Kết quả AI chỉ mang tính tham khảo; bạn có thể rút lại sự đồng ý bất kỳ lúc nào mà vẫn dùng được đầy đủ tính năng tìm việc thường.',
    checkboxLabel:
      'Tôi đã đọc, hiểu và đồng ý cho phép Tuyển Dụng Việt sử dụng Trí tuệ nhân tạo (AI) để quét CV và gợi ý việc làm theo Điều khoản v3.4.',
  });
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

  // Criteria & Filter state
  const [search, setSearch] = useState('');
  const [criteriaRole, setCriteriaRole] = useState('all');
  const [criteriaSalary, setCriteriaSalary] = useState('all');
  const [region, setRegion] = useState<RegionType>('Tất cả');
  const [filterTab, setFilterTab] = useState<'all' | 'high' | 'salary' | 'new'>('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Apply, Favorites & Modals state
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [applyModal, setApplyModal] = useState<JobItem | null>(null);
  const [detailModalJob, setDetailModalJob] = useState<JobItem | null>(null);
  const [interviewModalOpen, setInterviewModalOpen] = useState(false);
  const [mockQuestions, setMockQuestions] = useState<string[]>([]);
  const [mockAnswers, setMockAnswers] = useState<Record<number, string>>({});
  const [mockLoading, setMockLoading] = useState(false);
  const [mockEvaluating, setMockEvaluating] = useState(false);
  const [mockEvaluation, setMockEvaluation] = useState<{
    overallScore: number;
    answeredCount?: number;
    totalQuestions?: number;
    summary: string;
    items: {
      question: string;
      score: number | null;
      status?: 'answered' | 'unanswered';
      strength: string;
      suggestion: string;
    }[];
    source: 'gemini' | 'fallback';
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3200);
  }, []);

  const openMockInterview = async () => {
    setInterviewModalOpen(true);
    if (mockQuestions.length > 0) return;

    setMockLoading(true);
    setMockEvaluation(null);
    try {
      const topJob = jobs[0];
      const res = await fetch('/api/ai/mock-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          candidateName: user?.name || userCv?.name,
          jobTitle: topJob?.title || 'Vị trí IT phù hợp',
          jobRequirements: topJob?.requirements || topJob?.description || '',
          detectedSkills: aiResult?.detectedSkills || [],
          cvText: userCv?.extractedText || '',
        }),
      });
      const json = await res.json();
      if (Array.isArray(json?.questions) && json.questions.length > 0) {
        setMockQuestions(json.questions);
      } else {
        throw new Error('Empty questions');
      }
    } catch {
      setMockQuestions([
        'Hãy trình bày một dự án thực tế nổi bật nhất trong CV của bạn và vai trò kỹ thuật bạn đảm nhiệm?',
        `Với kỹ năng ${aiResult?.detectedSkills?.[0] || 'chuyên môn chính'}, bạn đã xử lý bài toán hiệu năng hoặc lỗi phức tạp nào?`,
        'Khi yêu cầu sản phẩm thay đổi gấp trước deadline, bạn phối hợp với team như thế nào để đảm bảo chất lượng?',
        'Điểm nào trong phần góp ý nâng cấp CV bạn dự định cải thiện trong 2 tuần tới?',
        'Mục tiêu phát triển nghề nghiệp 1-2 năm tới của bạn là gì?',
      ]);
    } finally {
      setMockLoading(false);
    }
  };

  const regenerateMockQuestions = async () => {
    setMockQuestions([]);
    setMockAnswers({});
    setMockEvaluation(null);
    setMockLoading(true);
    try {
      const topJob = jobs[0];
      const res = await fetch('/api/ai/mock-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          candidateName: user?.name || userCv?.name,
          jobTitle: topJob?.title || 'Vị trí IT phù hợp',
          jobRequirements: topJob?.requirements || topJob?.description || '',
          detectedSkills: aiResult?.detectedSkills || [],
          cvText: userCv?.extractedText || '',
        }),
      });
      const json = await res.json();
      if (Array.isArray(json?.questions) && json.questions.length > 0) {
        setMockQuestions(json.questions);
      }
    } catch {
      showToast('Không thể tạo bộ câu hỏi mới lúc này.');
    } finally {
      setMockLoading(false);
    }
  };

  const handleEvaluateMockInterview = async () => {
    const answers = mockQuestions.map((question, idx) => ({
      question,
      answer: mockAnswers[idx] || '',
    }));

    if (answers.every((item) => !item.answer.trim())) {
      showToast('Vui lòng nhập ít nhất 1 câu trả lời trước khi chấm điểm.');
      return;
    }

    setMockEvaluating(true);
    try {
      const topJob = jobs[0];
      const res = await fetch('/api/ai/mock-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate',
          jobTitle: topJob?.title || 'Vị trí IT phù hợp',
          detectedSkills: aiResult?.detectedSkills || [],
          answers,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json?.error || 'Không thể chấm điểm câu trả lời.');
        return;
      }
      setMockEvaluation(json);
    } catch {
      showToast('Lỗi kết nối khi chấm điểm phỏng vấn AI.');
    } finally {
      setMockEvaluating(false);
    }
  };

  // Fetch open jobs
  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingJobs(true);
      try {
        const res = await fetch('/api/jobs?limit=60');
        const json = await res.json();
        if (active && json?.success && Array.isArray(json.data)) {
          setJobs(json.data.filter((j: JobItem) => j.status === 'Open'));
        } else if (active) {
          setJobs(mockJobs.filter((j) => j.status === 'Open'));
        }
      } catch {
        if (active) {
          setJobs(mockJobs.filter((j) => j.status === 'Open'));
        }
      } finally {
        if (active) setLoadingJobs(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Load user & favorites
  useEffect(() => {
    const storedUser = authStorage.getUser();
    setUser(storedUser);
    setFavoriteIds(new Set(jobStorage.getFavoriteJobIds(storedUser?.email)));

    const onFavChange = () => {
      const u = authStorage.getUser();
      setFavoriteIds(new Set(jobStorage.getFavoriteJobIds(u?.email)));
    };
    window.addEventListener('favorite_jobs_changed', onFavChange);
    return () => window.removeEventListener('favorite_jobs_changed', onFavChange);
  }, []);

  // Sync user CV & AI Consent from MongoDB
  useEffect(() => {
    const syncCv = async () => {
      const currentUser = user || authStorage.getUser();
      if (!currentUser) {
        setUserCv(null);
        setAiResult(null);
        setAiConsentAccepted(false);
        setAiConsentAt(null);
        return;
      }
      setUserCv(cvStorage.getCv(currentUser.email));
      try {
        const [profileRes, govRes] = await Promise.all([
          fetch(`/api/profile?email=${encodeURIComponent(currentUser.email)}`),
          fetch('/api/admin/governance'),
        ]);
        const json = await profileRes.json();
        if (json?.success && json.data) {
          const accepted = Boolean(json.data.aiConsent?.accepted);
          setAiConsentAccepted(accepted);
          setAiConsentAt(json.data.aiConsent?.acceptedAt || null);
        }
        const govJson = await govRes.json();
        if (govJson?.success && govJson.data?.aiTermsConfig) {
          setAiTermsConfig(govJson.data.aiTermsConfig);
        }
      } catch {
        // Keep current state if offline
      }
    };
    syncCv();
    window.addEventListener('user_cv_changed', syncCv);
    return () => window.removeEventListener('user_cv_changed', syncCv);
  }, [user]);

  // Load applied jobs for logged-in user
  useEffect(() => {
    if (!user?.email) {
      setAppliedIds(new Set());
      return;
    }
    try {
      const saved = localStorage.getItem(`applied_jobs_${user.email}`);
      if (saved) setAppliedIds(new Set(JSON.parse(saved)));
    } catch { }
  }, [user]);

  const runAiAnalysis = useCallback(
    async (cvOverride?: StoredCvData | null, providerOverride?: 'auto' | 'gemini' | 'openai') => {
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
        showToast(`AI đã hoàn tất đối chiếu ${Object.keys(scores).length} việc làm phù hợp!`);
      } catch (err) {
        setAiError(err instanceof Error ? err.message : 'Lỗi kết nối AI');
      } finally {
        setAiLoading(false);
      }
    },
    [user, userCv, jobs, aiProvider, showToast]
  );

  const canRunAi = !aiTermsConfig.requireAiConsent || aiConsentAccepted;

  // Auto-run AI analysis ONLY when logged in with CV, jobs loaded, and AI terms accepted (or not required)
  useEffect(() => {
    if (user && userCv && canRunAi && jobs.length > 0 && !aiResult && !aiLoading && !aiError) {
      runAiAnalysis(userCv, aiProvider);
    }
  }, [user, userCv, canRunAi, jobs.length, aiResult, aiLoading, aiError, runAiAnalysis, aiProvider]);

  const handleUpdateAiConsent = useCallback(
    async (accepted: boolean) => {
      const currentUser = user || authStorage.getUser();
      if (!currentUser?.email) return;
      setAiConsentLoading(true);
      try {
        const res = await fetch('/api/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: currentUser.email,
            aiConsent: { accepted, policyVersion: aiTermsConfig.policyVersion || 'v3.4' },
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json?.message || 'Không thể cập nhật trạng thái đồng ý điều khoản AI.');
        }
        setAiConsentAccepted(accepted);
        setAiConsentAt(accepted ? new Date().toISOString() : null);
        setAiError(null);
        if (accepted) {
          showToast('Đã xác nhận đồng ý Điều khoản AI (v3.4). Đang quét CV...');
          if (userCv && jobs.length > 0) {
            await runAiAnalysis(userCv, aiProvider);
          }
        } else {
          setAiResult(null);
          setAiConsentChecked(false);
          showToast('Đã rút lại sự đồng ý AI. Tính năng gợi ý việc làm AI đã được tắt.');
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Lỗi cập nhật điều khoản AI');
      } finally {
        setAiConsentLoading(false);
      }
    },
    [user, userCv, jobs.length, aiProvider, runAiAnalysis, showToast]
  );

  const handleQuickCvUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const currentUser = user || authStorage.getUser();
      if (!currentUser) {
        router.push('/login?from=/goi-y-ai');
        return;
      }
      const parsed = await readCvFile(file);
      cvStorage.saveCvToDb(parsed, currentUser.email);
      setUserCv(parsed);
      setAiResult(null);
      if (aiConsentAccepted) {
        await runAiAnalysis(parsed, aiProvider);
      } else {
        showToast('Đã tải CV lên! Vui lòng đồng ý Điều khoản AI để bắt đầu quét CV.');
      }
      e.target.value = '';
    },
    [user, router, runAiAnalysis, aiProvider, aiConsentAccepted, showToast]
  );

  const getAiMatch = useCallback(
    (job: JobItem) => {
      const aiMatched = aiResult?.scores?.[job.id];
      if (aiMatched) return aiMatched;
      return { score: 75, reason: 'Đang chờ AI chấm điểm theo nội dung CV' };
    },
    [aiResult]
  );

  const filtered = useMemo(() => {
    let list = [...jobs];
    if (aiResult) {
      list = list.filter((j) => Boolean(aiResult.scores[j.id]));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          (j.companyName || '').toLowerCase().includes(q) ||
          j.location.toLowerCase().includes(q) ||
          (j.requirements || '').toLowerCase().includes(q)
      );
    }
    if (criteriaRole !== 'all') {
      list = list.filter((j) => {
        const txt = `${j.title} ${j.requirements || ''}`.toLowerCase();
        if (criteriaRole === 'frontend') return txt.includes('frontend') || txt.includes('react') || txt.includes('next') || txt.includes('ui');
        if (criteriaRole === 'fullstack') return txt.includes('fullstack') || txt.includes('backend') || txt.includes('node') || txt.includes('java');
        if (criteriaRole === 'ai') return txt.includes('ai') || txt.includes('ml') || txt.includes('machine') || txt.includes('data') || txt.includes('python');
        if (criteriaRole === 'mobile') return txt.includes('mobile') || txt.includes('flutter') || txt.includes('devops') || txt.includes('cloud');
        return true;
      });
    }
    if (criteriaSalary !== 'all') {
      const minMillions = criteriaSalary === '20+' ? 20_000_000 : criteriaSalary === '30+' ? 30_000_000 : 45_000_000;
      list = list.filter((j) => (j.salary || 0) >= minMillions);
    }
    if (region !== 'Tất cả') {
      list = list.filter((j) => (j.region || getRegionByLocation(j.location)) === region);
    }
    if (filterTab === 'high') {
      list = list.filter((j) => getAiMatch(j).score >= 80);
    }

    if (filterTab === 'salary') {
      list.sort((a, b) => (b.salary || 0) - (a.salary || 0));
    } else if (filterTab === 'new') {
      list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } else {
      list.sort((a, b) => getAiMatch(b).score - getAiMatch(a).score);
    }
    return list;
  }, [jobs, aiResult, search, criteriaRole, criteriaSalary, region, filterTab, getAiMatch]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, criteriaRole, criteriaSalary, region, filterTab]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / JOBS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedJobs = useMemo(() => {
    const start = (safePage - 1) * JOBS_PER_PAGE;
    return filtered.slice(start, start + JOBS_PER_PAGE);
  }, [filtered, safePage]);

  const avgSalaryMillions = useMemo(() => {
    if (filtered.length === 0) return 0;
    const sum = filtered.reduce((acc, j) => acc + (j.salary || 0), 0);
    return (sum / filtered.length / 1_000_000).toFixed(1);
  }, [filtered]);

  const highMatchCount = useMemo(
    () => filtered.filter((j) => getAiMatch(j).score >= 85).length,
    [filtered, getAiMatch]
  );

  const handleToggleFavorite = (job: JobItem) => {
    const u = user || authStorage.getUser();
    const added = jobStorage.toggleFavorite(job.id, u?.email);
    showToast(added ? 'Đã lưu công việc vào bộ sưu tập quan tâm!' : 'Đã xóa công việc khỏi danh sách lưu');
  };

  const handleApply = (job: JobItem) => {
    const currentUser = user || authStorage.getUser();
    if (!currentUser) {
      router.push(`/login?from=${encodeURIComponent('/goi-y-ai')}&notice=apply_required`);
      return;
    }
    setApplyModal(job);
  };

  const confirmApply = async () => {
    const currentUser = user || authStorage.getUser();
    if (!currentUser || !applyModal) return;

    const targetJob = applyModal;
    setAppliedIds((prev) => {
      const next = new Set([...prev, targetJob.id]);
      try {
        if (currentUser.email) {
          localStorage.setItem(`applied_jobs_${currentUser.email}`, JSON.stringify(Array.from(next)));
        }
      } catch { }
      return next;
    });

    try {
      await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: targetJob.id,
          jobTitle: targetJob.title,
          candidateName: currentUser.name || currentUser.email.split('@')[0] || 'Ứng viên',
          candidateEmail: currentUser.email,
          cvUrl: userCv?.name || 'CV_UngVien.pdf',
        }),
      });
    } catch { }

    showToast(`Đã gửi hồ sơ ứng tuyển thành công tới ${targetJob.companyName || targetJob.title}!`);
    setApplyModal(null);
  };

  const handleLogout = () => {
    authStorage.clearAuth();
    setUser(null);
    setUserCv(null);
    setAiResult(null);
    setUserMenuOpen(false);
    router.refresh();
  };

  const formatSalaryText = (salary: number) => {
    const millions = Math.round(salary / 1_000_000);
    return `${millions} triệu VNĐ`;
  };

  const isAdmin = user?.role === 'Admin';
  const isRecruiterUser = user?.role === 'Recruiter';

  return (
    <div className="min-h-screen bg-[#fff8fa] dark:bg-slate-950 font-sans text-gray-900 dark:text-slate-100 transition-colors duration-200">
      {/* ── NAVBAR ── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl shadow-[0_4px_20px_-2px_rgba(244,114,182,0.12)] border-b border-pink-100/60 dark:border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 h-16 md:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 lg:gap-8 min-w-0">
            <BrandLogo variant="candidate" subtitle="Cổng Ứng Viên" />
            <PublicNavLinks />
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <ThemeToggle showLabel={false} />
            <NotificationBell />

            {!user ? (
              <Link
                href="/tuyen-dung"
                className="hidden sm:inline-flex items-center text-xs md:text-sm font-semibold text-pink-500 hover:text-pink-600 px-2 py-1 transition-colors whitespace-nowrap"
              >
                Nhà tuyển dụng →
              </Link>
            ) : isAdmin ? (
              <Link
                href="/dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 text-white text-xs font-black shadow-md whitespace-nowrap"
              >
                <span>🛡️</span>
                <span>Trang Quản Trị →</span>
              </Link>
            ) : isRecruiterUser ? (
              <Link
                href="/tuyen-dung"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xs font-bold shadow-md whitespace-nowrap"
              >
                <span>🏢</span>
                <span>Bàn Làm Việc NTD →</span>
              </Link>
            ) : null}

            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-full hover:bg-pink-50 dark:hover:bg-slate-800 transition-colors border border-pink-100 dark:border-slate-700"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-pink-400 to-pink-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                    {user.email.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs font-bold text-gray-700 dark:text-slate-200 hidden sm:block max-w-[120px] truncate">
                    {user.email.split('@')[0]}
                  </span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-pink-100 dark:border-slate-800 py-1.5 z-50 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-pink-50 dark:border-slate-800 bg-rose-50/40 dark:bg-slate-800/60">
                      <p className="text-xs font-bold text-gray-800 dark:text-slate-100 truncate">{user.email}</p>
                    </div>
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
                      href="/tim-viec"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800"
                    >
                      <span>💼</span>
                      <span>Việc Làm Thường</span>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold border-t border-pink-50 dark:border-slate-800 mt-1"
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
                  href="/login?from=/goi-y-ai"
                  className="hidden md:inline-flex items-center text-sm font-medium text-gray-700 dark:text-slate-200 px-3 py-1.5 rounded-full hover:bg-pink-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/login?tab=register&from=/goi-y-ai"
                  className="inline-flex items-center text-xs md:text-sm font-semibold text-white bg-gradient-to-r from-pink-400 to-pink-500 hover:from-pink-500 hover:to-pink-600 px-4 md:px-5 py-2 rounded-full shadow-[0_4px_16px_rgba(244,114,182,0.35)] transition-all"
                >
                  Đăng ký Ứng viên
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden px-3 pb-2 flex justify-center">
          <PublicNavLinks mobileVariant />
        </div>
      </nav>

      {/* ── MAIN WORKSPACE ── */}
      <main className="w-full pt-28 md:pt-24 pb-12 min-h-[calc(100vh-16rem)]">
        <div className="relative w-full max-w-[1280px] mx-auto px-4 md:px-8 py-4">
          {/* Subtle ambient decorative glow backdrop */}
          <div className="absolute top-12 left-1/2 -translate-x-1/2 w-3/4 h-80 bg-gradient-to-r from-pink-300/25 via-rose-200/20 to-pink-400/20 rounded-full blur-3xl pointer-events-none -z-10" />

          {/* MANDATORY ACCESS GUARDRAILS */}
          {!user ? (
            <div className="my-6 p-8 sm:p-12 rounded-3xl bg-white/95 dark:bg-slate-900 border border-pink-200 dark:border-pink-900/50 text-center shadow-xl shadow-pink-200/25 dark:shadow-none">
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 text-white flex items-center justify-center text-3xl shadow-md">
                🔐
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white mb-2.5">
                Đăng nhập &amp; Tải CV lên để AI gợi ý việc làm phù hợp
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 max-w-xl mx-auto mb-7 leading-relaxed">
                Hệ thống AI (Gemini / ChatGPT) cần đọc nội dung CV thực tế của bạn để phân tích kỹ năng, kinh nghiệm và chấm điểm mức độ phù hợp cho từng công việc.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/login?from=/goi-y-ai"
                  className="px-7 py-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs sm:text-sm font-bold shadow-lg shadow-pink-300/40 transition-all"
                >
                  Đăng nhập để tiếp tục →
                </Link>
                <Link
                  href="/tim-viec"
                  className="px-6 py-3 rounded-full border border-pink-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs sm:text-sm font-semibold hover:bg-pink-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Xem tất cả việc làm thường
                </Link>
              </div>
            </div>
          ) : !userCv ? (
            <div className="my-6 p-8 sm:p-12 rounded-3xl bg-white/95 dark:bg-slate-900 border border-pink-200 dark:border-pink-900/50 text-center shadow-xl shadow-pink-200/25 dark:shadow-none">
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 text-white flex items-center justify-center text-3xl shadow-md">
                📄
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white mb-2.5">
                Bạn chưa tải CV lên hệ thống
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 max-w-xl mx-auto mb-7 leading-relaxed">
                Xin chào <span className="font-bold text-pink-600 dark:text-pink-400">{user.name || user.email}</span>! Hãy tải CV của bạn lên (PDF, DOC, DOCX hoặc TXT) để AI phân tích nội dung CV và gợi ý các công việc phù hợp nhất.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <label className="cursor-pointer px-7 py-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs sm:text-sm font-bold shadow-lg shadow-pink-300/40 transition-all inline-flex items-center gap-2">
                  <span>📤 Tải CV lên ngay</span>
                  <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleQuickCvUpload} className="hidden" />
                </label>
                <Link
                  href="/profile?tab=cv"
                  className="px-6 py-3 rounded-full border border-pink-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-pink-600 dark:text-pink-400 text-xs sm:text-sm font-semibold hover:bg-pink-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Quản lý CV trong Hồ sơ →
                </Link>
              </div>
            </div>
          ) : !canRunAi ? (
            <div className="my-6 p-6 sm:p-10 rounded-3xl bg-white/95 dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 shadow-xl shadow-amber-100/40 dark:shadow-none max-w-3xl mx-auto">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-rose-500 to-amber-500 text-white flex items-center justify-center text-2xl shadow-md shrink-0">
                  🛡️
                </div>
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[11px] font-bold mb-1.5">
                    Bắt buộc xác nhận trước khi quét CV bằng AI ({aiTermsConfig.policyVersion})
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">
                    {aiTermsConfig.title}
                  </h1>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-gray-700 dark:text-slate-300 space-y-2 leading-relaxed mb-4 whitespace-pre-line">
                {aiTermsConfig.contentText}
              </div>

              <div className="flex flex-wrap items-center gap-2 mb-5">
                <button
                  type="button"
                  onClick={() => setShowFullTermsModal(true)}
                  className="px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                >
                  📄 Xem điều khoản đang có
                </button>
                {aiTermsConfig.documentUrl && (
                  <a
                    href={aiTermsConfig.documentUrl}
                    download={aiTermsConfig.documentName || `dieu-khoan-ai-${aiTermsConfig.policyVersion}`}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-xs font-bold hover:bg-gray-50"
                  >
                    ⬇️ Tải file điều khoản ({aiTermsConfig.documentName || aiTermsConfig.policyVersion})
                  </a>
                )}
              </div>

              <label className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 cursor-pointer mb-6 select-none">
                <input
                  type="checkbox"
                  checked={aiConsentChecked}
                  onChange={(e) => setAiConsentChecked(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
                />
                <span className="text-xs sm:text-sm font-semibold text-gray-800 dark:text-slate-200">
                  {aiTermsConfig.checkboxLabel}
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/tim-viec"
                  className="px-5 py-2.5 rounded-full border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 text-xs sm:text-sm font-semibold hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                >
                  ← Xem việc làm thường (không dùng AI)
                </Link>
                <button
                  type="button"
                  disabled={!aiConsentChecked || aiConsentLoading}
                  onClick={() => handleUpdateAiConsent(true)}
                  className="px-7 py-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs sm:text-sm font-bold shadow-lg shadow-pink-300/40 transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {aiConsentLoading ? 'Đang xác nhận...' : '✓ Đồng ý điều khoản & Quét CV bằng AI'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* ── AI MATCHER HERO PANEL ── */}
              <section className="relative w-full bg-white/95 dark:bg-slate-900 backdrop-blur-md rounded-3xl p-6 md:p-10 shadow-xl shadow-pink-200/30 dark:shadow-none border border-pink-100/80 dark:border-slate-800 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-pink-300 text-xs md:text-sm font-semibold shadow-xs">
                    <span className="animate-pulse">✨</span>
                    <span>{aiLoading ? 'Đang phân tích CV...' : `${aiResult?.modelName || 'AI Smart Matching Engine'} — Đọc dữ liệu CV thật`}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-slate-400">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    <span>Dữ liệu thời gian thực: {jobs.length} việc làm mở tuyển</span>
                  </div>
                </div>

                <div className="max-w-3xl mb-8">
                  <h1 className="text-2xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-tight mb-3">
                    Trợ Lý AI Đề Xuất Việc Làm Tương Thích &amp; Phân Tích Cơ Hội Nghề Nghiệp
                  </h1>
                  <p className="text-sm md:text-base text-gray-600 dark:text-slate-300 leading-relaxed">
                    {aiResult?.cvSummary ||
                      'AI quét sâu kỹ năng chuyên môn, kinh nghiệm thực chiến từ CV của bạn và đối sánh tức thì với kho tin tuyển dụng đang hoạt động trên hệ thống.'}
                  </p>
                </div>

                {/* Interactive AI Matching Configuration Card */}
                <div className="bg-rose-50/70 dark:bg-slate-800/80 rounded-2xl p-5 md:p-6 shadow-sm border border-rose-100/80 dark:border-slate-700">
                  {/* CV Active Card Bar */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-5 border-b border-rose-100/80 dark:border-slate-700">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center text-white text-xl shadow-md shadow-pink-300/40 shrink-0">
                        📄
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-gray-900 dark:text-white text-sm md:text-base break-all">
                            {userCv.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                            ATS Score: {aiResult?.cvScore ?? '--'}/100
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                          Cập nhật: {Number.isNaN(Date.parse(userCv.uploadedAt)) ? userCv.uploadedAt : new Date(userCv.uploadedAt).toLocaleDateString('vi-VN')} • Cấp độ: {aiResult?.cvLevel || 'Đang đánh giá'} • Đã bóc tách {aiResult?.detectedSkills?.length || 0} kỹ năng
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-slate-700 p-0.5 text-xs font-bold">
                        {(['auto', 'gemini', 'openai'] as const).map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => {
                              setAiProvider(p);
                              runAiAnalysis(userCv, p);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg transition-all ${
                              aiProvider === p
                                ? 'bg-pink-500 text-white shadow-xs'
                                : 'text-gray-600 dark:text-slate-300 hover:text-pink-600'
                            }`}
                          >
                            {p === 'auto' ? 'Tự động' : p === 'gemini' ? 'Gemini' : 'ChatGPT'}
                          </button>
                        ))}
                      </div>

                      <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-rose-100/60 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-200 hover:text-rose-600 font-semibold text-xs md:text-sm transition-all shadow-xs flex items-center gap-1.5">
                        <span>🔄</span>
                        <span>Đổi CV khác</span>
                        <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleQuickCvUpload} className="hidden" />
                      </label>

                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => runAiAnalysis(userCv, aiProvider)}
                        className="cursor-pointer px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-rose-100/60 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-200 hover:text-rose-600 font-semibold text-xs md:text-sm transition-all shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <span>↻</span>
                        <span>Phân tích lại</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowFullTermsModal(true)}
                        className="cursor-pointer px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50 font-semibold text-xs transition-all"
                      >
                        📄 Xem điều khoản
                      </button>

                      <button
                        type="button"
                        disabled={aiConsentLoading}
                        onClick={() => handleUpdateAiConsent(false)}
                        title={aiConsentAt ? `Đã đồng ý lúc ${new Date(aiConsentAt).toLocaleString('vi-VN')}` : 'Rút lại sự đồng ý sử dụng AI'}
                        className="cursor-pointer px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 font-semibold text-xs transition-all"
                      >
                        ✓ Đã đồng ý AI (Rút lại)
                      </button>
                    </div>
                  </div>

                  {/* Matching Criteria Controls Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl shadow-xs">
                      <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                        💼 Vị trí mong muốn
                      </label>
                      <select
                        value={criteriaRole}
                        onChange={(e) => setCriteriaRole(e.target.value)}
                        className="w-full text-sm font-semibold text-gray-800 dark:text-slate-100 bg-transparent border-0 p-0 focus:ring-0 cursor-pointer"
                      >
                        {ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value} className="dark:bg-slate-900">
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl shadow-xs">
                      <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                        💰 Mức lương mục tiêu
                      </label>
                      <select
                        value={criteriaSalary}
                        onChange={(e) => setCriteriaSalary(e.target.value)}
                        className="w-full text-sm font-semibold text-gray-800 dark:text-slate-100 bg-transparent border-0 p-0 focus:ring-0 cursor-pointer"
                      >
                        {SALARY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value} className="dark:bg-slate-900">
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl shadow-xs">
                      <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                        📍 Khu vực &amp; Hình thức
                      </label>
                      <select
                        value={region}
                        onChange={(e) => setRegion(e.target.value as RegionType)}
                        className="w-full text-sm font-semibold text-gray-800 dark:text-slate-100 bg-transparent border-0 p-0 focus:ring-0 cursor-pointer"
                      >
                        <option value="Tất cả" className="dark:bg-slate-900">Tất cả (Hà Nội, HCM, Remote)</option>
                        {REGIONS.map((r) => (
                          <option key={r.id} value={r.id} className="dark:bg-slate-900">
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl shadow-xs">
                      <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                        🔍 Lọc nhanh từ khóa
                      </label>
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="React, AI, Python..."
                        className="w-full text-sm font-semibold text-gray-800 dark:text-slate-100 bg-transparent border-0 p-0 focus:ring-0 placeholder:text-gray-400"
                      />
                    </div>
                  </div>

                  {/* Big Primary CTA */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-slate-300">
                      <span className="text-emerald-500 text-base">🛡️</span>
                      <span>Hồ sơ ẩn danh bảo mật — Nhà tuyển dụng chỉ nhận thông tin khi bạn bấm Ứng tuyển</span>
                    </div>
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={() => runAiAnalysis(userCv, aiProvider)}
                      className="cursor-pointer w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-rose-600 hover:from-rose-600 hover:to-pink-600 text-white font-bold text-sm md:text-base shadow-lg shadow-rose-300/50 hover:shadow-xl transition-all transform active:scale-95 disabled:opacity-60"
                    >
                      <span>{aiLoading ? '⏳ Đang phân tích CV & đối soát JD...' : '⚡ Quét & Gợi Ý Việc Làm Ngay (AI Matching Scan)'}</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* ── AI INSIGHTS DASHBOARD METRIC STRIP ── */}
              <section className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-pink-50 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-500">Chất Lượng Hồ Sơ CV</span>
                    <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600">🎯</div>
                  </div>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-3xl font-extrabold text-gray-900 dark:text-white">{aiResult?.cvScore ?? '--'}%</span>
                    <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded">
                      {aiResult?.cvLevel || 'Đang quét'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    Dựa trên {aiResult?.detectedSkills?.length || 0} kỹ năng được AI bóc tách tự động
                  </p>
                  <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">
                    Công thức: Kỹ năng 45% • Kinh nghiệm 25% • Địa điểm 15% • Lương 15%
                  </p>
                  <div className="mt-3 w-full bg-rose-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-rose-500 h-1.5 rounded-full transition-all" style={{ width: `${aiResult?.cvScore ?? 0}%` }} />
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-pink-50 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-500">Cơ Hội Phù Hợp Cao</span>
                    <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600">⚡</div>
                  </div>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-3xl font-extrabold text-gray-900 dark:text-white">{filtered.length}</span>
                    <span className="text-xs text-gray-600 dark:text-slate-300">({highMatchCount} vị trí &gt;85%)</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Đã lọc bỏ tin dưới 40% độ phù hợp</p>
                  <div className="mt-3 w-full bg-rose-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-pink-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, filtered.length * 10)}%` }} />
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-pink-50 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-500">Mức Lương Đề Xuất TB</span>
                    <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600">💎</div>
                  </div>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-3xl font-extrabold text-gray-900 dark:text-white">{avgSalaryMillions}</span>
                    <span className="text-sm font-bold text-gray-700 dark:text-slate-300">Triệu / tháng</span>
                  </div>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    Tính trung bình từ các tin AI đề xuất
                  </p>
                  <div className="mt-3 w-full bg-rose-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: '82%' }} />
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-pink-50 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-500">Top Kỹ Năng Nổi Trội</span>
                    <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600">🧠</div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {(aiResult?.detectedSkills?.slice(0, 4) || ['Đang phân tích...']).map((skill, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-pink-300 font-bold text-xs">
                        {skill}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Trích xuất trực tiếp từ nội dung CV</p>
                </div>
              </section>

              {aiError && (
                <div className="mt-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">⚠️ {aiError}</p>
                  <button
                    type="button"
                    onClick={() => runAiAnalysis(userCv, aiProvider)}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                  >
                    Thử lại
                  </button>
                </div>
              )}

              {/* ── 2-COLUMN WORKSPACE SPLIT ── */}
              <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column: Recommended Jobs List (8 cols) */}
                <div className="lg:col-span-8 space-y-6">
                  {/* Filter Tabs */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm border border-pink-50 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                      {[
                        { key: 'all', label: `Tất cả (${filtered.length})` },
                        { key: 'high', label: 'Phù hợp cao (80%+)' },
                        { key: 'salary', label: 'Lương cao nhất' },
                        { key: 'new', label: 'Mới cập nhật' },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setFilterTab(tab.key as 'all' | 'high' | 'salary' | 'new')}
                          className={`px-4 py-2 rounded-xl text-xs md:text-sm cursor-pointer transition-all whitespace-nowrap ${
                            filterTab === tab.key
                              ? 'font-bold bg-rose-500 text-white shadow-xs'
                              : 'font-semibold bg-rose-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-rose-100/70 hover:text-rose-600'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <div className="text-xs font-semibold text-gray-500 dark:text-slate-400">
                      Sắp xếp: <span className="text-rose-600 dark:text-pink-400 font-bold">Độ tương thích AI</span>
                    </div>
                  </div>

                  {/* Jobs Container */}
                  {aiLoading || loadingJobs ? (
                    <div className="py-16 text-center rounded-2xl border border-pink-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60">
                      <div className="w-10 h-10 mx-auto mb-3 rounded-full border-4 border-pink-200 border-t-pink-500 animate-spin" />
                      <p className="text-sm font-bold text-gray-800 dark:text-slate-200">
                        AI đang đọc và đối chiếu nội dung CV của bạn với danh sách việc làm...
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">Vui lòng chờ vài giây.</p>
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="text-center py-14 bg-white dark:bg-slate-900 rounded-3xl border border-pink-100 dark:border-slate-800 p-8">
                      <h3 className="text-base font-bold text-gray-800 dark:text-slate-100 mb-2">
                        Chưa có việc làm phù hợp với bộ lọc hiện tại
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mb-4">
                        Hãy thử đặt lại bộ lọc hoặc chọn lại tiêu chí tìm kiếm.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setCriteriaRole('all');
                          setCriteriaSalary('all');
                          setRegion('Tất cả');
                          setFilterTab('all');
                        }}
                        className="px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold rounded-xl"
                      >
                        Đặt lại tất cả bộ lọc
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {paginatedJobs.map((job) => {
                        const match = getAiMatch(job);
                        const isSaved = favoriteIds.has(job.id);
                        const isApplied = appliedIds.has(job.id);
                        const companyInitials = (job.companyName || job.title).slice(0, 3).toUpperCase();
                        const skillsList = (job.requirements || '')
                          .split(/[,;\n]/)
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .slice(0, 4);

                        return (
                          <article
                            key={job.id}
                            className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 relative group overflow-hidden border border-pink-50 dark:border-slate-800"
                          >
                            <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                              <div className="flex items-start gap-4">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-50 to-pink-100 dark:from-rose-950/60 dark:to-pink-950/60 flex items-center justify-center font-black text-rose-600 dark:text-pink-300 text-base shadow-xs shrink-0">
                                  {companyInitials}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">
                                      {job.companyName || 'Doanh nghiệp đối tác'}
                                    </span>
                                    {job.isUrgent && (
                                      <span className="text-xs text-rose-500 font-semibold">🔥 Tuyển gấp</span>
                                    )}
                                  </div>
                                  <Link
                                    href={`/tim-viec/${job.id}`}
                                    className="block text-base md:text-lg font-bold text-gray-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-pink-400 transition-colors mt-0.5"
                                  >
                                    {job.title}
                                  </Link>
                                  <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-gray-600 dark:text-slate-400 mt-2">
                                    <span className="font-bold text-rose-600 dark:text-pink-400 text-sm">
                                      {formatSalaryText(job.salary)}
                                    </span>
                                    <span>•</span>
                                    <span>📍 {job.location}</span>
                                    <span>•</span>
                                    <span>{job.employmentType}</span>
                                  </div>
                                </div>
                              </div>

                              {/* AI Match Pill Score */}
                              <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 shrink-0">
                                <div
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-white font-black text-xs md:text-sm shadow-md ${
                                    match.score >= 85
                                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/20'
                                      : 'bg-rose-500 shadow-rose-300/40'
                                  }`}
                                >
                                  <span>⭐</span>
                                  <span>{match.score}% Match</span>
                                </div>
                                <span className="text-[11px] text-gray-500 dark:text-slate-400 font-medium">
                                  {job.applicationsCount || 0} hồ sơ ứng tuyển
                                </span>
                              </div>
                            </div>

                            {/* AI Reason Insight Box */}
                            <div className="mt-4 p-3.5 rounded-xl bg-rose-50/70 dark:bg-slate-800/70 flex items-start gap-2.5">
                              <span className="text-rose-600 dark:text-pink-400 text-base shrink-0">✨</span>
                              <div className="text-xs text-gray-700 dark:text-slate-300 leading-relaxed">
                                <strong className="text-rose-700 dark:text-pink-300">Phân tích AI:</strong> {match.reason}
                              </div>
                            </div>

                            {/* Skills & Interactive Actions */}
                            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="flex flex-wrap gap-1.5">
                                {skillsList.map((sk, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 text-xs font-semibold line-clamp-1 max-w-[160px]"
                                  >
                                    {sk}
                                  </span>
                                ))}
                              </div>
                              <div className="flex items-center gap-2 self-end sm:self-auto">
                                <button
                                  type="button"
                                  onClick={() => handleToggleFavorite(job)}
                                  title={isSaved ? 'Bỏ lưu' : 'Lưu việc làm'}
                                  className={`cursor-pointer w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                                    isSaved
                                      ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-pink-400'
                                      : 'bg-gray-50 dark:bg-slate-800 hover:bg-rose-50 text-gray-500 hover:text-rose-600'
                                  }`}
                                >
                                  {isSaved ? '🔖' : '🏷️'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDetailModalJob(job)}
                                  className="cursor-pointer px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-slate-800 hover:bg-rose-100 text-rose-600 dark:text-pink-400 text-xs font-bold transition-colors"
                                >
                                  Phân tích chi tiết
                                </button>
                                <button
                                  type="button"
                                  disabled={isApplied}
                                  onClick={() => handleApply(job)}
                                  className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                    isApplied
                                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 cursor-default'
                                      : 'bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white shadow-md shadow-pink-300/40'
                                  }`}
                                >
                                  {isApplied ? 'Đã ứng tuyển ✓' : 'Ứng tuyển 1-Click'}
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}

                      {/* Pagination */}
                      {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 pt-4">
                          <button
                            type="button"
                            disabled={safePage === 1}
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            className="w-8 h-8 rounded-full border border-pink-200 dark:border-slate-700 flex items-center justify-center text-gray-600 dark:text-slate-300 disabled:opacity-30"
                          >
                            ‹
                          </button>
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                            <button
                              key={page}
                              type="button"
                              onClick={() => setCurrentPage(page)}
                              className={`w-8 h-8 rounded-full text-xs font-bold transition-colors ${
                                page === safePage
                                  ? 'bg-rose-500 text-white'
                                  : 'border border-pink-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              {page}
                            </button>
                          ))}
                          <button
                            type="button"
                            disabled={safePage === totalPages}
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            className="w-8 h-8 rounded-full border border-pink-200 dark:border-slate-700 flex items-center justify-center text-gray-600 dark:text-slate-300 disabled:opacity-30"
                          >
                            ›
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Column: AI Career Assistant Sidebar (4 cols) */}
                <aside className="lg:col-span-4 space-y-6">
                  {/* Skill Gap & Strengths Analysis Card */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-pink-50 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center font-bold">
                          📊
                        </div>
                        <h3 className="font-bold text-gray-900 dark:text-white text-base">
                          Điểm Mạnh &amp; Skill Gap
                        </h3>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-pink-300 text-[11px] font-bold">
                        {aiResult?.cvLevel || 'AI Review'}
                      </span>
                    </div>

                    <div className="space-y-3 mb-5">
                      <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20">
                        <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1.5">
                          ✅ Điểm mạnh từ CV của bạn
                        </div>
                        <ul className="space-y-1">
                          {(aiResult?.cvStrengths?.length ? aiResult.cvStrengths : ['Hồ sơ rõ ràng, sẵn sàng ứng tuyển']).map((item, idx) => (
                            <li key={idx} className="text-[11px] text-gray-700 dark:text-slate-300 leading-relaxed">
                              • {item}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-slate-800/80">
                        <div className="text-xs font-bold text-rose-700 dark:text-pink-300 mb-1.5">
                          💡 Góp ý nâng cấp để tăng % Match
                        </div>
                        <ul className="space-y-1">
                          {(aiResult?.cvImprovements?.length ? aiResult.cvImprovements : ['Bổ sung số liệu kết quả dự án để tăng tỷ lệ phỏng vấn']).map((item, idx) => (
                            <li key={idx} className="text-[11px] text-gray-700 dark:text-slate-300 leading-relaxed">
                              • {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Competitiveness Progress */}
                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-pink-200/50 dark:shadow-none">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold opacity-90">Sức cạnh tranh hồ sơ</span>
                        <span className="text-xs font-black bg-white/20 px-2 py-0.5 rounded-full">
                          {aiResult?.cvScore ?? 80}/100
                        </span>
                      </div>
                      <div className="w-full bg-white/25 rounded-full h-2 mb-1">
                        <div className="bg-white h-2 rounded-full transition-all" style={{ width: `${aiResult?.cvScore ?? 80}%` }} />
                      </div>
                      <span className="text-[11px] opacity-85">
                        Chỉ số này giúp bạn định vị mức lương mục tiêu phù hợp.
                      </span>
                    </div>
                  </div>

                  {/* AI Mock Interview Simulator Box */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-pink-50 dark:border-slate-800">
                    <div className="flex items-center gap-2.5 mb-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-500 text-white flex items-center justify-center font-bold shadow-xs">
                        🤖
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white text-base">Luyện Phỏng Vấn Cùng AI</h3>
                        <p className="text-xs text-gray-500 dark:text-slate-400">Câu hỏi mô phỏng theo CV &amp; JD</p>
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-rose-50/60 dark:bg-slate-800/70 mb-4 text-xs text-gray-700 dark:text-slate-300 leading-relaxed">
                      AI chuẩn bị bộ 5 câu hỏi kỹ thuật &amp; tình huống thực tế bám sát kỹ năng{' '}
                      <strong>{aiResult?.detectedSkills?.slice(0, 3).join(', ') || 'trong CV của bạn'}</strong>.
                    </div>
                    <button
                      type="button"
                      onClick={openMockInterview}
                      className="cursor-pointer w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-bold text-sm shadow-md shadow-pink-300/40 transition-all"
                    >
                      🎙️ Luyện phỏng vấn AI ngay
                    </button>
                  </div>

                  {/* Career Consultation Hotline Card */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-pink-50 dark:border-slate-800">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center font-bold">
                        🎧
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 dark:text-white text-sm">Chuyên Gia Headhunter Tư Vấn</h4>
                        <p className="text-xs text-gray-500 dark:text-slate-400">Hỗ trợ định hướng nghề nghiệp</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-slate-400 mb-4">
                      Đội ngũ chuyên gia Tuyển Dụng Việt sẵn sàng hỗ trợ định giá mức lương thị trường và kết nối trực tiếp với doanh nghiệp đối tác.
                    </p>
                    <a
                      href="tel:19006868"
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 text-gray-700 dark:text-slate-200 font-bold text-xs transition-colors"
                    >
                      <span>📞 Gọi hotline cố vấn: 1900 6868 (Miễn phí)</span>
                    </a>
                  </div>
                </aside>
              </div>
            </>
          )}

          <div className="mt-14">
            <FooterLinksSection />

      {showFullTermsModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-amber-200 dark:border-slate-800 max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                  {aiTermsConfig.title}
                </h3>
                <p className="text-xs text-gray-500">
                  Phiên bản: {aiTermsConfig.policyVersion}
                  {aiTermsConfig.documentName ? ` · ${aiTermsConfig.documentName}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFullTermsModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-6 overflow-y-auto text-xs sm:text-sm text-gray-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {aiTermsConfig.fullDocumentText || aiTermsConfig.contentText}
            </div>
            <div className="px-6 py-3.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-gray-50/70 dark:bg-slate-800/60">
              {aiTermsConfig.documentUrl ? (
                <a
                  href={aiTermsConfig.documentUrl}
                  download={aiTermsConfig.documentName || `dieu-khoan-ai-${aiTermsConfig.policyVersion}`}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                >
                  ⬇️ Tải tệp điều khoản
                </a>
              ) : (
                <span className="text-xs text-gray-400">Văn bản điều khoản hệ thống Tuyển Dụng Việt</span>
              )}
              <button
                type="button"
                onClick={() => setShowFullTermsModal(false)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
          </div>
        </div>
      </main>

      {/* ── MODAL: AI Deep Analysis ── */}
      {detailModalJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl p-6 md:p-8 relative border border-pink-100 dark:border-slate-800">
            <button
              onClick={() => setDetailModalJob(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center text-gray-500 cursor-pointer"
            >
              ✕
            </button>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-1 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-pink-300 text-xs font-bold">
                Báo cáo AI Đối chiếu
              </span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                {getAiMatch(detailModalJob).score}% Match
              </span>
            </div>
            <h3 className="text-xl md:text-2xl font-extrabold text-gray-900 dark:text-white">
              {detailModalJob.title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">
              {detailModalJob.companyName || 'Doanh nghiệp đối tác'} • {formatSalaryText(detailModalJob.salary)} • {detailModalJob.location}
            </p>
            <div className="space-y-4 mb-6">
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-slate-800/80">
                <h4 className="text-xs font-bold text-rose-800 dark:text-pink-300 uppercase tracking-wider mb-1.5">
                  ✨ Phân tích độ tương thích từ AI
                </h4>
                <p className="text-xs text-gray-700 dark:text-slate-300 leading-relaxed">
                  {getAiMatch(detailModalJob).reason}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30">
                <h4 className="text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider mb-1.5">
                  📋 Yêu cầu công việc
                </h4>
                <p className="text-xs text-gray-700 dark:text-slate-300 leading-relaxed whitespace-pre-line line-clamp-5">
                  {detailModalJob.requirements || detailModalJob.description}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDetailModalJob(null)}
                className="px-4 py-2 rounded-xl text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 text-xs font-semibold"
              >
                Đóng cửa sổ
              </button>
              <button
                type="button"
                onClick={() => {
                  const job = detailModalJob;
                  setDetailModalJob(null);
                  handleApply(job);
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white font-bold text-xs shadow-md"
              >
                Ứng tuyển ngay bây giờ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: AI Mock Interview ── */}
      {interviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl shadow-2xl p-6 md:p-8 relative border border-pink-100 dark:border-slate-800">
            <button
              onClick={() => setInterviewModalOpen(false)}
              className="sticky top-0 float-right w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center text-gray-500 dark:text-slate-300 cursor-pointer"
            >
              ✕
            </button>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pr-10">
              <div>
                <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">
                  🎙️ Phỏng Vấn Thử Cùng AI (Mock Interview)
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Thiết kế theo CV {userCv?.name || 'của bạn'} — Trả lời để AI chấm điểm &amp; góp ý theo mô hình STAR
                </p>
              </div>
              <button
                type="button"
                onClick={regenerateMockQuestions}
                disabled={mockLoading || mockEvaluating}
                className="cursor-pointer px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 text-xs font-bold hover:bg-rose-100 dark:hover:bg-rose-950/70 disabled:opacity-50"
              >
                ↻ Tạo bộ câu hỏi mới
              </button>
            </div>

            {mockLoading ? (
              <div className="py-12 text-center space-y-2">
                <div className="inline-block w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs font-semibold text-gray-600 dark:text-slate-300">
                  AI đang tổng hợp 5 câu hỏi phỏng vấn sát với CV của bạn...
                </p>
              </div>
            ) : (
              <div className="space-y-4 mt-4">
                {mockQuestions.map((question, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-gray-50/80 dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700/80 space-y-2"
                  >
                    <p className="text-xs font-bold text-gray-900 dark:text-white leading-relaxed">
                      <span className="text-rose-600 dark:text-rose-400 mr-1.5">Câu {idx + 1}:</span>
                      {question}
                    </p>
                    <textarea
                      rows={3}
                      value={mockAnswers[idx] || ''}
                      onChange={(e) =>
                        setMockAnswers((prev) => ({
                          ...prev,
                          [idx]: e.target.value,
                        }))
                      }
                      placeholder="Nhập câu trả lời của bạn (nên nêu bối cảnh, hành động và kết quả đo lường được)..."
                      className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-gray-800 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    />
                  </div>
                ))}

                {mockEvaluation && (
                  <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          Kết quả đánh giá AI
                        </span>
                        <p className="text-xs text-gray-700 dark:text-slate-200 mt-0.5">
                          {mockEvaluation.summary}
                        </p>
                      </div>
                      <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-center">
                        <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                          {mockEvaluation.overallScore}/100
                        </div>
                        <div className="text-[10px] font-semibold text-gray-500 dark:text-slate-400">
                          Điểm TB ({mockEvaluation.answeredCount ?? mockEvaluation.items.filter((i) => i.score !== null).length}/{mockEvaluation.totalQuestions ?? mockEvaluation.items.length} câu đã trả lời)
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {mockEvaluation.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-emerald-100 dark:border-slate-700 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 font-bold text-gray-900 dark:text-white">
                            <span>Câu {idx + 1}</span>
                            {item.status === 'unanswered' || item.score === null ? (
                              <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 text-[11px] font-semibold">
                                Chưa trả lời
                              </span>
                            ) : (
                              <span className="text-rose-600 dark:text-rose-400">{item.score}/100</span>
                            )}
                          </div>
                          <p className="text-emerald-700 dark:text-emerald-300">
                            <strong>Điểm mạnh:</strong> {item.strength}
                          </p>
                          <p className="text-amber-700 dark:text-amber-300">
                            <strong>Gợi ý cải thiện:</strong> {item.suggestion}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleEvaluateMockInterview}
                    disabled={mockEvaluating || mockQuestions.length === 0}
                    className="cursor-pointer flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {mockEvaluating ? 'AI đang chấm điểm...' : '✨ Chấm điểm câu trả lời bằng AI'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInterviewModalOpen(false)}
                    className="cursor-pointer py-2.5 px-4 rounded-xl border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-xs font-semibold hover:bg-gray-50 dark:hover:bg-slate-800"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── APPLY MODAL ── */}
      {applyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setApplyModal(null)} />
          <div className="relative bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl shadow-2xl p-8 max-w-md w-full space-y-5">
            <button
              onClick={() => setApplyModal(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400"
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
            <div className="bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/60 rounded-xl p-3 text-xs text-gray-600 dark:text-slate-300">
              <p className="font-bold text-gray-800 dark:text-slate-200 mb-1">📋 Yêu cầu ứng tuyển:</p>
              <p className="line-clamp-3">{applyModal.requirements}</p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setApplyModal(null)}
                className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 font-semibold text-xs rounded-xl"
              >
                Hủy bỏ
              </button>
              <button
                onClick={confirmApply}
                className="flex-1 px-4 py-2.5 bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs rounded-xl shadow-md"
              >
                Xác nhận nộp đơn ✓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── TOAST ── */}
      {toastMsg && (
        <div className="fixed top-24 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg border border-pink-200 dark:border-pink-800 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 text-xs md:text-sm font-medium">
          <span className="text-pink-500">✓</span>
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
