'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { ApplicationTable } from './ApplicationTable';
import { ApplicationItem } from '../data/mockApplications';
import { APPLICATION_STATUS } from '@/lib/constants/status';
import { authStorage } from '@/core/storage/auth.storage';

interface TalentPoolCandidate {
  id: string;
  name: string;
  title: string;
  experience: string;
  company: string;
  source: string;
  status: 'ready' | 'open' | 'considering';
  statusLabel: string;
  matchLabel: string;
  matchScore: number;
  skills: string[];
  note: string;
  updatedAt: string;
  category: 'ai' | 'frontend' | 'design' | 'backend';
}

const TALENT_POOL_CANDIDATES: TalentPoolCandidate[] = [
  {
    id: 'tp-1',
    name: 'Lê Hoàng Nam',
    title: 'Principal AI Researcher',
    experience: '6 năm kinh nghiệm',
    company: 'Cựu VinAI Research',
    source: 'Bảo lưu từ phỏng vấn JD-8821',
    status: 'open',
    statusLabel: 'Mở cơ hội mới',
    matchLabel: 'Match JD Lead AI',
    matchScore: 95,
    skills: ['LLM', 'RAG Pipelines', 'PyTorch', 'vLLM Inference'],
    note: 'Chuyên môn cực vững vòng Technical, giữ liên hệ cho đợt mở rộng Q2.',
    updatedAt: '2 ngày trước',
    category: 'ai',
  },
  {
    id: 'tp-2',
    name: 'Trần Thảo Vy',
    title: 'Senior Product Designer (UI/UX)',
    experience: '5 năm kinh nghiệm',
    company: 'Cựu MoMo Fintech',
    source: 'Ứng viên nộp tự do vào Pool',
    status: 'ready',
    statusLabel: 'Sẵn sàng nhận việc ngay',
    matchLabel: 'Match Product Lead',
    matchScore: 92,
    skills: ['Figma Design Systems', 'UX Research', 'Prototyping', 'Mobile UI'],
    note: 'Portfolio chuẩn chỉ, có kinh nghiệm lead team 4 designer.',
    updatedAt: '4 ngày trước',
    category: 'design',
  },
  {
    id: 'tp-3',
    name: 'Phạm Quốc Bảo',
    title: 'Senior Fullstack / DevOps Engineer',
    experience: '4.5 năm kinh nghiệm',
    company: 'Cựu VNG Corporation',
    source: 'Lưu trữ từ đợt tuyển Q4',
    status: 'considering',
    statusLabel: 'Cân nhắc trong 1 tháng',
    matchLabel: 'Match Fullstack Core',
    matchScore: 88,
    skills: ['Next.js 14', 'Golang', 'Kubernetes', 'AWS Cloud'],
    note: 'Đang hoàn thành bàn giao dự án, sẵn sàng ký hợp đồng toàn thời gian từ tháng sau.',
    updatedAt: '1 tuần trước',
    category: 'frontend',
  },
  {
    id: 'tp-4',
    name: 'Vũ Ngọc Anh',
    title: 'AI Software Engineer',
    experience: '4 năm kinh nghiệm',
    company: 'Học viện CNBCVT',
    source: 'Giới thiệu nội bộ (Referral)',
    status: 'ready',
    statusLabel: 'Sẵn sàng',
    matchLabel: 'Match AI Engineer',
    matchScore: 85,
    skills: ['Python', 'FastAPI', 'pgvector', 'Docker'],
    note: 'Code clean, triển khai Vector DB tối ưu.',
    updatedAt: '6 ngày trước',
    category: 'ai',
  },
  {
    id: 'tp-5',
    name: 'Đặng Minh Khoa',
    title: 'Tech Lead Backend & Architecture',
    experience: '7 năm kinh nghiệm',
    company: 'Cựu Shopee E-commerce',
    source: 'Nhân tài VIP trong Pool',
    status: 'open',
    statusLabel: 'Mở cơ hội mới',
    matchLabel: 'Match Backend Lead',
    matchScore: 94,
    skills: ['Java Spring Boot', 'Distributed Systems', 'Apache Kafka', 'PostgreSQL'],
    note: 'Kiến trúc microservices quy mô triệu request, đã được Tech Lead đánh giá cao.',
    updatedAt: '1 ngày trước',
    category: 'backend',
  },
];

