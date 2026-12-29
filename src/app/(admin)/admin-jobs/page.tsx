'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { JobItem, mockJobs } from '@/features/jobs/data/mockJobs';
import { mockApplications, ApplicationItem } from '@/features/applications/data/mockApplications';
import { Badge } from '@/components/common/Badge';

type JobCategory =
  | 'IT / Phần mềm & AI'
  | 'Kinh doanh / Marketing'
  | 'Tài chính / Kế toán'
  | 'Nhân sự / Vận hành'
  | 'Thiết kế / Khác';

const JOB_CATEGORIES: JobCategory[] = [
  'IT / Phần mềm & AI',
  'Kinh doanh / Marketing',
  'Tài chính / Kế toán',
  'Nhân sự / Vận hành',
  'Thiết kế / Khác',
];

function classifyJobCategory(job: JobItem): JobCategory {
  const text = `${job.title} ${job.description} ${job.requirements}`.toLowerCase();
  if (
    /(kế toán|tài chính|kiểm toán|ngân hàng|banking|finance|accounting|tín dụng)/.test(text) &&
    !/(developer|engineer|lập trình|software)/.test(text)
  ) {
    return 'Tài chính / Kế toán';
  }
  if (
    /(developer|engineer|lập trình|software|frontend|backend|fullstack|devops|devsecops|ai |llm|data|cloud|react|angular|node|java|python|qa|tester|mobile|scrum|cyber|security|it )/.test(
      text
    )
  ) {
    return 'IT / Phần mềm & AI';
  }
  if (/(sales|kinh doanh|marketing|seo|content|digital|brand|business development|telesales|chăm sóc khách hàng)/.test(text)) {
    return 'Kinh doanh / Marketing';
  }
  if (/(nhân sự|hr |tuyển dụng|hành chính|vận hành|operations|project manager|product manager|admin)/.test(text)) {
    return 'Nhân sự / Vận hành';
  }
  return 'Thiết kế / Khác';
}

