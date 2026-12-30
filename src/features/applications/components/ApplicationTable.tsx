'use client';

import React, { useState, useRef } from 'react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/common/Table';
import { Select } from '@/components/common/Select';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { ApplicationItem } from '../data/mockApplications';
import { InterviewSchedulePayload } from '../services/application.service';
import { APPLICATION_STATUS } from '@/lib/constants/status';
import { exportToExcel } from '@/lib/export/excelExport';
import { authStorage } from '@/core/storage/auth.storage';
import Link from 'next/link';

export interface ApplicationTableProps {
  applications: ApplicationItem[];
  onStatusChange: (
    id: string,
    status: typeof APPLICATION_STATUS[keyof typeof APPLICATION_STATUS],
    interviewSchedule?: InterviewSchedulePayload
  ) => Promise<unknown> | void;
  onRefresh?: () => void;
}

export const ApplicationTable: React.FC<ApplicationTableProps> = ({
  applications: initialApplications,
  onStatusChange,
  onRefresh,
}) => {
  const [appList, setAppList] = useState<ApplicationItem[]>(initialApplications);
  const [selectedApp, setSelectedApp] = useState<ApplicationItem | null>(null);
  const [avatarModalApp, setAvatarModalApp] = useState<ApplicationItem | null>(null);
  const [interviewApp, setInterviewApp] = useState<ApplicationItem | null>(null);
  const [interviewForm, setInterviewForm] = useState<InterviewSchedulePayload>({
    date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    time: '09:30',
    mode: 'online',
    locationOrLink: 'https://meet.google.com/',
    note: '',
  });
  const [sendingInterview, setSendingInterview] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Search & Filter State for Recruiter candidate management
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name_asc'>('newest');

  // AI Candidate Comparison Matrix state (Chỉ dành cho gói VIP trở lên)
  const [hasActiveVip, setHasActiveVip] = useState(false);
  const [recruiterEmail, setRecruiterEmail] = useState('');
  const [showVipRequiredModal, setShowVipRequiredModal] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [comparisonResult, setComparisonResult] = useState<{
    summary: string;
    recommendedCandidateName: string;
    source: string;
    rows: Array<{
      id: string;
      name: string;
      jobTitle: string;
      fitScore: number;
      coreSkills: string[];
      practicalExperience: string;
      weaknessesToNote: string;
      deepInterviewQuestions: string[];
    }>;
  } | null>(null);

  React.useEffect(() => {
    const current = authStorage.getUser('recruiter') || authStorage.getUser();
    if (!current?.email) return;
    setRecruiterEmail(current.email);
    fetch(`/api/vip-transactions?email=${encodeURIComponent(current.email)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data) {
          setHasActiveVip(Boolean(json.data.hasActiveVip));
        }
      })
      .catch(() => {});
  }, []);

  const toggleCompareCandidate = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 5) {
        showToast('⚠️ Chỉ nên chọn tối đa 5 ứng viên để ma trận so sánh rõ ràng nhất.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleRunComparison = async () => {
    if (!hasActiveVip) {
      setShowVipRequiredModal(true);
      return;
    }
    if (compareIds.length < 2) {
      showToast('⚠️ Vui lòng chọn ít nhất 2 ứng viên (khuyến nghị 3–5 ứng viên) để AI so sánh.');
      return;
    }
    const selectedApps = appList.filter((a) => compareIds.includes(a.id));
    setComparing(true);
    try {
      const res = await fetch('/api/ai/compare-candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: recruiterEmail,
          candidates: selectedApps.map((a) => ({
            id: a.id,
            name: a.candidateName,
            email: a.candidateEmail,
            jobTitle: a.jobTitle,
            cvName: a.cvUrl,
          })),
        }),
      });
      const json = await res.json();
      if (res.status === 403 || json?.code === 'VIP_REQUIRED') {
        setHasActiveVip(false);
        setShowVipRequiredModal(true);
        return;
      }
      if (!res.ok || !json?.success) {
        showToast(json?.message || 'Không thể tạo ma trận so sánh AI.');
        return;
      }
      setComparisonResult(json.data);
      setCompareModalOpen(true);
    } catch {
      showToast('Lỗi kết nối khi tạo ma trận so sánh AI.');
    } finally {
      setComparing(false);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync if initial prop changes
  React.useEffect(() => {
    setAppList(initialApplications);
  }, [initialApplications]);

  const filteredApplications = React.useMemo(() => {
    let list = appList.filter((app) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        app.candidateName.toLowerCase().includes(q) ||
        app.candidateEmail.toLowerCase().includes(q) ||
        app.jobTitle.toLowerCase().includes(q);

      const matchStatus = statusFilter === 'ALL' || app.status === statusFilter;

      return matchSearch && matchStatus;
    });

    return list.sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.appliedAt || 0).getTime() - new Date(b.appliedAt || 0).getTime();
      }
      if (sortBy === 'name_asc') {
        return a.candidateName.localeCompare(b.candidateName, 'vi');
      }
      return new Date(b.appliedAt || 0).getTime() - new Date(a.appliedAt || 0).getTime();
    });
  }, [appList, searchQuery, statusFilter, sortBy]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const openInterviewModal = (app: ApplicationItem) => {
    setInterviewApp(app);
    setInterviewForm({
      date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      time: '09:30',
      mode: 'online',
      locationOrLink: 'https://meet.google.com/',
      note: '',
    });
  };

  const handleSendInterviewInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewApp) return;
    if (!interviewForm.date || !interviewForm.time || !interviewForm.locationOrLink.trim()) {
      showToast('⚠️ Vui lòng nhập đầy đủ ngày, giờ và địa điểm/link phỏng vấn');
      return;
    }

    setSendingInterview(true);
    try {
      await onStatusChange(interviewApp.id, APPLICATION_STATUS.APPROVED, interviewForm);
      setAppList((prev) =>
        prev.map((item) =>
          item.id === interviewApp.id ? { ...item, status: APPLICATION_STATUS.APPROVED } : item
        )
      );
      showToast(`📩 Đã đặt lịch phỏng vấn & gửi email tới ${interviewApp.candidateEmail}`);
      setInterviewApp(null);
    } finally {
      setSendingInterview(false);
    }
  };

  const handleAvatarClick = (app: ApplicationItem) => {
    setAvatarModalApp(app);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !avatarModalApp) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('⚠️ Dung lượng ảnh tối đa là 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const newAvatarUrl = event.target?.result as string;
      setAppList((prev) =>
        prev.map((item) => (item.id === avatarModalApp.id ? { ...item, avatarUrl: newAvatarUrl } : item))
      );
      setAvatarModalApp((prev) => (prev ? { ...prev, avatarUrl: newAvatarUrl } : null));
      showToast('✅ Đã đổi Avatar thành công!');
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteAvatar = () => {
    if (!avatarModalApp) return;
    setAppList((prev) =>
      prev.map((item) => (item.id === avatarModalApp.id ? { ...item, avatarUrl: '' } : item))
    );
    setAvatarModalApp((prev) => (prev ? { ...prev, avatarUrl: '' } : null));
    showToast('🗑️ Đã xóa Avatar của ứng viên!');
  };

  if (!appList || appList.length === 0) {
    return (
      <EmptyState
        title="Chưa có ứng viên ứng tuyển"
        description="Hiện tại chưa có ứng viên nào nộp hồ sơ vào các vị trí tuyển dụng của bạn."
        actionLabel="Tải lại danh sách"
        onAction={onRefresh}
      />
    );
  }

  const statusOptions = [
    { value: APPLICATION_STATUS.PENDING, label: 'Chờ duyệt' },
    { value: APPLICATION_STATUS.REVIEWED, label: 'Đã xem' },
    { value: APPLICATION_STATUS.APPROVED, label: 'Chấp nhận' },
    { value: APPLICATION_STATUS.REJECTED, label: 'Từ chối' },
  ];

  const renderBadge = (status: string) => {
    switch (status) {
      case APPLICATION_STATUS.APPROVED:
        return <Badge variant="success">Chấp nhận (Approved)</Badge>;
      case APPLICATION_STATUS.REJECTED:
        return <Badge variant="danger">Từ chối (Rejected)</Badge>;
      case APPLICATION_STATUS.REVIEWED:
        return <Badge variant="info">Đã xem (Reviewed)</Badge>;
      default:
        return <Badge variant="warning">Chờ duyệt (Pending)</Badge>;
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Mới nộp';
    try {
      const d = new Date(dateStr);
      return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1)
        .toString()
        .padStart(2, '0')}/${d.getFullYear()} ${d.getHours().toString().padStart(2, '0')}:${d
        .getMinutes()
        .toString()
        .padStart(2, '0')}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <>
      {/* Hidden File Input for Avatar Upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/png, image/jpeg, image/webp, image/gif"
        className="hidden"
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 px-4 py-2.5 bg-gray-900 text-white text-xs font-bold rounded-2xl shadow-xl border border-gray-700 animate-bounce">
          {toastMessage}
        </div>
      )}

      {/* Recruiter Candidate Search & Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200/80 dark:border-slate-800 mb-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Search Input */}
          <div className="flex-1 relative flex items-center">
            <svg className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Tìm kiếm theo Tên ứng viên, Email hoặc Vị trí công việc..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-800 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-pink-400/20 focus:border-pink-400 transition-all"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 text-gray-400 hover:text-gray-600 dark:text-slate-300">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Filter Status & Sort Options */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 text-xs">
              <span className="text-gray-400 dark:text-slate-500 font-semibold hidden lg:inline">Trạng thái:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-slate-200 outline-none cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
              >
                <option value="ALL">📋 Tất cả trạng thái ({appList.length})</option>
                <option value={APPLICATION_STATUS.PENDING}>⏳ Chờ duyệt ({appList.filter(a => a.status === APPLICATION_STATUS.PENDING).length})</option>
                <option value={APPLICATION_STATUS.REVIEWED}>👀 Đã xem ({appList.filter(a => a.status === APPLICATION_STATUS.REVIEWED).length})</option>
                <option value={APPLICATION_STATUS.APPROVED}>✅ Chấp nhận ({appList.filter(a => a.status === APPLICATION_STATUS.APPROVED).length})</option>
                <option value={APPLICATION_STATUS.REJECTED}>❌ Từ chối ({appList.filter(a => a.status === APPLICATION_STATUS.REJECTED).length})</option>
              </select>
            </div>

            <div className="flex items-center gap-1 text-xs">
              <span className="text-gray-400 dark:text-slate-500 font-semibold hidden lg:inline">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-slate-200 outline-none cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
              >
                <option value="newest">⚡ Mới nhất</option>
                <option value="oldest">⌛ Cũ nhất</option>
                <option value="name_asc">🔤 Tên A-Z</option>
              </select>
            </div>

            {(searchQuery || statusFilter !== 'ALL' || sortBy !== 'newest') && (
              <button
                onClick={() => { setSearchQuery(''); setStatusFilter('ALL'); setSortBy('newest'); }}
                className="px-3 py-2 text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors flex items-center gap-1"
                title="Đặt lại tất cả bộ lọc"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {/* Results Counter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 dark:text-slate-400 pt-1 border-t border-gray-100 dark:border-slate-800/80">
          <div>
            Hiển thị <span className="font-bold text-pink-600 dark:text-pink-400">{filteredApplications.length}</span> / {appList.length} hồ sơ ứng viên
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-semibold cursor-pointer"
              >
                Bỏ chọn ({compareIds.length})
              </button>
            )}
            <button
              type="button"
              disabled={comparing || (hasActiveVip && compareIds.length < 2)}
              onClick={handleRunComparison}
              className={`px-3.5 py-1.5 rounded-xl text-white font-bold shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                hasActiveVip
                  ? 'bg-gradient-to-r from-indigo-600 to-pink-600 hover:opacity-95'
                  : 'bg-slate-700 hover:bg-slate-800'
              }`}
            >
              {comparing
                ? 'AI đang phân tích...'
                : hasActiveVip
                ? `📊 Ma trận so sánh AI (${compareIds.length}/5)`
                : '🔒 Ma trận so sánh AI (Gói VIP)'}
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-gray-200/80 dark:border-slate-800">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50/80 dark:bg-slate-950">
              <TableHead className="w-14 text-center font-bold text-gray-700 dark:text-slate-200">So sánh</TableHead>
              <TableHead className="w-20 text-center font-bold text-gray-700 dark:text-slate-200">Avatar</TableHead>
              <TableHead className="font-bold text-gray-700 dark:text-slate-200">Tên</TableHead>
              <TableHead className="font-bold text-gray-700 dark:text-slate-200">Email</TableHead>
              <TableHead className="font-bold text-gray-700 dark:text-slate-200">Công việc ứng tuyển</TableHead>
              <TableHead className="font-bold text-gray-700 dark:text-slate-200">Ngày nộp</TableHead>
              <TableHead className="font-bold text-gray-700 dark:text-slate-200">CV</TableHead>
              <TableHead className="font-bold text-gray-700 text-right dark:text-slate-200">Trạng thái</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredApplications.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-gray-500 dark:text-slate-400 text-sm">
                  <div className="max-w-xs mx-auto text-center space-y-2">
                    <p className="font-bold text-base text-gray-700 dark:text-slate-300">Không tìm thấy hồ sơ ứng viên</p>
                    <p className="text-xs">Không có ứng viên nào khớp với tiêu chí tìm kiếm hoặc bộ lọc hiện tại.</p>
                    <button
                      onClick={() => { setSearchQuery(''); setStatusFilter('ALL'); }}
                      className="mt-2 px-3 py-1.5 bg-blue-50 dark:bg-slate-800 text-pink-600 dark:text-pink-400 font-semibold text-xs rounded-xl hover:bg-blue-100 transition-colors"
                    >
                      Đặt lại bộ lọc
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredApplications.map((app) => (
                <TableRow key={app.id} className="hover:bg-gray-50/60 transition-colors dark:bg-slate-950">
                  <TableCell className="text-center py-3">
                    <input
                      type="checkbox"
                      checked={compareIds.includes(app.id)}
                      onChange={() => toggleCompareCandidate(app.id)}
                      aria-label={`Chọn ${app.candidateName} để so sánh AI`}
                      className="w-4 h-4 accent-pink-600 cursor-pointer"
                    />
                  </TableCell>
                  {/* 1. Avatar (Clickable with options to change / delete) */}
                  <TableCell className="text-center py-3">
                    <button
                      onClick={() => handleAvatarClick(app)}
                      className="relative group focus:outline-none block mx-auto rounded-full p-0.5 transition-transform hover:scale-110"
                      title="Click để Đổi hoặc Xóa Avatar"
                    >
                      {app.avatarUrl ? (
                        <img
                          src={app.avatarUrl}
                          alt={app.candidateName}
                          className="w-10 h-10 rounded-full object-cover border border-gray-200 shadow-sm dark:border-slate-700"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 to-rose-500 text-white font-extrabold flex items-center justify-center text-sm shadow-sm">
                          {app.candidateName ? app.candidateName.charAt(0).toUpperCase() : 'U'}
                        </div>
                      )}
                      <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold">
                        ✏️
                      </div>
                    </button>
                  </TableCell>

                  {/* 2. Tên */}
                  <TableCell className="font-bold text-gray-900 py-3 dark:text-white">
                    <button
                      onClick={() => setSelectedApp(app)}
                      className="hover:text-violet-700 text-left hover:underline focus:outline-none"
                    >
                      {app.candidateName}
                    </button>
                  </TableCell>

                  {/* 3. Email */}
                  <TableCell className="text-gray-600 text-xs font-medium py-3 dark:text-slate-300">
                    {app.candidateEmail}
                  </TableCell>

                  {/* 4. Công việc ứng tuyển */}
                  <TableCell className="font-semibold text-violet-700 text-xs py-3 max-w-[200px] truncate">
                    {app.jobTitle}
                  </TableCell>

                  {/* 5. Ngày nộp */}
                  <TableCell className="text-gray-500 text-xs font-medium py-3 dark:text-slate-400">
                    {formatDate(app.appliedAt)}
                  </TableCell>

                  {/* 6. CV */}
                  <TableCell className="py-3">
                    <a
                      href={app.cvUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-violet-700 bg-violet-50 border border-violet-200 rounded-xl hover:bg-violet-100 transition-colors shadow-sm"
                    >
                      <svg className="w-4 h-4 text-violet-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span>Xem CV</span>
                    </a>
                  </TableCell>

                  {/* 7. Trạng thái */}
                  <TableCell className="text-right py-3">
                    <div className="flex items-center justify-end gap-2">
                      {renderBadge(app.status)}
                      <button
                        type="button"
                        onClick={() => openInterviewModal(app)}
                        className="cursor-pointer px-2.5 py-1 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 text-[11px] font-bold transition-colors dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60 dark:hover:bg-rose-950/70"
                        title="Đặt lịch phỏng vấn và gửi email mời ứng viên"
                      >
                        📅 Mời PV
                      </button>
                      <Select
                        value={app.status}
                        options={statusOptions}
                        onChange={(e) => onStatusChange(app.id, e.target.value as any)}
                        className="py-1 text-xs w-32 border-gray-200 rounded-xl bg-white dark:bg-slate-900 dark:border-slate-700"
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* ── MODAL QUẢN LÝ AVATAR (ĐỔI & XÓA AVATAR) ── */}
      {avatarModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setAvatarModalApp(null)} />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 text-center space-y-5 dark:bg-slate-900">
            <button
              onClick={() => setAvatarModalApp(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 font-bold"
            >
              ✕
            </button>

            <div>
              <h3 className="text-base font-extrabold text-gray-900 dark:text-white">Quản Lý Avatar Ứng Viên</h3>
              <p className="text-xs text-gray-500 mt-0.5 dark:text-slate-400">{avatarModalApp.candidateName}</p>
            </div>

            {/* Avatar Preview Large */}
            <div className="relative w-24 h-24 mx-auto my-2">
              {avatarModalApp.avatarUrl ? (
                <img
                  src={avatarModalApp.avatarUrl}
                  alt={avatarModalApp.candidateName}
                  className="w-24 h-24 rounded-full object-cover border-4 border-violet-100 shadow-md mx-auto"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-rose-500 to-rose-500 text-white font-black text-3xl flex items-center justify-center shadow-md mx-auto">
                  {avatarModalApp.candidateName.charAt(0)}
                </div>
              )}
            </div>

            {/* Action options */}
            <div className="space-y-2 pt-2">
              {/* Option 1: Đổi Avatar */}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-rose-500 to-rose-500 hover:from-violet-700 hover:to-rose-600 text-white text-xs font-extrabold rounded-xl shadow-md transition-all flex items-center justify-center border border-violet-400/30"
              >
                Đổi Avatar (Tải ảnh mới)
              </button>

              {/* Option 2: Xóa Avatar */}
              {avatarModalApp.avatarUrl && (
                <button
                  onClick={handleDeleteAvatar}
                  className="w-full py-2.5 px-4 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl border border-red-200 transition-colors flex items-center justify-center"
                >
                  Xóa Avatar
                </button>
              )}

              {/* Option 3: Hủy/Đóng */}
              <button
                onClick={() => setAvatarModalApp(null)}
                className="w-full py-2 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors mt-1 dark:text-slate-200"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL CHI TIẾT HỒ SƠ ỨNG VIÊN ── */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedApp(null)} />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 space-y-6 dark:bg-slate-900">
            <button
              onClick={() => setSelectedApp(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 font-bold"
            >
              ✕
            </button>

            {/* Profile Header */}
            <div className="flex items-center gap-4 border-b border-gray-100 pb-5 dark:border-slate-800">
              <button onClick={() => handleAvatarClick(selectedApp)} className="relative group focus:outline-none shrink-0" title="Click để Đổi hoặc Xóa Avatar">
                {selectedApp.avatarUrl ? (
                  <img
                    src={selectedApp.avatarUrl}
                    alt={selectedApp.candidateName}
                    className="w-16 h-16 rounded-full object-cover border-2 border-violet-200 shadow-md"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-rose-500 to-rose-500 text-white font-extrabold text-2xl flex items-center justify-center shadow-md">
                    {selectedApp.candidateName.charAt(0)}
                  </div>
                )}
                <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs">
                  ✏️
                </div>
              </button>

              <div>
                <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">{selectedApp.candidateName}</h3>
                <p className="text-xs text-gray-500 font-medium dark:text-slate-400">{selectedApp.candidateEmail}</p>
                <div className="mt-1">{renderBadge(selectedApp.status)}</div>
              </div>
            </div>

            {/* Application details */}
            <div className="space-y-3 text-xs bg-gray-50 p-4 rounded-2xl border border-gray-200/80 dark:bg-slate-950 dark:border-slate-700">
              <div className="flex justify-between py-1 border-b border-gray-200/60 dark:border-slate-700">
                <span className="text-gray-500 font-medium dark:text-slate-400">Vị trí ứng tuyển:</span>
                <span className="font-bold text-violet-700">{selectedApp.jobTitle}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-gray-200/60 dark:border-slate-700">
                <span className="text-gray-500 font-medium dark:text-slate-400">Thời gian nộp đơn:</span>
                <span className="font-bold text-gray-800 dark:text-slate-100">{formatDate(selectedApp.appliedAt)}</span>
              </div>

              <div className="flex justify-between py-1">
                <span className="text-gray-500 font-medium dark:text-slate-400">Hồ sơ CV:</span>
                <a
                  href={selectedApp.cvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-violet-700 hover:underline flex items-center gap-1"
                >
                  📄 Tải file PDF ứng tuyển →
                </a>
              </div>
            </div>

            {/* Change Status Action */}
            <div className="space-y-2 pt-2">
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-200">Cập nhật trạng thái hồ sơ:</label>
              <Select
                value={selectedApp.status}
                options={statusOptions}
                onChange={(e) => {
                  onStatusChange(selectedApp.id, e.target.value as any);
                  setSelectedApp((prev) => (prev ? { ...prev, status: e.target.value as any } : null));
                }}
                className="w-full text-xs font-medium py-2 rounded-xl"
              />
            </div>

            <div className="flex justify-between items-center gap-2 pt-4 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  const target = selectedApp;
                  setSelectedApp(null);
                  if (target) openInterviewModal(target);
                }}
                className="cursor-pointer px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-colors"
              >
                📅 Đặt lịch phỏng vấn &amp; gửi email
              </button>
              <button
                onClick={() => setSelectedApp(null)}
                className="px-5 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 text-xs font-bold rounded-xl transition-colors dark:text-slate-200"
              >
                Đóng cửa sổ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL ĐẶT LỊCH PHỎNG VẤN & GỬI EMAIL MỜI ── */}
      {interviewApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setInterviewApp(null)} />
          <form
            onSubmit={handleSendInterviewInvite}
            className="relative bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                  📅 Đặt lịch phỏng vấn &amp; gửi Email
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                  Ứng viên: <strong>{interviewApp.candidateName}</strong> ({interviewApp.candidateEmail})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInterviewApp(null)}
                className="cursor-pointer w-7 h-7 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-300 text-xs"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-200 mb-1">Ngày phỏng vấn</label>
                <input
                  type="date"
                  required
                  value={interviewForm.date}
                  onChange={(e) => setInterviewForm((prev) => ({ ...prev, date: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-gray-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-200 mb-1">Giờ phỏng vấn</label>
                <input
                  type="time"
                  required
                  value={interviewForm.time}
                  onChange={(e) => setInterviewForm((prev) => ({ ...prev, time: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-gray-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-200 mb-1">Hình thức</label>
              <select
                value={interviewForm.mode}
                onChange={(e) =>
                  setInterviewForm((prev) => ({
                    ...prev,
                    mode: e.target.value as 'online' | 'offline',
                    locationOrLink:
                      e.target.value === 'online'
                        ? 'https://meet.google.com/'
                        : 'Văn phòng công ty',
                  }))
                }
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-gray-900 dark:text-slate-100"
              >
                <option value="online">Phỏng vấn Online (Google Meet / Zoom)</option>
                <option value="offline">Phỏng vấn Trực tiếp tại văn phòng</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-200 mb-1">
                {interviewForm.mode === 'online' ? 'Link phòng họp' : 'Địa chỉ văn phòng'}
              </label>
              <input
                type="text"
                required
                value={interviewForm.locationOrLink}
                onChange={(e) => setInterviewForm((prev) => ({ ...prev, locationOrLink: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-gray-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-200 mb-1">Ghi chú thêm (tuỳ chọn)</label>
              <textarea
                rows={2}
                value={interviewForm.note || ''}
                onChange={(e) => setInterviewForm((prev) => ({ ...prev, note: e.target.value }))}
                placeholder="Ví dụ: Chuẩn bị giới thiệu 1 dự án nổi bật..."
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-gray-900 dark:text-slate-100"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInterviewApp(null)}
                className="cursor-pointer px-4 py-2 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-slate-200"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={sendingInterview}
                className="cursor-pointer px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold disabled:opacity-50"
              >
                {sendingInterview ? 'Đang gửi...' : 'Xác nhận & gửi thư mời'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* AI CANDIDATE COMPARISON MATRIX MODAL */}
      {compareModalOpen && comparisonResult && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-indigo-200 dark:border-slate-800 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-indigo-50/80 to-pink-50/60 dark:from-slate-900 dark:to-slate-900">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-extrabold uppercase mb-1">
                  AI Decision Matrix · {comparisonResult.rows.length} ứng viên
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
                  📊 Ma Trận So Sánh Ứng Viên &amp; Gợi Ý Phỏng Vấn Chuyên Sâu
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const dateStamp = new Date().toISOString().slice(0, 10);
                    exportToExcel(`ma-tran-so-sanh-ung-vien-${dateStamp}.xls`, [
                      {
                        name: 'Ma_tran_so_sanh',
                        headers: [
                          'Ứng viên',
                          'Vị trí ứng tuyển',
                          'Điểm phù hợp AI',
                          'Kỹ năng cốt lõi',
                          'Kinh nghiệm thực tế',
                          'Điểm yếu cần lưu ý',
                          'Câu hỏi phỏng vấn 1',
                          'Câu hỏi phỏng vấn 2',
                          'Câu hỏi phỏng vấn 3',
                        ],
                        rows: comparisonResult.rows.map((r) => [
                          r.name,
                          r.jobTitle,
                          r.fitScore,
                          r.coreSkills.join(', '),
                          r.practicalExperience,
                          r.weaknessesToNote,
                          r.deepInterviewQuestions[0] || '',
                          r.deepInterviewQuestions[1] || '',
                          r.deepInterviewQuestions[2] || '',
                        ]),
                      },
                    ]);
                    showToast('📥 Đã xuất file Excel Ma trận so sánh ứng viên!');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  📥 Xuất Excel
                </button>
                <button
                  type="button"
                  onClick={() => setCompareModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              {/* Executive AI Summary */}
              <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 text-xs sm:text-sm space-y-1">
                <div className="font-extrabold text-indigo-800 dark:text-indigo-300 flex items-center gap-2">
                  <span>🧠</span>
                  <span>Khuyến nghị từ AI (Đề xuất ưu tiên: {comparisonResult.recommendedCandidateName})</span>
                </div>
                <p className="text-gray-700 dark:text-slate-200 leading-relaxed">{comparisonResult.summary}</p>
              </div>

              {/* Comparison Table */}
              <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-slate-800/80 border-b border-gray-200 dark:border-slate-700 text-[11px] font-bold text-gray-600 dark:text-slate-300 uppercase">
                      <th className="py-3 px-4">Ứng viên</th>
                      <th className="py-3 px-4 whitespace-nowrap">Điểm AI</th>
                      <th className="py-3 px-4">Kỹ năng cốt lõi</th>
                      <th className="py-3 px-4">Kinh nghiệm thực tế</th>
                      <th className="py-3 px-4">Điểm yếu cần lưu ý</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {comparisonResult.rows.map((row) => (
                      <tr key={row.id} className="align-top hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                        <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white whitespace-nowrap">
                          <div>{row.name}</div>
                          <div className="text-[11px] font-normal text-gray-500">{row.jobTitle}</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-full bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-black border border-pink-200 dark:border-pink-800">
                            {row.fitScore}/100
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1">
                            {row.coreSkills.map((sk, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 font-semibold text-[11px]"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-gray-700 dark:text-slate-300 leading-relaxed min-w-[200px]">
                          {row.practicalExperience}
                        </td>
                        <td className="py-3.5 px-4 text-amber-800 dark:text-amber-300 leading-relaxed min-w-[200px]">
                          {row.weaknessesToNote}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 3 Deep Interview Questions per Candidate */}
              <div className="space-y-3">
                <h4 className="text-sm font-extrabold text-gray-900 dark:text-white">
                  🎙️ 3 Câu hỏi phỏng vấn chuyên sâu riêng cho từng ứng viên
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {comparisonResult.rows.map((row) => (
                    <div
                      key={row.id}
                      className="p-4 rounded-2xl bg-gray-50/80 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-gray-200/70 dark:border-slate-700 pb-2">
                        <span className="font-extrabold text-gray-900 dark:text-white">{row.name}</span>
                        <span className="text-[11px] font-bold text-pink-600 dark:text-pink-400">
                          {row.fitScore}/100
                        </span>
                      </div>
                      <ol className="list-decimal pl-4 space-y-1.5 text-gray-700 dark:text-slate-300 leading-relaxed">
                        {row.deepInterviewQuestions.map((q, qIdx) => (
                          <li key={qIdx}>{q}</li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-gray-100 dark:border-slate-800 flex justify-end bg-gray-50/70 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-gray-900 dark:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIP REQUIRED MODAL FOR AI COMPARISON MATRIX */}
      {showVipRequiredModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-pink-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-amber-400 to-pink-600 text-white flex items-center justify-center text-2xl shadow-md">
              👑
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold uppercase mb-1">
                Đặc quyền Gói VIP Doanh Nghiệp
              </span>
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">
                Nâng cấp VIP để dùng Ma trận so sánh AI
              </h3>
              <p className="text-xs text-gray-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                Tính năng chọn 3–5 ứng viên để AI lập bảng đối chiếu năng lực, chỉ ra điểm yếu cần lưu ý và tạo 3 câu hỏi phỏng vấn chuyên sâu riêng cho từng người chỉ áp dụng từ <strong>Gói VIP Doanh Nghiệp</strong> trở lên.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowVipRequiredModal(false)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                Để sau
              </button>
              <Link
                href="/goi-vip/doanh-nghiep"
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-rose-500 text-white text-xs font-bold shadow-md text-center"
              >
                👑 Xem Gói VIP Doanh Nghiệp →
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