export interface TalentPoolSectionProps {
  applications: ApplicationItem[];
  onStatusChange: (id: string, status: typeof APPLICATION_STATUS[keyof typeof APPLICATION_STATUS]) => void;
  onRefresh: () => void;
  hasPostedJob?: boolean;
  onGoToCreateJob?: () => void;
}

export const TalentPoolSection: React.FC<TalentPoolSectionProps> = ({
  applications,
  onStatusChange,
  onRefresh,
  hasPostedJob = true,
  onGoToCreateJob,
}) => {
  const [viewMode, setViewMode] = useState<'applications' | 'pool'>('applications');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'ai' | 'frontend' | 'design' | 'backend'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ready' | 'open' | 'considering'>('all');
  const [invitedIds, setInvitedIds] = useState<Set<string>>(new Set());

  // Điều kiện mở Talent Pool AI: (1) Đã đăng bài tuyển dụng & (2) Đã đồng ý điều khoản bảo mật NTD
  const [termsAccepted, setTermsAccepted] = useState<boolean>(false);
  const [termsCheckedInModal, setTermsCheckedInModal] = useState<boolean>(false);
  const [showGateModal, setShowGateModal] = useState<boolean>(false);
  const [savingConsent, setSavingConsent] = useState<boolean>(false);
  const [gateError, setGateError] = useState<string | null>(null);
  const [recruiterTerms, setRecruiterTerms] = useState<{
    policyVersion: string;
    title: string;
    contentText: string;
    checkboxLabel: string;
    fullDocumentText?: string;
  }>({
    policyVersion: 'v1.0',
    title: 'Điều khoản Tuyển dụng, Bảo vệ Dữ liệu & Sử dụng AI dành cho Nhà tuyển dụng (v1.0)',
    contentText:
      '• Cam kết bảo mật hồ sơ ứng viên: Chỉ sử dụng hồ sơ và thông tin liên hệ ứng viên cho đúng mục đích tuyển dụng.\n' +
      '• Sử dụng AI tìm ứng viên tiềm năng: Kết quả AI chỉ mang tính tham khảo hỗ trợ.',
    checkboxLabel:
      'Tôi đại diện hợp pháp cho Nhà tuyển dụng, đã đọc, hiểu và đồng ý toàn bộ Điều khoản tuyển dụng, Chính sách bảo vệ dữ liệu và Cam kết bảo mật hồ sơ ứng viên.',
  });

  useEffect(() => {
    const user = authStorage.getUser();
    let active = true;

    const loadConsentState = async () => {
      try {
        const govRes = await fetch('/api/admin/governance', { cache: 'no-store' });
        const govJson = await govRes.json();
        const cfg = govJson?.data?.recruiterTermsConfig;
        if (active && cfg) {
          setRecruiterTerms({
            policyVersion: String(cfg.policyVersion || 'v1.0'),
            title: String(cfg.title || ''),
            contentText: String(cfg.contentText || ''),
            checkboxLabel: String(cfg.checkboxLabel || ''),
            fullDocumentText: String(cfg.fullDocumentText || ''),
          });
        }

        if (user?.email) {
          const profRes = await fetch(`/api/profile?email=${encodeURIComponent(user.email)}`, { cache: 'no-store' });
          const profJson = await profRes.json();
          const consent = profJson?.data?.recruiterTermsConsent;
          const targetVer = String(cfg?.policyVersion || 'v1.0');
          if (active) {
            setTermsAccepted(Boolean(consent?.accepted) && String(consent?.policyVersion || '') === targetVer);
          }
        }
      } catch {
        // Ignore transient errors
      }
    };

    loadConsentState();
    return () => {
      active = false;
    };
  }, []);

  const handleOpenTalentPool = () => {
    if (!hasPostedJob || !termsAccepted) {
      setGateError(null);
      setShowGateModal(true);
      return;
    }
    setViewMode('pool');
  };

  const handleConfirmTermsAndOpenPool = async () => {
    if (!hasPostedJob) {
      setGateError('Bạn cần đăng ít nhất 1 bài tuyển dụng trước khi mở Talent Pool AI.');
      return;
    }
    if (!termsCheckedInModal) {
      setGateError('Vui lòng tick xác nhận đồng ý Điều khoản bảo mật hồ sơ ứng viên.');
      return;
    }
    const user = authStorage.getUser();
    if (!user?.email) {
      setGateError('Vui lòng đăng nhập tài khoản Nhà tuyển dụng.');
      return;
    }
    setSavingConsent(true);
    setGateError(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          recruiterTermsConsent: {
            accepted: true,
            policyVersion: recruiterTerms.policyVersion || 'v1.0',
          },
        }),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        setTermsAccepted(true);
        setShowGateModal(false);
        setViewMode('pool');
      } else {
        setGateError(json?.message || 'Không thể lưu xác nhận điều khoản.');
      }
    } catch {
      setGateError('Lỗi kết nối máy chủ.');
    } finally {
      setSavingConsent(false);
    }
  };

  const filteredPool = useMemo(() => {
    return TALENT_POOL_CANDIDATES.filter((c) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.skills.some((s) => s.toLowerCase().includes(q));
      const matchCategory = categoryFilter === 'all' || c.category === categoryFilter;
      const matchStatus = statusFilter === 'all' || c.status === statusFilter;
      return matchSearch && matchCategory && matchStatus;
    });
  }, [search, categoryFilter, statusFilter]);

  const approvedCount = applications.filter((a) => a.status === 'Approved').length;
  const reviewedCount = applications.filter((a) => a.status === 'Reviewed').length;

  const handleInvite = (id: string) => {
    setInvitedIds((prev) => new Set(prev).add(id));
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-pink-100 dark:bg-rose-950/60 text-pink-700 dark:text-pink-300 text-[10px] font-bold uppercase tracking-wider">
              Talent Pipeline V3.2
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-pink-600 dark:text-pink-400">
              <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-ping" />
              Auto-Sync Active
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Quản Lý Hồ Sơ &amp; Talent Pool
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
            Duyệt đơn ứng tuyển trực tiếp từ MongoDB và quản lý kho nhân tài tiềm năng sẵn sàng tái kết nối.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-pink-50 dark:hover:bg-slate-800 transition-all shadow-xs"
          >
            <span>🔄</span>
            <span>Tải lại dữ liệu</span>
          </button>
          <button
            type="button"
            onClick={() => (viewMode === 'applications' ? handleOpenTalentPool() : setViewMode('applications'))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
          >
            <span>{viewMode === 'applications' ? '✨ Mở Talent Pool' : '📄 Xem Đơn Ứng Tuyển'}</span>
          </button>
        </div>
      </div>

      {/* AI Matchmaker Proactive Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-pink-50 via-rose-50/70 to-white dark:from-slate-900 dark:via-rose-950/30 dark:to-slate-900 border border-pink-100 dark:border-rose-900/50 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-pink-600 text-white flex items-center justify-center shrink-0 text-xl shadow-sm">
              🧠
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  AI Matchmaker: Phát hiện ứng viên phù hợp cao trong hệ thống
                </span>
                <span className="px-2 py-0.5 rounded bg-pink-100 dark:bg-rose-900/60 text-pink-700 dark:text-pink-300 font-mono text-[10px] font-bold">
                  AI Priority
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Hiện có <strong className="text-slate-900 dark:text-white">{applications.length}</strong> hồ sơ ứng tuyển thực tế và{' '}
                <strong className="text-pink-600 dark:text-pink-400">{TALENT_POOL_CANDIDATES.length}</strong> nhân tài chủ động trong Talent Pool sẵn sàng kết nối.
              </p>
            </div>
          </div>

          <div className="inline-flex p-1 rounded-full bg-white dark:bg-slate-800 border border-pink-100 dark:border-slate-700 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('applications')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                viewMode === 'applications'
                  ? 'bg-pink-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-pink-600'
              }`}
            >
              Đơn ứng tuyển ({applications.length})
            </button>
            <button
              type="button"
              onClick={handleOpenTalentPool}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'pool'
                  ? 'bg-pink-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-pink-600'
              }`}
            >
              Talent Pool ({TALENT_POOL_CANDIDATES.length})
            </button>
          </div>
        </div>
      </div>

      {/* 4 Bento Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-400">
            <span>Đơn ứng tuyển thật</span>
            <span>📥</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{applications.length}</div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">Đồng bộ MongoDB</div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-400">
            <span>Đã duyệt / Phỏng vấn</span>
            <span>✅</span>
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{approvedCount}</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{reviewedCount} hồ sơ đang xem xét</div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-400">
            <span>AI Matching TB</span>
            <span>✨</span>
          </div>
          <div className="text-2xl font-extrabold text-pink-600 dark:text-pink-400">90.8%</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Đối chiếu kỹ năng JD</div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-400">
            <span>Nhân tài trong Pool</span>
            <span>⭐</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{TALENT_POOL_CANDIDATES.length}</div>
          <div className="text-[11px] text-pink-600 dark:text-pink-400 font-semibold">Sẵn sàng tái mời</div>
        </div>
      </div>

      {/* View Mode 1: Real Applications Table */}
      {viewMode === 'applications' ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100/80 dark:border-slate-800 shadow-xs p-4 sm:p-6">
          <ApplicationTable
            applications={applications}
            onStatusChange={onStatusChange}
            onRefresh={onRefresh}
          />
        </div>
      ) : (
        /* View Mode 2: Talent Pool Cards */
        <div className="space-y-4">
          {/* Segmentation Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'all', label: 'Tất cả nhân tài' },
              { id: 'ai', label: 'Kỹ sư AI & Data' },
              { id: 'frontend', label: 'Frontend / Fullstack' },
              { id: 'design', label: 'Product & Design' },
              { id: 'backend', label: 'Backend & Cloud' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id as typeof categoryFilter)}
                className={`px-4 py-2 rounded-full text-xs font-semibold shrink-0 transition-all ${
                  categoryFilter === tab.id
                    ? 'bg-pink-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-pink-100 dark:border-slate-800 hover:bg-pink-50 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Status Filter */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên, kỹ năng (LLM, React, Python...), công ty cũ..."
              className="flex-1 px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="all">Trạng thái: Tất cả</option>
              <option value="ready">Sẵn sàng nhận việc ngay</option>
              <option value="open">Mở cơ hội mới</option>
              <option value="considering">Cân nhắc trong 1 tháng</option>
            </select>
          </div>

          {/* Candidate Cards */}
          <div className="space-y-4">
            {filteredPool.map((candidate) => {
              const isInvited = invitedIds.has(candidate.id);
              return (
                <div
                  key={candidate.id}
                  className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all space-y-4"
                >
                  <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-pink-500 to-rose-400 text-white font-bold text-base flex items-center justify-center shrink-0 shadow-sm">
                        {candidate.name.split(' ').slice(-1)[0]?.charAt(0) || 'U'}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-slate-900 dark:text-white">{candidate.name}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                            {candidate.statusLabel}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{candidate.title}</span>
                          <span>•</span>
                          <span>{candidate.experience}</span>
                          <span>•</span>
                          <span>🏢 {candidate.company}</span>
                          <span>•</span>
                          <span className="text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-rose-950/50 px-2 py-0.5 rounded font-mono text-[11px]">
                            {candidate.source}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 w-full xl:w-auto justify-between xl:justify-end">
                      <div className="flex items-center gap-2 bg-pink-50/70 dark:bg-slate-800 px-3.5 py-1.5 rounded-xl border border-pink-100 dark:border-slate-700">
                        <div className="text-right">
                          <div className="text-[10px] font-bold uppercase text-slate-400">{candidate.matchLabel}</div>
                          <div className="text-base font-extrabold text-pink-600 dark:text-pink-400">{candidate.matchScore}%</div>
                        </div>
                        <span className="text-lg">⚡</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleInvite(candidate.id)}
                        disabled={isInvited}
                        className={`px-4 py-2 rounded-full text-xs font-semibold transition-all shadow-xs ${
                          isInvited
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 cursor-default'
                            : 'bg-pink-600 hover:bg-pink-700 text-white'
                        }`}
                      >
                        {isInvited ? '✓ Đã gửi lời mời' : '✉️ Gửi lời mời phỏng vấn'}
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-slate-400 font-mono text-[11px] mr-1">Skills:</span>
                      {candidate.skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-0.5 rounded bg-pink-50/80 dark:bg-slate-800 text-pink-700 dark:text-pink-300 border border-pink-100 dark:border-slate-700 font-mono text-[11px]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                    <span className="italic text-slate-500 dark:text-slate-400 text-[12px]">
                      📝 {candidate.note} ({candidate.updatedAt})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal yêu cầu điều kiện mở Talent Pool AI */}
      {showGateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-pink-200 dark:border-slate-800 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-pink-100 dark:bg-rose-950/60 text-pink-700 dark:text-pink-300 text-[10px] font-bold uppercase mb-1">
                  AI Talent Pool · {recruiterTerms.policyVersion}
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
                  Điều kiện sử dụng AI tìm ứng viên tiềm năng
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGateModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div
                  className={`p-3.5 rounded-2xl border ${
                    hasPostedJob
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
                      : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <div className="font-bold">
                    {hasPostedJob ? '✅ 1. Đã có bài tuyển dụng' : '⚠️ 1. Chưa có bài tuyển dụng'}
                  </div>
                  <div className="text-[11px] opacity-85 mt-0.5">
                    {hasPostedJob
                      ? 'Doanh nghiệp đã đăng tin tuyển dụng hợp lệ.'
                      : 'Bắt buộc đăng ít nhất 1 tin tuyển dụng để AI đối chiếu ứng viên.'}
                  </div>
                </div>

                <div
                  className={`p-3.5 rounded-2xl border ${
                    termsAccepted
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
                      : 'bg-pink-50 dark:bg-rose-950/30 border-pink-200 dark:border-rose-800/60 text-pink-800 dark:text-pink-300'
                  }`}
                >
                  <div className="font-bold">
                    {termsAccepted ? '✅ 2. Đã đồng ý điều khoản bảo mật' : '🔒 2. Chưa đồng ý điều khoản bảo mật'}
                  </div>
                  <div className="text-[11px] opacity-85 mt-0.5">
                    {termsAccepted
                      ? 'Đã xác nhận cam kết bảo mật hồ sơ ứng viên.'
                      : 'Cần đọc và đồng ý điều khoản bảo mật hồ sơ ứng viên.'}
                  </div>
                </div>
              </div>

              {!hasPostedJob && onGoToCreateJob && (
                <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                    Bạn cần đăng ít nhất 1 bài tuyển dụng trước khi mở Talent Pool AI.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowGateModal(false);
                      onGoToCreateJob();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                  >
                    📝 Đăng bài tuyển dụng ngay
                  </button>
                </div>
              )}

              {!termsAccepted && (
                <>
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-gray-900 dark:text-white">
                      {recruiterTerms.title}
                    </div>
                    <div className="max-h-56 overflow-y-auto rounded-2xl bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 p-4 text-xs text-gray-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {recruiterTerms.fullDocumentText?.trim()
                        ? recruiterTerms.fullDocumentText
                        : recruiterTerms.contentText}
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-pink-50/60 dark:bg-rose-950/20 border border-pink-200/80 dark:border-rose-900/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={termsCheckedInModal}
                      onChange={(e) => setTermsCheckedInModal(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-pink-600 shrink-0 cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-gray-800 dark:text-slate-200 leading-relaxed">
                      {recruiterTerms.checkboxLabel}
                    </span>
                  </label>
                </>
              )}

              {gateError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400">{gateError}</p>
              )}
            </div>

            <div className="px-6 py-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-3 bg-gray-50/70 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setShowGateModal(false)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
              {!termsAccepted && (
                <button
                  type="button"
                  disabled={!hasPostedJob || !termsCheckedInModal || savingConsent}
                  onClick={handleConfirmTermsAndOpenPool}
                  className="px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {savingConsent ? 'Đang xác nhận...' : '✨ Xác nhận & Mở Talent Pool'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