function classifyJobRegion(job: JobItem): string {
  if (job.region) return job.region;
  const loc = (job.location || '').toLowerCase();
  if (loc.includes('hà nội') || loc.includes('bắc') || loc.includes('hải phòng')) return 'Miền Bắc';
  if (loc.includes('đà nẵng') || loc.includes('trung') || loc.includes('huế')) return 'Miền Trung';
  if (loc.includes('hồ chí minh') || loc.includes('tp.hcm') || loc.includes('nam') || loc.includes('bình dương')) {
    return 'Miền Nam';
  }
  return 'Khác';
}

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [selectedJob, setSelectedJob] = useState<JobItem | null>(null);
  const [editingJob, setEditingJob] = useState<JobItem | null>(null);
  const [viewAppsJob, setViewAppsJob] = useState<JobItem | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [applications, setApplications] = useState<ApplicationItem[]>(mockApplications);
  const [savingEdit, setSavingEdit] = useState(false);

  // Edit form state
  const [editForm, setEditForm] = useState({
    title: '',
    employmentType: 'Full-time',
    location: 'Hồ Chí Minh',
    salary: 20000000,
    description: '',
    requirements: '',
    status: 'Open',
  });

  useEffect(() => {
    fetch('/api/jobs')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setJobs(res.data);
        } else {
          setJobs(mockJobs);
        }
      })
      .catch(() => setJobs(mockJobs))
      .finally(() => setLoading(false));

    fetch('/api/applications')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data && res.data.length > 0) {
          setApplications(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'Open' ? 'Closed' : 'Open';
    setJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status: newStatus as any } : j))
    );

    try {
      await fetch(`/api/jobs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (err) {
      console.error('Failed to update status on server:', err);
    }
  };

  const handleDeleteJob = (id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    setDeleteConfirmId(null);
  };

  const openEditModal = (job: JobItem) => {
    setEditingJob(job);
    setEditForm({
      title: job.title,
      employmentType: job.employmentType,
      location: job.location,
      salary: job.salary,
      description: job.description,
      requirements: job.requirements,
      status: job.status,
    });
  };

  const handleSaveJobEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob) return;

    setSavingEdit(true);
    try {
      await fetch(`/api/jobs/${editingJob.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });

      // Update local state
      setJobs((prev) =>
        prev.map((j) =>
          j.id === editingJob.id
            ? {
                ...j,
                title: editForm.title,
                employmentType: editForm.employmentType as any,
                location: editForm.location,
                salary: Number(editForm.salary),
                description: editForm.description,
                requirements: editForm.requirements,
                status: editForm.status as any,
              }
            : j
        )
      );
    } catch (err) {
      console.error('Failed to save job edit:', err);
    } finally {
      setSavingEdit(false);
      setEditingJob(null);
    }
  };

  const employmentTypes = useMemo(() => {
    const base = ['Full-time', 'Part-time', 'Remote', 'Contract', 'Internship', 'Freelance'];
    const fromData = jobs.map((j) => j.employmentType).filter(Boolean);
    return Array.from(new Set([...base, ...fromData]));
  }, [jobs]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of employmentTypes) counts[t] = 0;
    for (const j of jobs) {
      const key = j.employmentType || 'Full-time';
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [jobs, employmentTypes]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of JOB_CATEGORIES) counts[c] = 0;
    for (const j of jobs) {
      const cat = classifyJobCategory(j);
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [jobs]);

  const priorityCounts = useMemo(() => {
    let urgent = 0;
    let immediate = 0;
    let standard = 0;
    for (const j of jobs) {
      if (j.isUrgent) urgent++;
      if (j.isImmediate) immediate++;
      if (!j.isUrgent && !j.isImmediate) standard++;
    }
    return { urgent, immediate, standard };
  }, [jobs]);

  const filtered = jobs.filter((j) => {
    const q = search.toLowerCase();
    const matchSearch =
      !search ||
      (j.title || '').toLowerCase().includes(q) ||
      (j.location || '').toLowerCase().includes(q) ||
      (j.description || '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'All' || j.status === statusFilter;
    const matchType = typeFilter === 'All' || j.employmentType === typeFilter;
    const matchCategory = categoryFilter === 'All' || classifyJobCategory(j) === categoryFilter;
    const matchRegion = regionFilter === 'All' || classifyJobRegion(j) === regionFilter;
    const matchPriority =
      priorityFilter === 'All' ||
      (priorityFilter === 'Urgent' && Boolean(j.isUrgent)) ||
      (priorityFilter === 'Immediate' && Boolean(j.isImmediate)) ||
      (priorityFilter === 'Standard' && !j.isUrgent && !j.isImmediate);
    return matchSearch && matchStatus && matchType && matchCategory && matchRegion && matchPriority;
  });

  const hasActiveFilter =
    Boolean(search) ||
    statusFilter !== 'All' ||
    typeFilter !== 'All' ||
    categoryFilter !== 'All' ||
    regionFilter !== 'All' ||
    priorityFilter !== 'All';

  const resetAllFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setTypeFilter('All');
    setCategoryFilter('All');
    setRegionFilter('All');
    setPriorityFilter('All');
  };

  const getAppsForJob = (job: JobItem) => {
    return applications.filter((app) => app.jobId === job.id || app.jobTitle === job.title);
  };

  const formatSalary = (salary: number) => {
    const m = salary / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)} triệu`;
  };

  const totalJobs = jobs.length;
  const openJobsCount = jobs.filter((j) => j.status === 'Open').length;
  const closedJobsCount = jobs.filter((j) => j.status === 'Closed').length;
  const totalApplications = jobs.reduce((sum, j) => sum + (j.applicationsCount || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">

      {/* Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Quản lý bài tuyển dụng</h1>
          <p className="text-sm text-gray-500 dark:text-slate-400">Giám sát, duyệt, chỉnh sửa bài đăng và xem danh sách ứng viên nộp đơn theo từng công việc</p>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 dark:bg-slate-900 dark:border-slate-800">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl font-bold">
            📢
          </div>
          <div>
            <p className="text-xs font-medium text-gray-400">Tổng tin đăng</p>
            <p className="text-2xl font-extrabold text-gray-900 dark:text-white">
              {loading ? <span className="inline-block h-7 w-14 rounded-lg bg-gray-200 dark:bg-slate-800 animate-pulse align-middle" /> : totalJobs}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 dark:bg-slate-900 dark:border-slate-800">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl font-bold">
            🟢
          </div>
          <div>
            <p className="text-xs font-medium text-gray-400">Tin đang mở</p>
            <p className="text-2xl font-extrabold text-emerald-600">
              {loading ? <span className="inline-block h-7 w-14 rounded-lg bg-gray-200 dark:bg-slate-800 animate-pulse align-middle" /> : openJobsCount}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 dark:bg-slate-900 dark:border-slate-800">
          <div className="w-12 h-12 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center text-xl font-bold dark:text-slate-300">
            🔴
          </div>
          <div>
            <p className="text-xs font-medium text-gray-400">Tin đã đóng</p>
            <p className="text-2xl font-extrabold text-gray-700 dark:text-slate-200">
              {loading ? <span className="inline-block h-7 w-14 rounded-lg bg-gray-200 dark:bg-slate-800 animate-pulse align-middle" /> : closedJobsCount}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 dark:bg-slate-900 dark:border-slate-800">
          <div className="w-12 h-12 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center text-xl font-bold">
            👥
          </div>
          <div>
            <p className="text-xs font-medium text-gray-400">Lượt ứng tuyển</p>
            <p className="text-2xl font-extrabold text-violet-600">
              {loading ? <span className="inline-block h-7 w-14 rounded-lg bg-gray-200 dark:bg-slate-800 animate-pulse align-middle" /> : totalApplications}
            </p>
          </div>
        </div>
      </div>

      {/* Phân loại tất cả các loại tuyển dụng */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">
              Phân loại tất cả các loại tuyển dụng
            </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Bấm vào từng nhóm để lọc nhanh theo Hình thức làm việc, Lĩnh vực, Khu vực và Mức độ ưu tiên
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 dark:text-slate-400">
              Hiển thị <strong className="text-gray-900 dark:text-white">{filtered.length}</strong> / {totalJobs} bài
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold cursor-pointer"
              >
                ✕ Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {/* 1. Hình thức làm việc */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            1. Theo hình thức làm việc
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTypeFilter('All')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                typeFilter === 'All'
                  ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                  : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:bg-pink-50'
              }`}
            >
              Tất cả hình thức ({totalJobs})
            </button>
            {employmentTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  typeFilter === type
                    ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                    : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:bg-pink-50'
                }`}
              >
                {type} ({typeCounts[type] || 0})
              </button>
            ))}
          </div>
        </div>

        {/* 2. Lĩnh vực / Ngành nghề */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            2. Theo lĩnh vực / ngành nghề
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('All')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                categoryFilter === 'All'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:bg-indigo-50'
              }`}
            >
              Tất cả lĩnh vực ({totalJobs})
            </button>
            {JOB_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:bg-indigo-50'
                }`}
              >
                {cat} ({categoryCounts[cat] || 0})
              </button>
            ))}
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Tìm theo tiêu đề, địa điểm, mô tả..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="flex bg-gray-100 dark:bg-slate-800 p-1 rounded-xl gap-1">
              {['All', 'Open', 'Closed'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-800 dark:text-slate-400'
                  }`}
                >
                  {st === 'All' ? 'Tất cả' : st === 'Open' ? 'Đang mở' : 'Đã đóng'}
                </button>
              ))}
            </div>

            {/* Region Filter */}
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="text-xs font-semibold text-gray-700 bg-gray-100 dark:bg-slate-800 border-0 rounded-xl px-3 py-2 outline-none cursor-pointer hover:bg-gray-200 transition-colors dark:text-slate-200"
            >
              <option value="All">Tất cả khu vực</option>
              <option value="Miền Bắc">Miền Bắc</option>
              <option value="Miền Trung">Miền Trung</option>
              <option value="Miền Nam">Miền Nam</option>
              <option value="Khác">Khu vực khác</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="text-xs font-semibold text-gray-700 bg-gray-100 dark:bg-slate-800 border-0 rounded-xl px-3 py-2 outline-none cursor-pointer hover:bg-gray-200 transition-colors dark:text-slate-200"
            >
              <option value="All">Tất cả mức độ ({totalJobs})</option>
              <option value="Urgent">🔥 Tuyển gấp ({priorityCounts.urgent})</option>
              <option value="Immediate">⚡ Đi làm ngay ({priorityCounts.immediate})</option>
              <option value="Standard">📌 Tiêu chuẩn ({priorityCounts.standard})</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Jobs Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden dark:bg-slate-900 dark:border-slate-800">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500 flex items-center justify-center gap-2 dark:text-slate-400">
            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span>Đang tải danh sách bài tuyển dụng...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider dark:bg-slate-950 dark:border-slate-800">
                  <th className="py-3.5 px-5">Bài tuyển dụng</th>
                  <th className="py-3.5 px-5">Hình thức &amp; Địa điểm</th>
                  <th className="py-3.5 px-5">Mức lương</th>
                  <th className="py-3.5 px-5">Ứng viên đã nộp</th>
                  <th className="py-3.5 px-5">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-xs">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-gray-400">
                      Không tìm thấy bài tuyển dụng phù hợp.
                    </td>
                  </tr>
                ) : (
                  filtered.map((job) => {
                    const appsCount = getAppsForJob(job).length || job.applicationsCount || 0;

                    return (
                      <tr key={job.id} className="hover:bg-gray-50/60 transition-colors dark:bg-slate-950">
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-bold flex items-center justify-center text-base shadow-sm shrink-0">
                              {job.title.charAt(0)}
                            </div>
                            <div>
                              <Link
                                href={`/tim-viec/${job.id}`}
                                className="font-bold text-gray-900 hover:text-blue-600 transition-colors line-clamp-1 dark:text-white"
                              >
                                {job.title}
                              </Link>
                              <p className="text-[11px] text-gray-400 truncate max-w-[250px] mt-0.5">
                                {job.description}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-gray-800 dark:text-slate-100">{job.employmentType}</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                              {classifyJobCategory(job)}
                            </span>
                            {job.isUrgent && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/70">
                                🔥 Gấp
                              </span>
                            )}
                            {job.isImmediate && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/70">
                                ⚡ Ngay
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            {job.location} · {classifyJobRegion(job)}
                          </p>
                        </td>

                        <td className="py-4 px-5 font-bold text-emerald-600">
                          {formatSalary(job.salary)}/tháng
                        </td>

                        <td className="py-4 px-5">
                          <button
                            id={`admin-view-apps-${job.id}`}
                            onClick={() => setViewAppsJob(job)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-950/70 dark:hover:bg-blue-900/70 dark:text-blue-300 dark:border-blue-800/80 transition-colors"
                          >
                            <span>👥 {appsCount} hồ sơ</span>
                            <span className="text-[10px] text-blue-500 dark:text-blue-400 font-semibold underline">Xem →</span>
                          </button>
                        </td>

                        <td className="py-4 px-5">
                          {job.status === 'Open' ? (
                            <Badge variant="success">Đang mở</Badge>
                          ) : (
                            <Badge variant="default">Đã đóng</Badge>
                          )}
                        </td>

                        <td className="py-4 px-5 text-right space-x-2">
                          <button
                            onClick={() => openEditModal(job)}
                            className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 dark:text-amber-300 dark:border-amber-800/70 font-semibold rounded-lg transition-colors text-xs"
                          >
                            ✏️ Sửa
                          </button>

                          <button
                            onClick={() => setViewAppsJob(job)}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors text-xs shadow-sm"
                          >
                            Xem ứng viên
                          </button>

                          <button
                            onClick={() => setSelectedJob(job)}
                            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 border border-gray-200/70 dark:border-slate-700 font-semibold rounded-lg transition-colors text-xs"
                          >
                            Chi tiết
                          </button>

                          <button
                            onClick={() => handleToggleStatus(job.id, job.status)}
                            className={`px-3 py-1.5 font-semibold rounded-lg transition-colors text-xs shadow-sm ${
                              job.status === 'Open'
                                ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 dark:text-amber-300 dark:border-amber-800/70'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {job.status === 'Open' ? 'Đóng tin' : 'Mở lại'}
                          </button>

                          <button
                            onClick={() => setDeleteConfirmId(job.id)}
                            className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 font-semibold rounded-lg transition-colors text-xs border border-red-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/70 dark:text-rose-300 dark:border-rose-800/70"
                            title="Xóa bài đăng"
                          >
                            🗑️
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Edit Job for Admin */}
      {editingJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setEditingJob(null)} />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto dark:bg-slate-900">
            <button
              onClick={() => setEditingJob(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400"
            >
              ✕
            </button>

            <div className="border-b border-gray-100 pb-4 dark:border-slate-800">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Chỉnh sửa bài tuyển dụng (Admin)</h3>
              <p className="text-xs text-gray-400">Cập nhật nội dung, mức lương, địa điểm và trạng thái bài đăng</p>
            </div>

            <form onSubmit={handleSaveJobEdit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1 dark:text-slate-200">Tiêu đề bài tuyển dụng</label>
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white focus:border-blue-500 font-semibold text-gray-900 dark:bg-slate-900 dark:text-white dark:border-slate-700"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-gray-700 mb-1 dark:text-slate-200">Hình thức làm việc</label>
                  <select
                    value={editForm.employmentType}
                    onChange={(e) => setEditForm({ ...editForm, employmentType: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white focus:border-blue-500 font-semibold text-gray-800 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Remote">Remote</option>
                    <option value="Contract">Contract</option>
                    <option value="Internship">Internship</option>
                    <option value="Freelance">Freelance</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1 dark:text-slate-200">Địa điểm làm việc</label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white focus:border-blue-500 font-semibold text-gray-900 dark:bg-slate-900 dark:text-white dark:border-slate-700"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-gray-700 mb-1 dark:text-slate-200">Mức lương (VNĐ/tháng)</label>
                  <input
                    type="number"
                    value={editForm.salary}
                    onChange={(e) => setEditForm({ ...editForm, salary: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white focus:border-blue-500 font-semibold text-gray-900 dark:bg-slate-900 dark:text-white dark:border-slate-700"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1 dark:text-slate-200">Trạng thái bài đăng</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white focus:border-blue-500 font-semibold text-gray-800 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700"
                  >
                    <option value="Open">Đang mở (Open)</option>
                    <option value="Closed">Đã đóng (Closed)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1 dark:text-slate-200">Mô tả công việc</label>
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={4}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white focus:border-blue-500 font-medium text-gray-800 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1 dark:text-slate-200">Yêu cầu ứng viên</label>
                <textarea
                  value={editForm.requirements}
                  onChange={(e) => setEditForm({ ...editForm, requirements: e.target.value })}
                  rows={3}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white focus:border-blue-500 font-medium text-gray-800 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingJob(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-xs transition-colors dark:text-slate-200"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md shadow-blue-200"
                >
                  {savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal View Applicants for Admin */}
      {viewAppsJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setViewAppsJob(null)} />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-4xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto dark:bg-slate-900">
            <button
              onClick={() => setViewAppsJob(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400"
            >
              ✕
            </button>

            {/* Header */}
            <div className="flex items-start gap-4 border-b border-gray-100 pb-5 dark:border-slate-800">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-extrabold text-2xl flex items-center justify-center shadow-md shrink-0">
                {viewAppsJob.title.charAt(0)}
              </div>
              <div>
                <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-full border border-blue-100">
                  {viewAppsJob.employmentType} • {viewAppsJob.location}
                </span>
                <h3 className="text-lg font-bold text-gray-900 mt-1 dark:text-white">Danh sách ứng viên đã nộp: {viewAppsJob.title}</h3>
                <p className="text-xs text-gray-400">Danh sách các hồ sơ đính kèm CV nộp vào bài tuyển dụng này</p>
              </div>
            </div>

            {/* Table of applicants */}
            {getAppsForJob(viewAppsJob).length === 0 ? (
              <div className="py-12 text-center text-gray-400 space-y-2">
                <div className="text-3xl">📭</div>
                <p className="font-semibold text-sm">Chưa có ứng viên nào nộp hồ sơ cho bài tuyển dụng này</p>
                <p className="text-xs text-gray-400">Các hồ sơ nộp mới sẽ tự động cập nhật tại đây.</p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-gray-100 rounded-2xl dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 font-bold text-gray-400 uppercase tracking-wider text-[11px] dark:bg-slate-950 dark:border-slate-800">
                      <th className="py-3 px-4">Ứng viên</th>
                      <th className="py-3 px-4">Email liên hệ</th>
                      <th className="py-3 px-4">Tệp CV đính kèm</th>
                      <th className="py-3 px-4">Trạng thái hồ sơ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {getAppsForJob(viewAppsJob).map((app) => (
                      <tr key={app.id} className="hover:bg-gray-50/50 transition-colors dark:bg-slate-950">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow-sm">
                              {app.candidateName.charAt(0)}
                            </div>
                            <span className="font-bold text-gray-900 dark:text-white">{app.candidateName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-gray-600 dark:text-slate-300">{app.candidateEmail}</td>
                        <td className="py-3.5 px-4">
                          <a
                            href={app.cvUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg text-xs transition-colors border border-blue-100"
                          >
                            📄 {app.cvUrl.includes('/') ? app.cvUrl.split('/').pop() : app.cvUrl}
                          </a>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold rounded-full border border-emerald-200 text-[11px]">
                            {app.status || 'Đã nộp'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Footer */}
            <div className="flex justify-end border-t border-gray-100 pt-4 dark:border-slate-800">
              <button
                onClick={() => setViewAppsJob(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs rounded-xl transition-colors dark:text-slate-200"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Job Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedJob(null)} />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto dark:bg-slate-900">
            <button
              onClick={() => setSelectedJob(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400"
            >
              ✕
            </button>

            {/* Header */}
            <div className="flex items-start gap-4 border-b border-gray-100 pb-5 dark:border-slate-800">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-extrabold text-2xl flex items-center justify-center shadow-lg shrink-0">
                {selectedJob.title.charAt(0)}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full">
                    {selectedJob.employmentType}
                  </span>
                  <span className="text-xs font-bold text-emerald-600">
                    {formatSalary(selectedJob.salary)}/tháng
                  </span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{selectedJob.title}</h3>
                <p className="text-xs text-gray-500 dark:text-slate-400">{selectedJob.location} • {selectedJob.applicationsCount || 0} hồ sơ ứng tuyển</p>
              </div>
            </div>

            {/* Content Details */}
            <div className="space-y-4 text-xs text-gray-700 dark:text-slate-200">
              <div>
                <h4 className="font-bold text-gray-900 text-sm mb-1 dark:text-white">Mô tả công việc</h4>
                <p className="p-4 bg-gray-50 rounded-2xl leading-relaxed whitespace-pre-line dark:bg-slate-950">{selectedJob.description}</p>
              </div>

              <div>
                <h4 className="font-bold text-gray-900 text-sm mb-1 dark:text-white">Yêu cầu ứng viên</h4>
                <p className="p-4 bg-gray-50 rounded-2xl leading-relaxed whitespace-pre-line dark:bg-slate-950">{selectedJob.requirements}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between border-t border-gray-100 pt-5 dark:border-slate-800">
              <button
                onClick={() => {
                  handleToggleStatus(selectedJob.id, selectedJob.status);
                  setSelectedJob((prev) => (prev ? { ...prev, status: prev.status === 'Open' ? 'Closed' : 'Open' } : null));
                }}
                className={`px-4 py-2 font-bold text-xs rounded-xl transition-colors shadow-sm ${
                  selectedJob.status === 'Open'
                    ? 'bg-amber-500 hover:bg-amber-600 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {selectedJob.status === 'Open' ? 'Chuyển sang Đã đóng' : 'Mở lại tin tuyển dụng'}
              </button>

              <button
                onClick={() => setSelectedJob(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs rounded-xl transition-colors dark:text-slate-200"
              >
                Đóng cửa sổ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeleteConfirmId(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4 dark:bg-slate-900">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 text-2xl flex items-center justify-center mx-auto">
              ⚠️
            </div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Xác nhận xóa bài đăng?</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">Hành động này sẽ gỡ bài tuyển dụng này khỏi hệ thống và không thể hoàn tác.</p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-xl dark:text-slate-200"
              >
                Hủy
              </button>
              <button
                onClick={() => handleDeleteJob(deleteConfirmId)}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm"
              >
                Xóa ngay
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
