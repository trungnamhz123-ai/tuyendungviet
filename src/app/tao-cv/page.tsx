'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authStorage } from '@/core/storage/auth.storage';
import { cvStorage, StoredCvData } from '@/lib/ai/cvStorage';
import { ThemeToggle, BrandLogo, NotificationBell } from '@/components/common';
import { PublicNavLinks } from '@/components/layout/PublicNavLinks';
import { UserAccountMenu } from '@/components/layout/UserAccountMenu';
import { User } from '@/types/common';

interface ExperienceEntry {
  id: string;
  role: string;
  company: string;
  period: string;
  bullets: string;
  stack: string;
}

type AccentTheme = 'pink' | 'emerald' | 'indigo';

const ACCENT_STYLES: Record<AccentTheme, { bar: string; text: string; bgSoft: string; label: string }> = {
  pink: {
    bar: 'from-[#b10e6b] via-[#d23284] to-[#ffa6b1]',
    text: 'text-[#b10e6b]',
    bgSoft: 'bg-pink-50 text-[#b10e6b]',
    label: 'Hồng Phấn Hiện Đại',
  },
  emerald: {
    bar: 'from-emerald-600 via-teal-500 to-emerald-300',
    text: 'text-emerald-700',
    bgSoft: 'bg-emerald-50 text-emerald-700',
    label: 'Xanh Ngọc Chuyên Nghiệp',
  },
  indigo: {
    bar: 'from-indigo-600 via-violet-500 to-indigo-300',
    text: 'text-indigo-700',
    bgSoft: 'bg-indigo-50 text-indigo-700',
    label: 'Tím Công Nghệ',
  },
};

