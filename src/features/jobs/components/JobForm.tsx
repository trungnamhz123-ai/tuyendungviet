'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { EMPLOYMENT_TYPES } from '@/lib/constants/employment';
import { validateJobForm, JobFormData } from '@/lib/validators/job.validator';
import {
  RECRUITER_PACKAGES,
  RECRUITER_PACKAGE_LIST,
  RecruiterPackageId,
  calculateJobRankingScore,
  getUpsellSuggestion,
} from '@/lib/recruiter/packages';
import { useJobs } from '../hooks/useJobs';

interface QuickJobTemplate {
  name: string;
  badge: string;
  icon: string;
  data: Partial<JobFormData>;
}

const QUICK_TEMPLATES: QuickJobTemplate[] = [
  {
    name: 'Fullstack Tech Lead (AI & Next.js)',
    badge: 'Hot Tech',
    icon: '⚡',
    data: {
      title: 'Fullstack Tech Lead (Next.js 14, Node.js & AI Matching)',
      location: 'Hà Nội',
      salary: '55000000',
      employmentType: 'Full-time',
      description:
        '- Chịu trách nhiệm thiết kế kiến trúc phần mềm và định hướng kỹ thuật cho toàn bộ nền tảng tuyển dụng.\n- Trực tiếp xây dựng các core module ứng dụng Next.js App Router, Microservices và Vector DB.\n- Tích hợp mô hình AI LLM phân tích CV và matching ứng viên theo thời gian thực.\n- Dẫn dắt, code review và đào tạo đội ngũ kỹ sư 10+ thành viên.',
      requirements:
        '- Tối thiểu 5 năm kinh nghiệm lập trình Fullstack với TypeScript, React/Next.js và Node.js/Go.\n- Có kinh nghiệm thiết kế hệ thống chịu tải cao, Docker/Kubernetes và Cloud AWS/GCP.\n- Ưu tiên ứng viên có kiến thức về AI/ML, OpenAI API hoặc Embedding Search.',
      benefits:
        '- Thu nhập cạnh tranh từ 50 - 65 triệu VNĐ/tháng + Thưởng cổ phần ESOP.\n- Thưởng hiệu quả dự án hàng quý + Tháng lương thứ 13 & 14.\n- Làm việc hybrid linh hoạt, cung cấp Macbook Pro M3 Max.\n- Gói bảo hiểm sức khỏe VIP toàn diện.',
      isUrgent: true,
      isImmediate: true,
    },
  },
  {
    name: 'Senior Frontend Engineer (React)',
    badge: 'Frontend',
    icon: '🎨',
    data: {
      title: 'Senior Frontend Engineer (React, Next.js & Tailwind CSS)',
      location: 'Hồ Chí Minh',
      salary: '38000000',
      employmentType: 'Full-time',
      description:
        '- Xây dựng giao diện Web App hiện đại, mượt mà và tối ưu hóa SEO cho hàng triệu người dùng.\n- Phối hợp chặt chẽ với UI/UX Designer để hiện thực hóa các tương tác vi mô cao cấp.\n- Tối ưu hóa Web Vitals, giảm thiểu First Contentful Paint và tối ưu bundle size.',
      requirements:
        '- Từ 3+ năm kinh nghiệm phát triển Frontend chuyên sâu với React, Next.js và TypeScript.\n- Thành thạo Tailwind CSS, State Management (Zustand/Redux Toolkit) và React Query.\n- Viết unit test, e2e test với Jest và Playwright.',
      benefits:
        '- Mức lương hấp dẫn 35 - 45 triệu VNĐ/tháng (Gross) + Thưởng KPI năm.\n- Xét tăng lương định kỳ 2 lần/năm.\n- 15 ngày phép năm có hưởng lương.',
      isUrgent: true,
      isImmediate: false,
    },
  },
  {
    name: 'Senior AI / LLM Application Engineer',
    badge: 'AI / LLM',
    icon: '🤖',
    data: {
      title: 'Senior AI / LLM Application Engineer',
      location: 'Hà Nội',
      salary: '48000000',
      employmentType: 'Full-time',
      description:
        '• Tham gia thiết kế kiến trúc và triển khai các mô hình AI/LLM cốt lõi (RAG pipeline, Fine-tuning) vào các sản phẩm tuyển dụng thông minh.\n• Tối ưu độ trễ inference và chi phí vận hành token trên hạ tầng GPU Kubernetes.\n• Phối hợp với đội ngũ Backend và Data Engineers chuẩn hóa pipeline vector hóa dữ liệu.',
      requirements:
        '• Thành thạo Python 3.11+, PyTorch, LangChain / LlamaIndex và FastAPI.\n• Kinh nghiệm triển khai Vector Database (Milvus / Qdrant) và Docker / Kubernetes.\n• Có tư duy sản phẩm tốt, chủ động nghiên cứu công nghệ AI mới.',
      benefits:
        '• Thưởng tháng 13 & Performance Bonus.\n• Bảo hiểm sức khỏe PVI cao cấp.\n• Cấp Macbook Pro M3 Max + Màn hình 4K.\n• Làm việc Hybrid linh hoạt.',
      isUrgent: true,
      isImmediate: true,
    },
  },
];

const PERK_PILLS = [
  'Thưởng tháng 13 & Performance Bonus',
  'Bảo hiểm sức khỏe PVI cao cấp',
  'Cấp Macbook Pro M3 Max + Màn hình 4K',
  'Làm việc Hybrid linh hoạt',
  'Du lịch Company Trip 5 sao hằng năm',
  'Tài trợ thi chứng chỉ AWS / GCP',
];

const ATS_CHIPS = ['Senior AI Engineer', 'Fullstack Tech Lead', 'Senior Frontend React', 'Backend Go / Node.js'];

export interface JobFormProps {
  onSuccess?: () => void;
}

export const JobForm: React.FC<JobFormProps> = ({ onSuccess }) => {
  const router = useRouter();
  const { createJob, isSubmitting } = useJobs();

  const defaultDeadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const initialFormState: JobFormData = {
    title: '',
    location: 'Hà Nội',
    salary: '',
    employmentType: 'Full-time',
    description: '',
    requirements: '',
    benefits: '',
    deadline: defaultDeadline,
    isUrgent: false,
    isImmediate: false,
  };

  const [formData, setFormData] = useState<JobFormData>(initialFormState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [appliedTemplateName, setAppliedTemplateName] = useState<string | null>(null);
  const [jdTab, setJdTab] = useState<'description' | 'requirements' | 'benefits'>('description');
  const [aiKeywords, setAiKeywords] = useState('React, Next.js, TypeScript, Node.js, 3+ năm kinh nghiệm');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<RecruiterPackageId>('VIP_TRIAL_7D');

  const activePackage = RECRUITER_PACKAGES[selectedPackageId];
  const upsellSuggestion = useMemo(
    () =>
      getUpsellSuggestion(selectedPackageId, {
        daysUsed: 5,
        lockedHighMatchCandidates: selectedPackageId === 'STD_TRIAL_7D' ? 2 : 0,
        lowApplicantsInCompetitiveRole: selectedPackageId === 'STD_MONTHLY_30D',
      }),
    [selectedPackageId]
  );

  const applyTemplate = (template: QuickJobTemplate) => {
    setFormData((prev) => ({
      ...prev,
      ...template.data,
      deadline: prev.deadline || defaultDeadline,
    }));
    setAppliedTemplateName(template.name);
    setErrors({});
  };

  const handleResetForm = () => {
    setFormData(initialFormState);
    setAppliedTemplateName(null);
    setErrors({});
  };

  const handleChange = (field: keyof JobFormData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const togglePerk = (perk: string) => {
    const current = formData.benefits || '';
    if (current.includes(perk)) {
      const updated = current
        .split('\n')
        .filter((line) => !line.includes(perk))
        .join('\n')
        .trim();
      handleChange('benefits', updated);
    } else {
      const prefix = current.trim() ? `${current.trim()}\n` : '';
      handleChange('benefits', `${prefix}• ${perk}`);
    }
  };

  const handleGenerateAiJd = () => {
    setAiGenerating(true);
    setTimeout(() => {
      const kw = aiKeywords.trim() || 'TypeScript, React, Node.js, Cloud';
      const titleText = (formData.title || '').trim() || 'Kỹ sư Phần mềm Chuyên sâu';
      handleChange(
        'description',
        `• Tham gia thiết kế kiến trúc, phát triển và tối ưu các tính năng cốt lõi cho vị trí ${titleText}.\n• Ứng dụng trực tiếp các công nghệ: ${kw}.\n• Phối hợp chặt chẽ cùng Product Manager và Tech Lead theo quy trình Agile/Scrum để đảm bảo hiệu năng và bảo mật hệ thống.`
      );
      if (!formData.requirements?.trim()) {
        handleChange(
          'requirements',
          `• Có kinh nghiệm thực chiến với ${kw}.\n• Tư duy giải quyết vấn đề tốt, chủ động trong công việc và kỹ năng làm việc nhóm hiệu quả.\n• Ưu tiên ứng viên từng tham gia vận hành hệ thống lớn hoặc có sản phẩm thực tế.`
        );
      }
      setAiGenerating(false);
    }, 550);
  };

  // Live Job Attractiveness Score (0 - 100)
  const qualityScore = useMemo(() => {
    let score = 20;
    if ((formData.title || '').trim().length >= 6) score += 20;
    if (Number(formData.salary) > 0) score += 20;
    if ((formData.description || '').trim().length >= 40) score += 20;
    if ((formData.requirements || '').trim().length >= 25) score += 10;
    if ((formData.benefits || '').trim().length >= 15) score += 10;
    return Math.min(100, score);
  }, [formData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);

    const validationErrors = validateJobForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const res = await createJob({
      title: formData.title || '',
      location: formData.location || '',
      employmentType: formData.employmentType || 'Full-time',
      salary: Number(formData.salary),
      description: formData.description || '',
      requirements: formData.requirements || '',
      benefits: formData.benefits || '',
      deadline: formData.deadline || '',
      isUrgent: formData.isUrgent,
      isImmediate: formData.isImmediate,
    });

    if (res.success) {
      setSuccessMessage('🎉 Đăng tin tuyển dụng thành công! Đang chuyển hướng về trang quản lý...');
      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        } else {
          router.push('/tuyen-dung?tab=jobs');
        }
      }, 1200);
    } else {
      setErrors({ form: res.message });
    }
  };

  return (
    <div className="space-y-6">
      {/* ── PAGE HEADER & QUICK TEMPLATES ── */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Tạo Tin Tuyển Dụng Mới
            </h2>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-100 dark:bg-rose-950/60 text-pink-700 dark:text-pink-300 text-[11px] font-bold uppercase tracking-wider border border-pink-200/70 dark:border-rose-900">
              ✨ AI Assisted Posting
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Đăng tải vị trí công việc, sử dụng AI gợi ý mô tả chuẩn SEO công nghệ và tiếp cận ứng viên tiềm năng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {QUICK_TEMPLATES.map((tmpl) => (
            <button
              key={tmpl.name}
              type="button"
              onClick={() => applyTemplate(tmpl)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                appliedTemplateName === tmpl.name
                  ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-pink-100 dark:border-slate-700 hover:border-pink-300'
              }`}
            >
              <span>{tmpl.icon}</span>
              <span>Mẫu {tmpl.badge}</span>
            </button>
          ))}
          {appliedTemplateName && (
            <button
              type="button"
              onClick={handleResetForm}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
            >
              🔄 Làm mới
            </button>
          )}
        </div>
      </div>

      {errors.form && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          ⚠️ {errors.form}
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
          {successMessage}
        </div>
      )}

      {/* ── MAIN 2-COLUMN LAYOUT (8 / 4) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form (8 Cols) */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 flex flex-col gap-6">
          {/* Card 1: Thông tin cơ bản vị trí */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100/80 dark:border-slate-800 shadow-xs p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-pink-50 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-pink-100/70 dark:bg-rose-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center text-lg">
                  🪪
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">1. Thông tin cơ bản vị trí</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Xác định chức danh, hình thức và địa điểm làm việc</p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                Bắt buộc
              </span>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Chức danh công việc <span className="text-pink-600">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                placeholder="VD: Senior Frontend Architect, Data Engineer Lead, Tech Lead..."
                className="w-full px-4 py-3 rounded-xl bg-slate-50/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 transition"
              />
              {errors.title && <p className="text-xs text-rose-500 font-medium">{errors.title}</p>}

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">Gợi ý nhanh:</span>
                {ATS_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleChange('title', chip)}
                    className="px-2.5 py-1 rounded-md bg-pink-50 dark:bg-slate-800 hover:bg-pink-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-mono transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Hình thức làm việc
                </label>
                <select
                  value={formData.employmentType}
                  onChange={(e) => handleChange('employmentType', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                >
                  {EMPLOYMENT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Địa điểm làm việc <span className="text-pink-600">*</span>
                </label>
                <select
                  value={formData.location}
                  onChange={(e) => handleChange('location', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                >
                  <option value="Hà Nội">Hà Nội</option>
                  <option value="Hồ Chí Minh">TP. Hồ Chí Minh</option>
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Cần Thơ">Cần Thơ</option>
                  <option value="Remote">Remote (Từ xa)</option>
                </select>
                {errors.location && <p className="text-xs text-rose-500 mt-1">{errors.location}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Hạn chót nhận hồ sơ
                </label>
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => handleChange('deadline', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Chế độ đãi ngộ & Mức lương */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100/80 dark:border-slate-800 shadow-xs p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-pink-50 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100/80 dark:bg-rose-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center text-lg">
                  💰
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">2. Chế độ đãi ngộ &amp; Mức lương</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Minh bạch đãi ngộ giúp tăng 40% tỷ lệ kỹ sư gửi hồ sơ</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">
                +40% Ứng tuyển
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Mức lương dự kiến (VNĐ/tháng) <span className="text-pink-600">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="1000000"
                    value={formData.salary}
                    onChange={(e) => handleChange('salary', e.target.value)}
                    placeholder="VD: 35000000"
                    className="w-full px-4 py-2.5 pr-14 rounded-xl bg-slate-50/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs font-mono text-slate-400">VNĐ</span>
                </div>
                {errors.salary && <p className="text-xs text-rose-500 mt-1">{errors.salary}</p>}
              </div>

              <div className="flex flex-col gap-2 pt-1 sm:pt-6">
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.isUrgent)}
                    onChange={(e) => handleChange('isUrgent', e.target.checked)}
                    className="w-4 h-4 rounded accent-pink-600 cursor-pointer"
                  />
                  <span>🔥 Gắn nhãn Tuyển Gấp (Hiển thị ưu tiên)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.isImmediate)}
                    onChange={(e) => handleChange('isImmediate', e.target.checked)}
                    className="w-4 h-4 rounded accent-pink-600 cursor-pointer"
                  />
                  <span>⚡ Cần nhận việc ngay</span>
                </label>
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Chọn nhanh phúc lợi nổi bật:
              </span>
              <div className="flex flex-wrap gap-2">
                {PERK_PILLS.map((perk) => {
                  const selected = (formData.benefits || '').includes(perk);
                  return (
                    <button
                      key={perk}
                      type="button"
                      onClick={() => togglePerk(perk)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1.5 ${
                        selected
                          ? 'bg-pink-100 dark:bg-rose-950/70 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-rose-800 shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span>{selected ? '✓' : '+'}</span>
                      <span>{perk}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Card 3: Mô tả công việc & Trợ lý AI viết JD */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100/80 dark:border-slate-800 shadow-xs p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-pink-50 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-pink-600 text-white flex items-center justify-center text-lg">
                  📝
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">3. Mô tả công việc (JD) &amp; Kỹ năng yêu cầu</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Chi tiết vai trò, trách nhiệm và yêu cầu ứng viên</p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Chuẩn Tech Talent</span>
            </div>

            {/* Trợ lý AI viết JD */}
            <div className="p-4 rounded-xl bg-pink-50/70 dark:bg-rose-950/30 border border-pink-100 dark:border-rose-900/50 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>✨</span> Trợ lý AI viết JD tự động theo từ khóa
                </span>
                <span className="text-[10px] font-mono font-semibold text-pink-700 dark:text-pink-300 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-pink-100 dark:border-slate-700">
                  AI Optimized
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={aiKeywords}
                  onChange={(e) => setAiKeywords(e.target.value)}
                  placeholder="VD: Next.js, TypeScript, AWS, 3+ năm kinh nghiệm..."
                  className="flex-1 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-pink-200/70 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
                <button
                  type="button"
                  onClick={handleGenerateAiJd}
                  disabled={aiGenerating}
                  className="px-4 py-2 rounded-lg bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition-all shrink-0"
                >
                  {aiGenerating ? '⏳ Đang tạo...' : '⚡ Tạo JD với AI'}
                </button>
              </div>
            </div>

            {/* Tabs JD Structure */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="flex items-center bg-slate-50 dark:bg-slate-800/80 px-2 pt-2 gap-1.5 border-b border-slate-200 dark:border-slate-700 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setJdTab('description')}
                  className={`px-3.5 py-2 rounded-t-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    jdTab === 'description'
                      ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                  }`}
                >
                  1. Trách nhiệm công việc *
                </button>
                <button
                  type="button"
                  onClick={() => setJdTab('requirements')}
                  className={`px-3.5 py-2 rounded-t-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    jdTab === 'requirements'
                      ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                  }`}
                >
                  2. Yêu cầu chuyên môn *
                </button>
                <button
                  type="button"
                  onClick={() => setJdTab('benefits')}
                  className={`px-3.5 py-2 rounded-t-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    jdTab === 'benefits'
                      ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                  }`}
                >
                  3. Quyền lợi chi tiết
                </button>
              </div>

              {jdTab === 'description' && (
                <textarea
                  rows={6}
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  placeholder="Mô tả chi tiết công việc, trách nhiệm chính hoặc bấm 'Tạo JD với AI' ở trên..."
                  className="w-full p-4 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm focus:outline-none resize-y leading-relaxed"
                />
              )}

              {jdTab === 'requirements' && (
                <textarea
                  rows={6}
                  value={formData.requirements}
                  onChange={(e) => handleChange('requirements', e.target.value)}
                  placeholder="Nêu rõ kỹ năng công nghệ, số năm kinh nghiệm, bằng cấp yêu cầu..."
                  className="w-full p-4 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm focus:outline-none resize-y leading-relaxed"
                />
              )}

              {jdTab === 'benefits' && (
                <textarea
                  rows={6}
                  value={formData.benefits}
                  onChange={(e) => handleChange('benefits', e.target.value)}
                  placeholder="Nhập chi tiết phúc lợi, thưởng, bảo hiểm, thiết bị làm việc..."
                  className="w-full p-4 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm focus:outline-none resize-y leading-relaxed"
                />
              )}
            </div>
            {(errors.description || errors.requirements) && (
              <p className="text-xs text-rose-500 font-medium">
                {errors.description || errors.requirements}
              </p>
            )}

            {/* Submit Bar */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                🛡️ Bài đăng tuân thủ Quy chuẩn nội dung Tuyển Dụng Việt
              </span>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => router.push('/tuyen-dung?tab=jobs')}
                  className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-pink-500/25 transition-all"
                >
                  {isSubmitting ? '⏳ Đang xuất bản...' : '🚀 Lưu & Đăng tuyển'}
                </button>
              </div>
            </div>
          </section>
        </form>

        {/* Right Sidebar (4 Cols) */}
        <aside className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-24">
          {/* Card 1: Điểm Sức Hút Bài Đăng */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100/80 dark:border-slate-800 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>⚡</span> Điểm Sức Hút Bài Đăng
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold uppercase">
                {qualityScore >= 80 ? 'Rất tốt' : qualityScore >= 50 ? 'Khá' : 'Cần bổ sung'}
              </span>
            </div>

            <div className="flex items-center gap-4 p-3.5 rounded-xl bg-pink-50/60 dark:bg-slate-800/70">
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-pink-100 dark:text-slate-700"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                  />
                  <path
                    className="text-pink-600 dark:text-pink-400"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray={`${qualityScore}, 100`}
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-base font-bold text-slate-900 dark:text-white leading-none">{qualityScore}</span>
                  <span className="text-[9px] font-mono text-slate-400">/100</span>
                </div>
              </div>
              <div className="text-xs">
                <p className="font-semibold text-slate-800 dark:text-white">Khả năng tiếp cận AI</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  Điền đầy đủ lương, mô tả và yêu cầu giúp tin lọt Top đề xuất ứng viên.
                </p>
              </div>
            </div>

            <ul className="space-y-2 text-xs">
              <li className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span>{Number(formData.salary) > 0 ? '✅' : '⬜'} Khoảng lương rõ ràng</span>
                <span className="font-mono text-[11px] text-emerald-600 font-semibold">+20đ</span>
              </li>
              <li className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span>{(formData.description || '').length >= 40 ? '✅' : '⬜'} Mô tả công việc chi tiết</span>
                <span className="font-mono text-[11px] text-emerald-600 font-semibold">+20đ</span>
              </li>
              <li className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span>{(formData.benefits || '').length >= 15 ? '✅' : '⬜'} Phúc lợi hấp dẫn</span>
                <span className="font-mono text-[11px] text-emerald-600 font-semibold">+10đ</span>
              </li>
            </ul>
          </div>

          {/* Card 2: Gói hiển thị kích hoạt & Điều phối AI */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100/80 dark:border-slate-800 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-pink-600 dark:text-pink-400">
                Gói hiển thị kích hoạt
              </span>
              <span className="px-2 py-0.5 rounded bg-pink-100 dark:bg-rose-950/60 text-pink-700 dark:text-pink-300 font-mono text-[10px] font-semibold">
                {activePackage.badgeLabel} • {activePackage.priorityWeight}x
              </span>
            </div>

            {/* Chọn nhanh 4 gói */}
            <div className="grid grid-cols-2 gap-1.5">
              {RECRUITER_PACKAGE_LIST.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPackageId(pkg.id)}
                  className={`px-2.5 py-2 rounded-xl text-left border transition-all ${
                    selectedPackageId === pkg.id
                      ? 'bg-pink-600 text-white border-pink-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-pink-300'
                  }`}
                >
                  <div className="text-[10px] font-bold truncate">{pkg.name}</div>
                  <div className={`text-[10px] font-mono ${selectedPackageId === pkg.id ? 'text-pink-100' : 'text-slate-400'}`}>
                    {(pkg.priceVnd / 1000).toLocaleString('vi-VN')}k • {pkg.priorityWeight}x
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <div className="w-10 h-10 rounded-xl bg-pink-600 text-white flex items-center justify-center text-lg shrink-0">
                {activePackage.tier === 'VIP' ? '⭐' : '📦'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{activePackage.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activePackage.maxActiveJobs === null ? 'Không giới hạn tin' : `Tối đa ${activePackage.maxActiveJobs} tin`} • Đẩy top {activePackage.pushTopPerDay} lần/ngày
                </p>
              </div>
            </div>

            <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
              {activePackage.highlights.map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <span className="text-pink-500 font-bold">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {activePackage.requiresVerifiedBusiness && (
              <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-900/60">
                🛡️ Yêu cầu doanh nghiệp đã xác thực eKYC/MST.
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Giá gói hiện tại:</span>
                <span className="font-bold text-pink-600 dark:text-pink-400">{activePackage.priceLabel}</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Điểm xếp hạng mẫu (AI 85%):</span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                  {calculateJobRankingScore(85, selectedPackageId).finalScore} điểm
                </span>
              </div>
            </div>

            {upsellSuggestion && (
              <div className="p-3 rounded-xl bg-pink-50/80 dark:bg-rose-950/40 border border-pink-200/70 dark:border-rose-900/60 space-y-1.5">
                <div className="text-[11px] font-bold text-pink-700 dark:text-pink-300">
                  💡 {upsellSuggestion.title}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  {upsellSuggestion.message}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-bold text-pink-600 dark:text-pink-400">
                    Chỉ đóng thêm: {upsellSuggestion.payableLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPackageId(upsellSuggestion.targetPackageId)}
                    className="px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-bold transition-colors"
                  >
                    Áp dụng gói này
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