export default function TaoCvPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [editorTab, setEditorTab] = useState<'content' | 'style' | 'ai'>('content');
  const [lang, setLang] = useState<'VI' | 'EN'>('VI');
  const [accent, setAccent] = useState<AccentTheme>('pink');
  const [zoom, setZoom] = useState(1);
  const [showAiCard, setShowAiCard] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  // CV Form Data
  const [cvTitle, setCvTitle] = useState('CV Tuyển Dụng Việt Online - AI Template');
  const [fullName, setFullName] = useState('NGUYỄN VĂN AN');
  const [jobTitle, setJobTitle] = useState('Senior Fullstack / Frontend Engineer');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('(+84) 988 123 456');
  const [location, setLocation] = useState('Hà Nội, Việt Nam');
  const [portfolio, setPortfolio] = useState('github.com/ungvien-dev');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [summary, setSummary] = useState(
    'Kỹ sư phần mềm với kinh nghiệm xây dựng ứng dụng web hiện đại bằng React, Next.js, TypeScript và Node.js. Tối ưu hiệu năng Core Web Vitals, thiết kế UI/UX chuẩn Design System và tích hợp AI vào sản phẩm thực tế.'
  );

  const [experiences, setExperiences] = useState<ExperienceEntry[]>([
    {
      id: 'exp-1',
      role: 'Senior Frontend Engineer',
      company: 'TechCorp Vietnam',
      period: '03/2022 - Hiện tại',
      bullets:
        'Chủ trì kiến trúc Next.js App Router, giúp cải thiện tốc độ tải trang 42% (FCP từ 2.4s xuống 1.1s).\nThiết kế & bảo trì Design System phục vụ hơn 6 sản phẩm web.',
      stack: 'React, Next.js, TypeScript, Tailwind CSS',
    },
    {
      id: 'exp-2',
      role: 'Frontend Developer',
      company: 'VNG Corporation',
      period: '06/2020 - 02/2022',
      bullets: 'Phát triển các module giao diện thanh toán trực tuyến với độ ổn định 99.98%.',
      stack: 'React, Redux Toolkit, Node.js',
    },
  ]);

  const [skills, setSkills] = useState<string[]>([
    'ReactJS',
    'TypeScript',
    'Next.js',
    'Tailwind CSS',
    'Node.js',
    'Docker & CI/CD',
  ]);
  const [newSkill, setNewSkill] = useState('');

  const [school, setSchool] = useState('Đại học Bách Khoa Hà Nội (HUST)');
  const [degree, setDegree] = useState('Cử nhân Kỹ thuật - Khoa học Máy tính (GPA: 3.6/4.0)');
  const [eduPeriod, setEduPeriod] = useState('2018 - 2022');
  const [certification, setCertification] = useState('AWS Certified Developer – Associate (2024)');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3000);
  };

  useEffect(() => {
    const currentUser = authStorage.getUser();
    setUser(currentUser);
    const savedAvatar = localStorage.getItem('candidate_avatar_url');
    if (savedAvatar) setAvatarUrl(savedAvatar);

    if (currentUser) {
      setEmail(currentUser.email);
      const profile = cvStorage.getProfile(currentUser.email);
      if (profile) {
        if (profile.fullName) setFullName(profile.fullName);
        if (profile.title) setJobTitle(profile.title);
        if (profile.phone) setPhone(profile.phone);
        if (profile.location) setLocation(profile.location);
        if (profile.bio) setSummary(profile.bio);
        if (profile.skills) {
          const parsed = profile.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          if (parsed.length > 0) setSkills(parsed);
        }
        if (profile.education) setSchool(profile.education);
      }
    }
  }, []);

  const atsScore = useMemo(() => {
    let score = 55;
    if (fullName.trim()) score += 5;
    if (jobTitle.trim()) score += 5;
    if (summary.trim().length > 60) score += 10;
    if (experiences.length >= 1) score += 10;
    if (skills.length >= 4) score += 10;
    if (school.trim()) score += 5;
    return Math.min(100, score);
  }, [fullName, jobTitle, summary, experiences.length, skills.length, school]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const url = ev.target?.result as string;
      setAvatarUrl(url);
      localStorage.setItem('candidate_avatar_url', url);
    };
    reader.readAsDataURL(file);
  };

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed || skills.includes(trimmed)) return;
    setSkills((prev) => [...prev, trimmed]);
    setNewSkill('');
  };

  const handleAddExperience = () => {
    setExperiences((prev) => [
      ...prev,
      {
        id: `exp-${Date.now()}`,
        role: 'Vị trí mới',
        company: 'Tên công ty',
        period: '2024 - Hiện tại',
        bullets: 'Mô tả thành tích và kết quả đạt được (kèm số liệu %)...',
        stack: 'React, TypeScript',
      },
    ]);
  };

  const handleUpdateExperience = (id: string, field: keyof ExperienceEntry, value: string) => {
    setExperiences((prev) => prev.map((exp) => (exp.id === id ? { ...exp, [field]: value } : exp)));
  };

  const handleDeleteExperience = (id: string) => {
    setExperiences((prev) => prev.filter((exp) => exp.id !== id));
  };

  const handleAiRewriteSummary = () => {
    setSummary(
      `${jobTitle} với kinh nghiệm thực chiến trong phát triển hệ thống web hiệu năng cao (${skills.slice(0, 4).join(', ')}). Đã tối ưu 42% tốc độ tải trang, chuẩn hóa Design System và phối hợp hiệu quả trong quy trình Agile/Scrum để tạo ra sản phẩm chất lượng cao.`
    );
    showToast('AI đã viết lại phần tóm tắt chuyên môn chuẩn ATS!');
  };

  const handleSaveToProfile = () => {
    const currentUser = user || authStorage.getUser();
    if (!currentUser) {
      router.push('/login?from=/tao-cv');
      return;
    }

    const extractedText = [
      fullName,
      jobTitle,
      email || currentUser.email,
      phone,
      location,
      `Tóm tắt: ${summary}`,
      `Kỹ năng: ${skills.join(', ')}`,
      ...experiences.map((e) => `${e.role} tại ${e.company} (${e.period}): ${e.bullets} | Stack: ${e.stack}`),
      `Học vấn: ${school} - ${degree} (${eduPeriod})`,
      `Chứng chỉ: ${certification}`,
    ].join('\n');

    const safeFileName = `${cvTitle.replace(/[^a-zA-Z0-9À-ỹ\s-_]/g, '').trim() || 'CV_AI_Builder'}.pdf`;
    const newCv: StoredCvData = {
      name: safeFileName,
      size: `${Math.max(12, Math.round(extractedText.length / 25))} KB`,
      uploadedAt: new Date().toLocaleDateString('vi-VN'),
      extractedText,
      mimeType: 'application/pdf',
    };

    cvStorage.saveCvToDb(newCv, currentUser.email);
    cvStorage.saveProfileToDb(
      {
        fullName,
        phone,
        title: jobTitle,
        location,
        bio: summary,
        skills: skills.join(', '),
        experience: experiences.map((e) => `${e.period} • ${e.role} tại ${e.company}`).join('\n'),
        education: `${school} • ${degree}`,
      },
      currentUser.email
    );

    showToast('Đã lưu CV Online vào Hồ sơ & đồng bộ với hệ thống AI!');
  };

  const currentAccent = ACCENT_STYLES[accent];
  const shareUrl = `https://tuyendungviet.vn/cv/${(fullName || 'ung-vien').toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <div className="min-h-screen bg-[#f9f9ff] dark:bg-slate-950 font-sans text-gray-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* ── HEADER ── */}
      <header className="sticky top-0 z-50 bg-white/85 dark:bg-slate-900/90 backdrop-blur-xl shadow-xs border-b border-pink-100/60 dark:border-slate-800 print:hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 md:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 lg:gap-8 min-w-0">
            <BrandLogo variant="candidate" subtitle="Cổng Ứng Viên" />
            <PublicNavLinks />
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle showLabel={false} />
            <NotificationBell />
            <UserAccountMenu
              loginRedirectPath="/tao-cv"
              userOverride={user}
              onLogoutComplete={() => setUser(null)}
            />
          </div>
        </div>
      </header>

      {/* ── SUB-HEADER ACTION BAR ── */}
      <section className="sticky top-16 md:top-20 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-sm border-b border-pink-100/50 dark:border-slate-800 print:hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 text-gray-600 dark:text-slate-300 hover:text-[#b10e6b] py-1 px-2.5 rounded-lg hover:bg-pink-50 dark:hover:bg-slate-800 text-xs font-semibold shrink-0"
            >
              <span>←</span>
              <span className="hidden sm:inline">Hồ Sơ &amp; Quản lý CV</span>
            </Link>
            <div className="h-5 w-px bg-pink-100 dark:bg-slate-700 hidden sm:block" />
            <div className="min-w-0">
              <input
                type="text"
                value={cvTitle}
                onChange={(e) => setCvTitle(e.target.value)}
                className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white bg-transparent border-0 p-0 focus:ring-0 truncate w-56 sm:w-80"
              />
              <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Sẵn sàng chỉnh sửa
                </span>
                <span>•</span>
                <span className="bg-pink-50 dark:bg-pink-950/60 px-2 py-0.5 rounded-full font-bold text-[#b10e6b] dark:text-pink-300">
                  ⚡ Điểm ATS: {atsScore}/100
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {/* Language Switcher */}
            <div className="inline-flex items-center bg-pink-50 dark:bg-slate-800 p-1 rounded-full">
              {(['VI', 'EN'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all ${
                    lang === l ? 'bg-white dark:bg-slate-900 text-[#b10e6b] shadow-xs' : 'text-gray-500'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleAiRewriteSummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-100 dark:bg-pink-950/60 hover:bg-pink-200 text-[#8c0053] dark:text-pink-300 text-xs font-semibold transition-all"
            >
              <span>✨</span>
              <span className="hidden lg:inline">Gợi ý AI viết lại</span>
            </button>

            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-50 dark:bg-slate-800 hover:bg-pink-100 text-gray-700 dark:text-slate-200 text-xs font-semibold"
            >
              <span>🔗</span>
              <span className="hidden xl:inline">Chia sẻ</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-pink-200 dark:border-slate-700 text-gray-800 dark:text-slate-100 text-xs font-bold hover:bg-pink-50"
            >
              <span>🖨️</span>
              <span>In / Tải PDF</span>
            </button>

            <button
              type="button"
              onClick={handleSaveToProfile}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#b10e6b] hover:bg-[#d23284] text-white text-xs font-bold shadow-md transition-all"
            >
              <span>💾</span>
              <span>Lưu vào Hồ sơ</span>
            </button>
          </div>
        </div>
      </section>

      {/* ── MAIN 2-COLUMN WORKSPACE ── */}
      <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: EDITOR (5 COLS) */}
          <div className="lg:col-span-5 flex flex-col gap-4 print:hidden">
            {/* Editor Tabs */}
            <div className="bg-white dark:bg-slate-900 p-1 rounded-xl shadow-xs border border-pink-100/60 dark:border-slate-800 flex items-center">
              {[
                { key: 'content', label: '📝 Nội dung CV' },
                { key: 'style', label: '🎨 Phong cách' },
                { key: 'ai', label: '🧠 Đề xuất AI' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setEditorTab(t.key as 'content' | 'style' | 'ai')}
                  className={`flex-1 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                    editorTab === t.key
                      ? 'bg-[#d23284] text-white shadow-xs'
                      : 'text-gray-600 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* AI Prompt Box */}
            {showAiCard && (
              <div className="bg-gradient-to-r from-pink-100/70 to-rose-50 dark:from-slate-900 dark:to-slate-800 p-4 rounded-xl border border-pink-200/70 dark:border-slate-700 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#b10e6b] text-white flex items-center justify-center shrink-0">🤖</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-[#3e0022] dark:text-pink-300">Đề xuất tối ưu hóa ATS từ AI</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-[#b10e6b]">
                        Quan trọng
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed mb-2.5">
                      Thêm số liệu định lượng (ví dụ: <em>&ldquo;tăng 42% tốc độ tải trang&rdquo;</em>) và liệt kê từ khóa kỹ thuật sẽ giúp CV đạt điểm ATS cao hơn.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAiRewriteSummary}
                        className="px-3 py-1 rounded-lg bg-[#b10e6b] text-white text-xs font-bold"
                      >
                        Áp dụng gợi ý nhanh
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAiCard(false)}
                        className="px-2 py-1 text-xs text-gray-500 hover:text-gray-800"
                      >
                        Bỏ qua
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {editorTab === 'style' ? (
              <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-pink-100/60 dark:border-slate-800 p-5 space-y-4">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">Chọn tông màu mẫu CV</h3>
                <div className="grid grid-cols-1 gap-2.5">
                  {(Object.keys(ACCENT_STYLES) as AccentTheme[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setAccent(k)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                        accent === k
                          ? 'border-[#b10e6b] bg-pink-50/50 dark:bg-slate-800'
                          : 'border-gray-200 dark:border-slate-700'
                      }`}
                    >
                      <span className="text-xs font-bold">{ACCENT_STYLES[k].label}</span>
                      <span className={`w-16 h-3 rounded-full bg-gradient-to-r ${ACCENT_STYLES[k].bar}`} />
                    </button>
                  ))}
                </div>
              </div>
            ) : editorTab === 'ai' ? (
              <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-pink-100/60 dark:border-slate-800 p-5 space-y-3">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">Kiểm tra chuẩn ATS ({atsScore}/100)</h3>
                <ul className="space-y-2 text-xs text-gray-600 dark:text-slate-300">
                  <li>{fullName ? '✅' : '⚠️'} Có đầy đủ họ tên và chức danh mục tiêu</li>
                  <li>{summary.length > 60 ? '✅' : '⚠️'} Tóm tắt chuyên môn rõ ràng ({summary.length} ký tự)</li>
                  <li>{experiences.length > 0 ? '✅' : '⚠️'} Có {experiences.length} kinh nghiệm làm việc</li>
                  <li>{skills.length >= 4 ? '✅' : '⚠️'} Có {skills.length} kỹ năng chuyên môn</li>
                </ul>
                <button
                  type="button"
                  onClick={handleSaveToProfile}
                  className="w-full py-2.5 rounded-xl bg-[#b10e6b] text-white text-xs font-bold"
                >
                  Lưu CV &amp; Quét việc làm AI →
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {/* 01: Personal Info */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-pink-100/60 dark:border-slate-800 p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-pink-100 dark:bg-pink-950/60 text-[#b10e6b] flex items-center justify-center font-mono text-xs font-bold">
                      01
                    </span>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">Thông Tin Cá Nhân &amp; Liên Hệ</h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden bg-pink-100 flex items-center justify-center shrink-0">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xl font-bold text-[#b10e6b]">{fullName.charAt(0)}</span>
                      )}
                    </div>
                    <label className="cursor-pointer text-xs font-bold text-[#b10e6b] hover:underline">
                      Thay đổi ảnh đại diện CV
                      <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Họ và Tên</label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs font-medium border border-pink-100 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Chức danh</label>
                      <input
                        type="text"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs font-medium border border-pink-100 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Email</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs font-medium border border-pink-100 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Số điện thoại</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs font-medium border border-pink-100 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Địa điểm</label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs font-medium border border-pink-100 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">GitHub / LinkedIn</label>
                      <input
                        type="text"
                        value={portfolio}
                        onChange={(e) => setPortfolio(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs font-medium border border-pink-100 dark:border-slate-700"
                      />
                    </div>
                  </div>
                </div>

                {/* 02: Summary */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-pink-100/60 dark:border-slate-800 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-pink-100 dark:bg-pink-950/60 text-[#b10e6b] flex items-center justify-center font-mono text-xs font-bold">
                        02
                      </span>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white">Tóm Tắt Chuyên Môn</h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleAiRewriteSummary}
                      className="text-[11px] font-bold text-[#b10e6b] bg-pink-50 dark:bg-pink-950/60 px-2.5 py-1 rounded-lg"
                    >
                      ✨ AI Viết lại
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    className="w-full p-3 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs leading-relaxed border border-pink-100 dark:border-slate-700"
                  />
                </div>

                {/* 03: Experience */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-pink-100/60 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-pink-100 dark:bg-pink-950/60 text-[#b10e6b] flex items-center justify-center font-mono text-xs font-bold">
                        03
                      </span>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white">Kinh Nghiệm Làm Việc</h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddExperience}
                      className="text-xs font-bold text-[#b10e6b] hover:underline"
                    >
                      + Thêm vị trí
                    </button>
                  </div>

                  {experiences.map((exp) => (
                    <div key={exp.id} className="p-3 rounded-xl bg-pink-50/40 dark:bg-slate-800/70 space-y-2 border border-pink-100/50 dark:border-slate-700">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={exp.role}
                          onChange={(e) => handleUpdateExperience(exp.id, 'role', e.target.value)}
                          className="font-bold text-xs bg-transparent border-0 p-0 focus:ring-0 flex-1"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteExperience(exp.id)}
                          className="text-xs text-rose-500 hover:text-rose-700"
                        >
                          🗑️
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) => handleUpdateExperience(exp.id, 'company', e.target.value)}
                          placeholder="Công ty"
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 text-xs border border-pink-100 dark:border-slate-700"
                        />
                        <input
                          type="text"
                          value={exp.period}
                          onChange={(e) => handleUpdateExperience(exp.id, 'period', e.target.value)}
                          placeholder="Thời gian"
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 text-xs border border-pink-100 dark:border-slate-700"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={exp.bullets}
                        onChange={(e) => handleUpdateExperience(exp.id, 'bullets', e.target.value)}
                        className="w-full p-2 rounded bg-white dark:bg-slate-900 text-xs border border-pink-100 dark:border-slate-700"
                      />
                      <input
                        type="text"
                        value={exp.stack}
                        onChange={(e) => handleUpdateExperience(exp.id, 'stack', e.target.value)}
                        placeholder="Công nghệ sử dụng..."
                        className="w-full px-2 py-1 rounded bg-white dark:bg-slate-900 text-[11px] font-mono border border-pink-100 dark:border-slate-700"
                      />
                    </div>
                  ))}
                </div>

                {/* 04: Skills */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-pink-100/60 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-pink-100 dark:bg-pink-950/60 text-[#b10e6b] flex items-center justify-center font-mono text-xs font-bold">
                      04
                    </span>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">Kỹ Năng &amp; Công Nghệ</h3>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSkill();
                        }
                      }}
                      placeholder="Thêm kỹ năng (VD: GraphQL)..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs border border-pink-100 dark:border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={handleAddSkill}
                      className="px-3 py-1.5 rounded-lg bg-[#b10e6b] text-white text-xs font-bold"
                    >
                      Thêm
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-50 dark:bg-slate-800 font-mono text-xs text-gray-800 dark:text-slate-200"
                      >
                        {sk}
                        <button
                          type="button"
                          onClick={() => setSkills((prev) => prev.filter((item) => item !== sk))}
                          className="text-gray-400 hover:text-rose-500 ml-1"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* 05: Education */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-pink-100/60 dark:border-slate-800 p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-pink-100 dark:bg-pink-950/60 text-[#b10e6b] flex items-center justify-center font-mono text-xs font-bold">
                      05
                    </span>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">Học Vấn &amp; Chứng Chỉ</h3>
                  </div>
                  <input
                    type="text"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="Trường đại học"
                    className="w-full px-3 py-1.5 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs border border-pink-100 dark:border-slate-700"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={degree}
                      onChange={(e) => setDegree(e.target.value)}
                      placeholder="Chuyên ngành / GPA"
                      className="px-3 py-1.5 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs border border-pink-100 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      value={eduPeriod}
                      onChange={(e) => setEduPeriod(e.target.value)}
                      placeholder="Niên khóa"
                      className="px-3 py-1.5 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs border border-pink-100 dark:border-slate-700"
                    />
                  </div>
                  <input
                    type="text"
                    value={certification}
                    onChange={(e) => setCertification(e.target.value)}
                    placeholder="Chứng chỉ quốc tế"
                    className="w-full px-3 py-1.5 rounded-lg bg-pink-50/50 dark:bg-slate-800 text-xs border border-pink-100 dark:border-slate-700"
                  />
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: LIVE A4 PREVIEW (7 COLS) */}
          <div className="lg:col-span-7 flex flex-col items-center">
            {/* Zoom Toolbar */}
            <div className="w-full max-w-[794px] bg-white dark:bg-slate-900 px-4 py-2 rounded-xl shadow-xs border border-pink-100/60 dark:border-slate-800 mb-4 flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase text-gray-800 dark:text-slate-200">Xem trước trang in A4</span>
                <span className="text-[11px] font-mono text-[#b10e6b] bg-pink-50 dark:bg-pink-950/60 px-2 py-0.5 rounded">
                  210mm × 297mm
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.1).toFixed(1))))}
                  className="w-7 h-7 rounded hover:bg-pink-50 dark:hover:bg-slate-800 text-sm font-bold"
                >
                  −
                </button>
                <span className="font-mono text-xs font-semibold px-2">{Math.round(zoom * 100)}%</span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(1))))}
                  className="w-7 h-7 rounded hover:bg-pink-50 dark:hover:bg-slate-800 text-sm font-bold"
                >
                  +
                </button>
              </div>
            </div>

            {/* SIMULATED A4 PRINT SHEET */}
            <div className="w-full flex justify-center overflow-x-auto pb-8">
              <div
                style={{ transform: `scale(${zoom})` }}
                className="w-full max-w-[794px] min-h-[1060px] bg-white text-gray-900 rounded-sm shadow-xl p-8 sm:p-10 flex flex-col justify-between relative transition-transform origin-top print:shadow-none print:transform-none"
              >
                <div className={`absolute top-0 left-0 right-0 h-2 bg-gradient-to-r ${currentAccent.bar}`} />

                <div className="flex flex-col gap-5">
                  {/* CV HEADER */}
                  <div className="flex items-start justify-between pb-3 border-b border-pink-100">
                    <div className="flex-1 min-w-0 pr-4">
                      <span className={`text-[10px] tracking-widest uppercase font-bold ${currentAccent.text}`}>
                        {lang === 'VI' ? 'Hồ Sơ Năng Lực Ứng Viên' : 'Candidate Resume'}
                      </span>
                      <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight uppercase mt-0.5">
                        {fullName || 'HỌ VÀ TÊN'}
                      </h1>
                      <h2 className={`text-sm sm:text-base font-bold tracking-wide mb-2.5 ${currentAccent.text}`}>
                        {jobTitle}
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-600">
                        <span>✉️ {email || 'email@tuyendungviet.vn'}</span>
                        <span>📱 {phone}</span>
                        <span>📍 {location}</span>
                        <span>🔗 {portfolio}</span>
                      </div>
                    </div>
                    {avatarUrl && (
                      <div className="shrink-0 p-1 bg-pink-50 rounded-2xl">
                        <img src={avatarUrl} alt="Avatar" className="w-24 h-24 rounded-xl object-cover" />
                      </div>
                    )}
                  </div>

                  {/* SUMMARY */}
                  <div>
                    <h3 className={`text-xs font-extrabold uppercase tracking-widest mb-1.5 ${currentAccent.text}`}>
                      {lang === 'VI' ? 'TÓM TẮT CHUYÊN MÔN' : 'PROFESSIONAL SUMMARY'}
                    </h3>
                    <p className="text-xs text-gray-700 leading-relaxed text-justify">{summary}</p>
                  </div>

                  {/* WORK EXPERIENCE */}
                  <div>
                    <h3 className={`text-xs font-extrabold uppercase tracking-widest mb-2 ${currentAccent.text}`}>
                      {lang === 'VI' ? 'KINH NGHIỆM LÀM VIỆC' : 'WORK EXPERIENCE'}
                    </h3>
                    <div className="space-y-3.5">
                      {experiences.map((exp) => (
                        <div key={exp.id}>
                          <div className="flex justify-between items-baseline">
                            <h4 className="text-xs font-bold text-gray-900">
                              {exp.company} — {exp.role}
                            </h4>
                            <span className="font-mono text-[11px] font-semibold text-gray-500">{exp.period}</span>
                          </div>
                          <ul className="mt-1 space-y-1 text-xs text-gray-700 pl-3 list-disc">
                            {exp.bullets
                              .split('\n')
                              .map((b) => b.trim())
                              .filter(Boolean)
                              .map((b, i) => (
                                <li key={i}>{b}</li>
                              ))}
                          </ul>
                          {exp.stack && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              {exp.stack.split(',').map((st, idx) => (
                                <span key={idx} className={`font-mono text-[10px] px-1.5 py-0.5 rounded font-medium ${currentAccent.bgSoft}`}>
                                  {st.trim()}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SKILLS */}
                  <div>
                    <h3 className={`text-xs font-extrabold uppercase tracking-widest mb-1.5 ${currentAccent.text}`}>
                      {lang === 'VI' ? 'KỸ NĂNG & CÔNG NGHỆ CỐT LÕI' : 'CORE SKILLS & TECH STACK'}
                    </h3>
                    <div className="flex flex-wrap gap-1.5 bg-pink-50/40 p-3 rounded-lg">
                      {skills.map((sk) => (
                        <span key={sk} className="font-mono text-xs px-2 py-0.5 rounded bg-white border border-pink-100 text-gray-800">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* EDUCATION & CERTS */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <h3 className={`text-xs font-extrabold uppercase tracking-widest mb-1 ${currentAccent.text}`}>
                        {lang === 'VI' ? 'HỌC VẤN' : 'EDUCATION'}
                      </h3>
                      <p className="text-xs font-bold text-gray-900">{school}</p>
                      <p className="text-xs text-gray-600">{degree}</p>
                      <p className={`font-mono text-[11px] ${currentAccent.text}`}>{eduPeriod}</p>
                    </div>
                    <div>
                      <h3 className={`text-xs font-extrabold uppercase tracking-widest mb-1 ${currentAccent.text}`}>
                        {lang === 'VI' ? 'CHỨNG CHỈ' : 'CERTIFICATIONS'}
                      </h3>
                      <p className="text-xs font-bold text-gray-900">{certification}</p>
                    </div>
                  </div>
                </div>

                {/* CV FOOTER */}
                <div className="mt-8 pt-3 border-t border-pink-100 flex items-center justify-between text-[10px] text-gray-500">
                  <span>✓ Hồ sơ chuẩn ATS — Tuyển Dụng Việt AI Engine</span>
                  <span className={`font-mono font-bold ${currentAccent.text}`}>ATS SCORE: {atsScore}/100</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* FLOATING BOTTOM DOCK */}
      <aside className="fixed bottom-6 right-6 z-40 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span className="text-xs font-medium hidden sm:inline">Bản nháp sẵn sàng lưu</span>
        </div>
        <button
          type="button"
          onClick={handleSaveToProfile}
          className="px-4 py-1.5 rounded-lg bg-[#b10e6b] hover:bg-[#d23284] text-white text-xs font-bold transition-all"
        >
          Hoàn tất &amp; Lưu CV
        </button>
      </aside>

      {/* SHARE MODAL */}
      {shareModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-pink-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Chia sẻ CV Trực Tuyến</h3>
              <button onClick={() => setShareModalOpen(false)} className="text-gray-400 hover:text-gray-700">
                ✕
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 px-3 py-2 rounded-lg bg-pink-50 dark:bg-slate-800 text-xs font-mono border border-pink-100 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(shareUrl);
                  showToast('Đã sao chép liên kết chia sẻ CV!');
                }}
                className="px-3.5 py-2 rounded-lg bg-[#b10e6b] text-white text-xs font-bold"
              >
                Sao chép
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-2.5 rounded-full shadow-2xl text-xs font-semibold print:hidden">
          ✅ {toastMsg}
        </div>
      )}
    </div>
  );
}
