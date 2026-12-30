'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/common/Table';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PermissionModal } from './PermissionModal';
import { User, Role, UserStatus, AllowedPortal } from '@/types/common';

interface UserFullDetails {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  fullName?: string;
  phone?: string;
  isVerified?: boolean;
  allowedPortals?: AllowedPortal[];
  permissionAuditLogs?: Array<{
    adminId: string;
    targetUserId: string;
    grantedPortals: AllowedPortal[];
    timestamp: string;
  }>;
  companyName?: string;
  taxCode?: string;
  licenseNumber?: string;
  licenseFileUrl?: string;
  companyAddress?: string;
  industry?: string;
  employeeScale?: string;
  website?: string;
  title?: string;
  location?: string;
  bio?: string;
  skills?: string;
  experience?: string;
  education?: string;
  cv?: {
    name: string;
    size: string;
    uploadedAt: string;
    mimeType?: string;
    base64?: string;
    extractedText?: string;
  } | null;
  aiEvaluation?: {
    cvScore?: number;
    cvLevel?: string;
    cvSummary?: string;
  } | null;
  aiConsent?: {
    accepted: boolean;
    acceptedAt?: string | null;
    revokedAt?: string | null;
    policyVersion?: string;
  } | null;
  recruiterTermsConsent?: {
    accepted: boolean;
    acceptedAt?: string | null;
    revokedAt?: string | null;
    policyVersion?: string;
  } | null;
  vipSummary?: {
    hasActiveVip: boolean;
    activeVip?: {
      transactionCode: string;
      packageId: string;
      packageName: string;
      cycleLabel: string;
      finalPrice: number;
      activatedAt: string;
      expiresAt: string;
      remainingDays: number;
    } | null;
    recentTransactions?: Array<{
      transactionCode: string;
      packageName: string;
      finalPrice: number;
      status: string;
      createdAt: string;
      note?: string;
    }>;
  };
  wallet?: {
    walletBalance: number;
    bankAccount: {
      bankName: string;
      accountNumber: string;
      accountHolder: string;
      updatedAt?: string | null;
    } | null;
    walletTransactions: Array<{
      id: string;
      type: string;
      amount: number;
      description: string;
      status: string;
      bankInfo?: string;
      createdAt: string;
    }>;
  };
  jobsCount?: number;
  applicationsCount?: number;
  createdAt?: string | null;
}

export interface UserTableProps {
  users: User[];
  initialRole?: RoleTab;
  onToggleStatus: (userId: string) => Promise<unknown>;
  onDeleteUser: (userId: string) => Promise<unknown>;
  onUpdatePermissions: (userId: string, allowedPortals: AllowedPortal[]) => Promise<unknown>;
}

type RoleTab = 'ALL' | 'Candidate' | 'Recruiter' | 'Admin';
type StatusFilter = 'ALL' | 'Active' | 'Banned' | 'Inactive';

export const UserTable: React.FC<UserTableProps> = ({ users, initialRole = 'ALL', onToggleStatus, onDeleteUser, onUpdatePermissions }) => {
  // Filtering & Search states
  const [activeTab, setActiveTab] = useState<RoleTab>(initialRole);

  useEffect(() => {
    setActiveTab(initialRole);
  }, [initialRole]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Confirmation dialog states
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [dialogAction, setDialogAction] = useState<'toggle' | 'delete'>('toggle');
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Permission modal states
  const [permUser, setPermUser] = useState<User | null>(null);
  const [isPermModalOpen, setIsPermModalOpen] = useState(false);

  // Full details inspection modal states
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [userDetails, setUserDetails] = useState<UserFullDetails | null>(null);

  // Admin VIP intervention states
  const [vipActionPkg, setVipActionPkg] = useState<string>('cand-pro|VIP Pro AI|1 Tháng|199000');
  const [vipActionReason, setVipActionReason] = useState<string>('');
  const [vipRefundToWallet, setVipRefundToWallet] = useState<boolean>(true);
  const [vipRefundAmount, setVipRefundAmount] = useState<string>('');
  const [vipActionLoading, setVipActionLoading] = useState<boolean>(false);
  const [vipActionFeedback, setVipActionFeedback] = useState<string | null>(null);

  // Admin Edit Profile states
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    companyName: '',
    taxCode: '',
    companyAddress: '',
    title: '',
    location: '',
    skills: '',
  });

  const handleInspectUser = async (u: User) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setUserDetails(null);
    setVipActionFeedback(null);
    setVipActionReason('');
    setVipActionPkg(
      u.role === 'Recruiter'
        ? 'basic|Gói Cơ Bản (NTD)|30 ngày|1500000'
        : 'cand-pro|VIP Pro AI|1 Tháng|199000'
    );
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(u.id)}/details`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        setDetailError(json?.message || 'Không thể tải thông tin chi tiết tài khoản');
      } else {
        setUserDetails(json.data);
        setVipRefundAmount(String(json.data?.vipSummary?.activeVip?.finalPrice ?? 0));
        setEditingProfile(false);
        setProfileForm({
          fullName: json.data?.fullName || '',
          phone: json.data?.phone || '',
          companyName: json.data?.companyName || '',
          taxCode: json.data?.taxCode || '',
          companyAddress: json.data?.companyAddress || '',
          title: json.data?.title || '',
          location: json.data?.location || '',
          skills: json.data?.skills || '',
        });
      }
    } catch {
      setDetailError('Lỗi kết nối máy chủ khi tra cứu tài khoản');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAdminVipAction = async (action: 'activate' | 'cancel') => {
    if (!userDetails) return;
    setVipActionLoading(true);
    setVipActionFeedback(null);
    try {
      const [packageId, packageName, cycleLabel, priceStr] = vipActionPkg.split('|');
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userDetails.id)}/vip`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          action === 'activate'
            ? {
                action: 'activate',
                packageId,
                packageName,
                cycleLabel,
                price: Number(priceStr || 0),
                reason: vipActionReason,
              }
            : {
                action: 'cancel',
                transactionCode: userDetails.vipSummary?.activeVip?.transactionCode,
                refundToWallet: vipRefundToWallet,
                refundAmount: Number(vipRefundAmount || 0),
                reason: vipActionReason,
              }
        ),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setVipActionFeedback(`❌ ${json?.message || 'Không thể thực hiện thao tác gói VIP.'}`);
        return;
      }
      setUserDetails((prev) =>
        prev
          ? {
              ...prev,
              vipSummary: json.data?.vipSummary || prev.vipSummary,
              wallet: json.data?.wallet || prev.wallet,
            }
          : prev
      );
      setVipRefundAmount(String(json.data?.vipSummary?.activeVip?.finalPrice ?? 0));
      setVipActionReason('');
      setVipActionFeedback(json.message);
    } catch {
      setVipActionFeedback('Lỗi kết nối máy chủ khi can thiệp gói VIP.');
    } finally {
      setVipActionLoading(false);
    }
  };

  const handleAdminSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userDetails) return;
    setSavingProfile(true);
    setVipActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userDetails.id)}/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        setUserDetails((prev) => (prev ? { ...prev, ...profileForm } : prev));
        setEditingProfile(false);
        setVipActionFeedback(json.message || 'Đã cập nhật hồ sơ.');
      } else {
        setVipActionFeedback(json?.message || 'Không thể cập nhật hồ sơ.');
      }
    } catch {
      setVipActionFeedback('Lỗi kết nối máy chủ khi lưu hồ sơ.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Compute Role counts
  const counts = useMemo(() => {
    const candidate = users.filter((u) => u.role === 'Candidate').length;
    const recruiter = users.filter((u) => u.role === 'Recruiter').length;
    const admin = users.filter((u) => u.role === 'Admin').length;
    return {
      all: users.length,
      candidate,
      recruiter,
      admin,
    };
  }, [users]);

  // Active status counts per role for stats cards
  const statsSummary = useMemo(() => {
    const activeCandidates = users.filter((u) => u.role === 'Candidate' && u.status === 'Active').length;
    const bannedCandidates = users.filter((u) => u.role === 'Candidate' && u.status === 'Banned').length;

    const activeRecruiters = users.filter((u) => u.role === 'Recruiter' && u.status === 'Active').length;
    const inactiveRecruiters = users.filter((u) => u.role === 'Recruiter' && (u.status === 'Inactive' || u.status === 'Banned')).length;

    const activeAdmins = users.filter((u) => u.role === 'Admin').length;

    return {
      activeCandidates,
      bannedCandidates,
      activeRecruiters,
      inactiveRecruiters,
      activeAdmins,
    };
  }, [users]);

  // Filtered Users List
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      // 1. Filter by Role Tab
      if (activeTab !== 'ALL' && user.role !== activeTab) {
        return false;
      }
      // 2. Filter by Status
      if (statusFilter !== 'ALL' && user.status !== statusFilter) {
        return false;
      }
      // 3. Search query filter
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase().trim();
        const matchEmail = (user.email || '').toLowerCase().includes(query);
        const matchId = (user.id || '').toLowerCase().includes(query);
        return matchEmail || matchId;
      }
      return true;
    });
  }, [users, activeTab, statusFilter, searchTerm]);

  const handleOpenConfirm = (user: User) => {
    setSelectedUser(user);
    setIsDialogOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!selectedUser) return;
    setIsLoading(true);
    try {
      await onToggleStatus(selectedUser.id);
    } finally {
      setIsLoading(false);
      setIsDialogOpen(false);
      setSelectedUser(null);
    }
  };

  const renderRoleBadge = (role: Role) => {
    switch (role) {
      case 'Admin':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold rounded-lg shadow-sm whitespace-nowrap">
            <span>🛡️</span> Admin
          </span>
        );
      case 'Recruiter':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold rounded-lg shadow-sm whitespace-nowrap">
            <span>🏢</span> Nhà Tuyển Dụng
          </span>
        );
      case 'Candidate':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold rounded-lg shadow-sm whitespace-nowrap">
            <span>👤</span> Ứng Viên
          </span>
        );
    }
  };

  const renderStatusBadge = (status: UserStatus) => {
    switch (status) {
      case 'Active':
        return <Badge variant="success">Hoạt động (Active)</Badge>;
      case 'Banned':
        return <Badge variant="danger">Đã khóa (Banned)</Badge>;
      default:
        return <Badge variant="warning">Ngừng (Inactive)</Badge>;
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* ── 1. PHÂN LOẠI 3 NHÓM NGƯỜI DÙNG STATS CARDS ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* CARD 1: ỨNG VIÊN */}
        <div
          onClick={() => setActiveTab('Candidate')}
          className={`p-5 rounded-3xl border transition-all cursor-pointer shadow-sm ${
            activeTab === 'Candidate'
              ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 ring-2 ring-emerald-500/20'
              : 'bg-white dark:bg-slate-900 border-gray-200/80 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl font-bold">
              👤
            </span>
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{counts.candidate}</span>
          </div>
          <div className="mt-3">
            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">Ứng Viên (Candidate)</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
              {statsSummary.activeCandidates} tài khoản đang mở · {statsSummary.bannedCandidates} bị khóa
            </p>
          </div>
        </div>

        {/* CARD 2: NHÀ TUYỂN DỤNG */}
        <div
          onClick={() => setActiveTab('Recruiter')}
          className={`p-5 rounded-3xl border transition-all cursor-pointer shadow-sm ${
            activeTab === 'Recruiter'
              ? 'bg-blue-50/90 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 ring-2 ring-blue-500/20'
              : 'bg-white dark:bg-slate-900 border-gray-200/80 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xl font-bold">
              🏢
            </span>
            <span className="text-2xl font-black text-blue-600 dark:text-blue-400">{counts.recruiter}</span>
          </div>
          <div className="mt-3">
            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">Nhà Tuyển Dụng (Recruiter)</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
              {statsSummary.activeRecruiters} tài khoản hoạt động · {statsSummary.inactiveRecruiters} chưa duyệt/khóa
            </p>
          </div>
        </div>

        {/* CARD 3: QUẢN TRỊ VIÊN (ADMIN) */}
        <div
          onClick={() => setActiveTab('Admin')}
          className={`p-5 rounded-3xl border transition-all cursor-pointer shadow-sm ${
            activeTab === 'Admin'
              ? 'bg-rose-50/90 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 ring-2 ring-rose-500/20'
              : 'bg-white dark:bg-slate-900 border-gray-200/80 dark:border-slate-800 hover:border-rose-200 dark:hover:border-rose-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center text-xl font-bold">
              🛡️
            </span>
            <span className="text-2xl font-black text-rose-600 dark:text-rose-400">{counts.admin}</span>
          </div>
          <div className="mt-3">
            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">Quản Trị Viên (Admin)</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
              {statsSummary.activeAdmins} tài khoản có toàn quyền quản trị hệ thống
            </p>
          </div>
        </div>
      </div>

      {/* ── 2. TABS CHỌN 3 LOẠI NGƯỜI DÙNG & BỘ LỌC TÌM KIẾM ── */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-sm space-y-5">
        
        {/* Role Tabs Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
          <div className="flex flex-wrap bg-gray-100/80 dark:bg-slate-800 p-1.5 rounded-2xl gap-1.5 border border-gray-200/50 dark:border-slate-700/50">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                activeTab === 'ALL'
                  ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Tất cả người dùng ({counts.all})
            </button>

            <button
              onClick={() => setActiveTab('Candidate')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                activeTab === 'Candidate'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
              }`}
            >
              <span>👤 Ứng Viên ({counts.candidate})</span>
            </button>

            <button
              onClick={() => setActiveTab('Recruiter')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                activeTab === 'Recruiter'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50'
              }`}
            >
              <span>🏢 Nhà Tuyển Dụng ({counts.recruiter})</span>
            </button>

            <button
              onClick={() => setActiveTab('Admin')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                activeTab === 'Admin'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50'
              }`}
            >
              <span>🛡️ Admin ({counts.admin})</span>
            </button>
          </div>

          <span className="text-xs font-semibold text-gray-500 dark:text-slate-400">
            Hiển thị: <strong className="text-gray-800 dark:text-slate-200">{filteredUsers.length}</strong> / {users.length} tài khoản
          </span>
        </div>

        {/* Search Input & Status Filter Dropdown */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative w-full sm:w-96">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo Email hoặc User ID..."
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
            <svg
              className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600 dark:text-slate-300"
              >
                ✕
              </button>
            )}
          </div>

          {/* Status Select Filter */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 whitespace-nowrap">Trạng thái:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="px-3.5 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-bold text-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="Active">Hoạt động (Active)</option>
              <option value="Banned">Đã khóa (Banned)</option>
              <option value="Inactive">Tạm ngưng (Inactive)</option>
            </select>
          </div>
        </div>

        {/* ── 3. USER TABLE ── */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="hidden 2xl:table-cell">User ID</TableHead>
              <TableHead>Email tài khoản</TableHead>
              <TableHead>Vai trò</TableHead>
              <TableHead>Điều khoản AI</TableHead>
              <TableHead>Gói VIP</TableHead>
              <TableHead className="hidden xl:table-cell">Ngày đăng ký</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Quản lý</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-gray-400 dark:text-slate-500 text-xs">
                  Không tìm thấy người dùng nào phù hợp với bộ lọc.
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="hidden 2xl:table-cell font-mono text-xs text-gray-500 dark:text-slate-400 max-w-[140px] truncate" title={user.id}>{user.id}</TableCell>
                  <TableCell className="font-bold text-gray-900 dark:text-white">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {user.email.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span className="truncate block max-w-[160px] sm:max-w-[220px] xl:max-w-[260px]" title={user.email}>{user.email}</span>
                        {/* Hiển thị cổng được phép nếu đã phân quyền tùy chỉnh */}
                        {user.allowedPortals && user.allowedPortals.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-0.5">
                            {user.allowedPortals.map((p) => (
                              <span key={p} className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                {p === 'admin' ? '🛡️ Admin' : p === 'recruiter' ? '🏢 NTD' : '👤 ỨV'}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{renderRoleBadge(user.role)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {user.role === 'Candidate' ? (
                      user.aiConsent?.accepted ? (
                        <div className="inline-flex flex-col">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 w-fit whitespace-nowrap">
                            ✓ Đã đồng ý ({user.aiConsent.policyVersion || 'v3.4'})
                          </span>
                          {user.aiConsent.acceptedAt && (
                            <span className="text-[10px] text-gray-400 mt-0.5">
                              {formatDate(user.aiConsent.acceptedAt)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 whitespace-nowrap">
                          ✗ Chưa đồng ý
                        </span>
                      )
                    ) : user.role === 'Recruiter' ? (
                      user.recruiterTermsConsent?.accepted ? (
                        <div className="inline-flex flex-col">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 w-fit whitespace-nowrap">
                            ✓ Đã đồng ý NTD ({user.recruiterTermsConsent.policyVersion || 'v1.0'})
                          </span>
                          {user.recruiterTermsConsent.acceptedAt && (
                            <span className="text-[10px] text-gray-400 mt-0.5">
                              {formatDate(user.recruiterTermsConsent.acceptedAt)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 whitespace-nowrap">
                          ✗ Chưa đồng ý NTD
                        </span>
                      )
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {user.role === 'Admin' ? (
                      <span className="text-xs text-gray-400">—</span>
                    ) : user.vipStatus?.hasActiveVip && user.vipStatus.activeVip ? (
                      <div className="inline-flex flex-col">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800 w-fit whitespace-nowrap">
                          👑 {user.vipStatus.activeVip.packageName}
                        </span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                          Còn {user.vipStatus.activeVip.remainingDays} ngày (hết hạn {formatDate(user.vipStatus.activeVip.expiresAt)})
                        </span>
                      </div>
                    ) : user.vipStatus?.latestTransaction ? (
                      <div className="inline-flex flex-col">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-slate-700 w-fit whitespace-nowrap">
                          {user.vipStatus.latestTransaction.status === 'CANCELLED' ? 'Đã hủy' : 'Hết hạn / Lỗi'}
                        </span>
                        <span className="text-[10px] text-gray-400 mt-0.5 truncate max-w-[140px]">
                          {user.vipStatus.latestTransaction.packageName}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11px] text-gray-400 whitespace-nowrap">Chưa mua gói</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden xl:table-cell text-xs text-gray-500 dark:text-slate-400 whitespace-nowrap">{formatDate(user.createdAt)}</TableCell>
                  <TableCell>{renderStatusBadge(user.status)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleInspectUser(user)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                        title="Xem toàn bộ thông tin & giấy phép"
                      >
                        👁️ Chi tiết
                      </button>
                      {user.role !== 'Admin' ? (
                        <>
                          {/* Nút phân quyền cổng đăng nhập */}
                          <button
                            onClick={() => { setPermUser(user); setIsPermModalOpen(true); }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 transition-colors"
                            title="Phân quyền cổng đăng nhập"
                          >
                            🔐 Phân quyền
                          </button>
                          <Button
                            variant={user.status === 'Active' ? 'danger' : 'outline'}
                            size="sm"
                            onClick={() => {
                              setDialogAction('toggle');
                              handleOpenConfirm(user);
                            }}
                          >
                            {user.status === 'Active' ? 'Khóa tài khoản' : 'Mở khóa'}
                          </Button>
                          <button
                            type="button"
                            onClick={() => {
                              setDialogAction('delete');
                              handleOpenConfirm(user);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors cursor-pointer"
                            title="Xóa vĩnh viễn tài khoản"
                          >
                            🗑️ Xóa
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] font-semibold text-gray-400 dark:text-slate-500 italic">Tài khoản bảo vệ</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* CONFIRM LOCK/UNLOCK/DELETE MODAL */}
      {selectedUser && (
        <ConfirmDialog
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          onConfirm={async () => {
            if (!selectedUser) return;
            setIsLoading(true);
            try {
              if (dialogAction === 'delete') {
                await onDeleteUser(selectedUser.id);
              } else {
                await onToggleStatus(selectedUser.id);
              }
              setIsDialogOpen(false);
            } finally {
              setIsLoading(false);
            }
          }}
          isLoading={isLoading}
          type={dialogAction === 'delete' || selectedUser.status === 'Active' ? 'danger' : 'warning'}
          title={
            dialogAction === 'delete'
              ? 'Xác nhận xóa tài khoản'
              : selectedUser.status === 'Active'
              ? 'Xác nhận khóa tài khoản'
              : 'Xác nhận mở khóa tài khoản'
          }
          message={
            dialogAction === 'delete'
              ? `Bạn có chắc chắn muốn XÓA VĨNH VIỄN tài khoản "${selectedUser.email}" (${selectedUser.role}) khỏi hệ thống không? Hành động này không thể hoàn tác.`
              : `Bạn có chắc chắn muốn ${
                  selectedUser.status === 'Active' ? 'KHÓA' : 'MỞ KHÓA'
                } tài khoản thuộc vai trò "${selectedUser.role}" (${selectedUser.email}) không?`
          }
        />
      )}

      {/* PERMISSION MODAL */}
      <PermissionModal
        user={permUser}
        isOpen={isPermModalOpen}
        onClose={() => { setIsPermModalOpen(false); setPermUser(null); }}
        onSave={onUpdatePermissions}
      />

      {/* FULL ACCOUNT & LICENSE DETAILS MODAL */}
      {detailModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                  Hồ Sơ Chi Tiết &amp; Giấy Phép Tài Khoản
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Tra cứu toàn bộ thông tin định danh, eKYC/giấy phép kinh doanh và CV lưu trên MongoDB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {detailLoading ? (
                <div className="py-12 text-center text-gray-500 font-semibold">Đang tải dữ liệu từ MongoDB...</div>
              ) : detailError ? (
                <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 font-semibold">
                  ⚠️ {detailError}
                </div>
              ) : userDetails ? (
                <>
                  {/* Basic Identity + Admin Edit Profile */}
                  <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-gray-800 dark:text-slate-200 uppercase text-[11px]">
                        Thông tin định danh tài khoản
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingProfile((prev) => !prev)}
                        className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-[11px] font-bold cursor-pointer hover:border-pink-400"
                      >
                        {editingProfile ? 'Hủy chỉnh sửa' : 'Chỉnh sửa hồ sơ'}
                      </button>
                    </div>

                    {editingProfile ? (
                      <form onSubmit={handleAdminSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-gray-500 mb-1">Họ tên / Người đại diện</label>
                          <input
                            type="text"
                            value={profileForm.fullName}
                            onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                            className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700"
                          />
                        </div>
                        <div>
                          <label className="block text-gray-500 mb-1">Số điện thoại</label>
                          <input
                            type="text"
                            value={profileForm.phone}
                            onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                            className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700"
                          />
                        </div>
                        {userDetails.role === 'Recruiter' ? (
                          <>
                            <div>
                              <label className="block text-gray-500 mb-1">Tên công ty</label>
                              <input
                                type="text"
                                value={profileForm.companyName}
                                onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })}
                                className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700"
                              />
                            </div>
                            <div>
                              <label className="block text-gray-500 mb-1">Mã số thuế</label>
                              <input
                                type="text"
                                value={profileForm.taxCode}
                                onChange={(e) => setProfileForm({ ...profileForm, taxCode: e.target.value })}
                                className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-gray-500 mb-1">Địa chỉ doanh nghiệp</label>
                              <input
                                type="text"
                                value={profileForm.companyAddress}
                                onChange={(e) => setProfileForm({ ...profileForm, companyAddress: e.target.value })}
                                className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700"
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <div>
                              <label className="block text-gray-500 mb-1">Chức danh</label>
                              <input
                                type="text"
                                value={profileForm.title}
                                onChange={(e) => setProfileForm({ ...profileForm, title: e.target.value })}
                                className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700"
                              />
                            </div>
                            <div>
                              <label className="block text-gray-500 mb-1">Khu vực</label>
                              <input
                                type="text"
                                value={profileForm.location}
                                onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                                className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-gray-500 mb-1">Kỹ năng</label>
                              <input
                                type="text"
                                value={profileForm.skills}
                                onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })}
                                className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700"
                              />
                            </div>
                          </>
                        )}
                        <div className="sm:col-span-2 flex justify-end pt-1">
                          <button
                            type="submit"
                            disabled={savingProfile}
                            className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold cursor-pointer disabled:opacity-50"
                          >
                            {savingProfile ? 'Đang lưu...' : 'Lưu thông tin hồ sơ'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <span className="text-gray-400 block">User ID</span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white break-all">{userDetails.id}</span>
                        </div>
                    <div>
                      <span className="text-gray-400 block">Email</span>
                      <span className="font-bold text-gray-900 dark:text-white">{userDetails.email}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block">Họ và tên</span>
                      <span className="font-semibold text-gray-900 dark:text-white">{userDetails.fullName || 'Chưa cập nhật'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block">Số điện thoại</span>
                      <span className="font-mono font-semibold text-gray-900 dark:text-white">{userDetails.phone || 'Chưa cập nhật'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block">Vai trò &amp; Trạng thái</span>
                      <span className="font-bold text-pink-600">
                        {userDetails.role} · {userDetails.status} · {userDetails.isVerified ? '✓ Đã xác thực' : 'Chưa xác thực'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block">Hoạt động hệ thống</span>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {userDetails.jobsCount ?? 0} tin đăng · {userDetails.applicationsCount ?? 0} đơn ứng tuyển
                      </span>
                    </div>
                      </div>
                    )}
                  </div>

                  {/* Business & License Section (for Recruiter or if any business fields exist) */}
                  {(userDetails.role === 'Recruiter' || userDetails.companyName || userDetails.taxCode || userDetails.licenseNumber || userDetails.licenseFileUrl) && (
                    <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-slate-800/70 border border-blue-100 dark:border-slate-700 space-y-3">
                      <h4 className="font-extrabold text-sm text-blue-900 dark:text-blue-300">
                        Thông tin Doanh nghiệp &amp; Giấy phép Kinh doanh (eKYC)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <span className="text-gray-500 block">Tên doanh nghiệp</span>
                          <span className="font-bold text-gray-900 dark:text-white">{userDetails.companyName || 'Chưa cập nhật'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Mã số thuế (MST)</span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white">{userDetails.taxCode || 'Chưa cập nhật'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Số giấy phép KD</span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white">{userDetails.licenseNumber || 'Chưa cập nhật'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Ngành nghề &amp; Quy mô</span>
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {userDetails.industry || '—'} · {userDetails.employeeScale || '—'}
                          </span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-gray-500 block">Địa chỉ &amp; Website</span>
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {userDetails.companyAddress || 'Chưa cập nhật'} {userDetails.website ? `· ${userDetails.website}` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-blue-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-gray-500 font-bold">Điều khoản Nhà tuyển dụng &amp; AI:</span>
                        {userDetails.recruiterTermsConsent?.accepted ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            ✓ Đã đồng ý ĐK NTD ({userDetails.recruiterTermsConsent.policyVersion || 'v1.0'})
                            {userDetails.recruiterTermsConsent.acceptedAt
                              ? ` · ${new Date(userDetails.recruiterTermsConsent.acceptedAt).toLocaleString('vi-VN')}`
                              : ''}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                            ✗ Chưa đồng ý ĐK NTD (không thể mở Talent Pool AI)
                          </span>
                        )}
                      </div>

                      <div className="pt-2 border-t border-blue-100 dark:border-slate-700">
                        <span className="text-gray-500 font-bold block mb-1.5">Tệp Giấy phép đính kèm:</span>
                        {userDetails.licenseFileUrl ? (
                          <div className="space-y-2">
                            {userDetails.licenseFileUrl.startsWith('data:image') || /\.(png|jpe?g|webp)$/i.test(userDetails.licenseFileUrl) ? (
                              <img
                                src={userDetails.licenseFileUrl}
                                alt="Giấy phép kinh doanh"
                                className="max-h-60 rounded-xl border border-gray-200 dark:border-slate-700 object-contain bg-white"
                              />
                            ) : null}
                            <a
                              href={userDetails.licenseFileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={`giay-phep-${userDetails.taxCode || userDetails.id}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                            >
                              📄 Mở / Tải Giấy phép kinh doanh
                            </a>
                          </div>
                        ) : (
                          <span className="text-amber-600 font-semibold">Chưa tải lên tệp giấy phép kinh doanh.</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Candidate Profile & CV */}
                  {(userDetails.role === 'Candidate' || userDetails.cv || userDetails.skills) && (
                    <div className="p-4 rounded-2xl bg-pink-50/40 dark:bg-slate-800/70 border border-pink-100 dark:border-slate-700 space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <h4 className="font-extrabold text-sm text-pink-900 dark:text-pink-300">
                          📄 Hồ sơ Ứng viên &amp; CV đính kèm
                        </h4>
                        {userDetails.aiConsent?.accepted ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            ✓ Đã đồng ý Điều khoản AI ({userDetails.aiConsent.policyVersion || 'v3.4'})
                            {userDetails.aiConsent.acceptedAt ? ` · ${new Date(userDetails.aiConsent.acceptedAt).toLocaleString('vi-VN')}` : ''}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            ✗ Chưa đồng ý Điều khoản AI (không thể dùng AI gợi ý)
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <span className="text-gray-500 block">Chức danh</span>
                          <span className="font-semibold text-gray-900 dark:text-white">{userDetails.title || '—'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Khu vực</span>
                          <span className="font-semibold text-gray-900 dark:text-white">{userDetails.location || '—'}</span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-gray-500 block">Kỹ năng</span>
                          <span className="font-semibold text-gray-900 dark:text-white">{userDetails.skills || '—'}</span>
                        </div>
                      </div>
                      {userDetails.cv ? (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 flex items-center justify-between gap-3">
                          <div>
                            <div className="font-bold text-gray-900 dark:text-white">{userDetails.cv.name}</div>
                            <div className="text-[11px] text-gray-500">
                              {userDetails.cv.size} · Tải lên: {userDetails.cv.uploadedAt}
                              {userDetails.aiEvaluation?.cvScore ? ` · AI Score: ${userDetails.aiEvaluation.cvScore}/100` : ''}
                            </div>
                          </div>
                          {userDetails.cv.base64 && (
                            <a
                              href={userDetails.cv.base64}
                              download={userDetails.cv.name}
                              className="px-3 py-1.5 rounded-lg bg-pink-600 text-white font-bold shrink-0"
                            >
                              Tải CV
                            </a>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-500 block">Ứng viên chưa tải CV lên hệ thống.</span>
                      )}
                    </div>
                  )}

                  {/* VIP Package Status */}
                  {userDetails.role !== 'Admin' && (
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-pink-50/60 to-amber-50/40 dark:from-slate-800/80 dark:to-slate-800/60 border border-pink-100 dark:border-slate-700 space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <h4 className="font-extrabold text-sm text-pink-900 dark:text-pink-300">
                          Tình trạng Gói VIP &amp; Lịch sử đăng ký
                        </h4>
                        {userDetails.vipSummary?.hasActiveVip && userDetails.vipSummary.activeVip ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            ✓ Đang dùng: {userDetails.vipSummary.activeVip.packageName} · Còn{' '}
                            {userDetails.vipSummary.activeVip.remainingDays} ngày
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300">
                            Chưa có gói VIP đang hoạt động
                          </span>
                        )}
                      </div>

                      {userDetails.vipSummary?.activeVip && (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 text-xs flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-gray-900 dark:text-white">
                              {userDetails.vipSummary.activeVip.packageName} ({userDetails.vipSummary.activeVip.cycleLabel})
                            </div>
                            <div className="text-[11px] text-gray-500">
                              Mã GD: {userDetails.vipSummary.activeVip.transactionCode} · Kích hoạt:{' '}
                              {new Date(userDetails.vipSummary.activeVip.activatedAt).toLocaleDateString('vi-VN')}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-extrabold text-pink-600 dark:text-pink-400">
                              {userDetails.vipSummary.activeVip.finalPrice.toLocaleString('vi-VN')}đ
                            </div>
                            <div className="text-[11px] text-gray-500">
                              Hết hạn: {new Date(userDetails.vipSummary.activeVip.expiresAt).toLocaleDateString('vi-VN')}
                            </div>
                          </div>
                        </div>
                      )}

                      {userDetails.vipSummary?.recentTransactions && userDetails.vipSummary.recentTransactions.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-bold text-gray-500 dark:text-slate-400">
                            Giao dịch gói VIP gần nhất:
                          </div>
                          {userDetails.vipSummary.recentTransactions.map((tx) => (
                            <div
                              key={tx.transactionCode}
                              className="text-[11px] flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-gray-100 dark:border-slate-700"
                            >
                              <span className="font-semibold text-gray-800 dark:text-slate-200">
                                {tx.packageName} <span className="font-mono text-gray-400">({tx.transactionCode})</span>
                              </span>
                              <span className="text-gray-500">
                                {tx.finalPrice.toLocaleString('vi-VN')}đ ·{' '}
                                <strong
                                  className={
                                    tx.status === 'COMPLETED'
                                      ? 'text-emerald-600'
                                      : tx.status === 'CANCELLED'
                                      ? 'text-amber-600'
                                      : 'text-rose-600'
                                  }
                                >
                                  {tx.status === 'COMPLETED'
                                    ? 'Hoàn tất'
                                    : tx.status === 'CANCELLED'
                                    ? 'Đã hủy'
                                    : tx.status}
                                </strong>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Ví tiền hoàn & Tài khoản ngân hàng */}
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-100 dark:border-slate-700 text-xs flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-gray-800 dark:text-slate-200">
                            Ví tiền hoàn:{' '}
                            <span className="text-emerald-600 dark:text-emerald-400 font-black">
                              {(userDetails.wallet?.walletBalance || 0).toLocaleString('vi-VN')}đ
                            </span>
                          </div>
                          <div className="text-[11px] text-gray-500 mt-0.5">
                            {userDetails.wallet?.bankAccount?.accountNumber
                              ? `TK nhận hoàn: ${userDetails.wallet.bankAccount.bankName} · ${userDetails.wallet.bankAccount.accountNumber} (${userDetails.wallet.bankAccount.accountHolder})`
                              : 'Chưa liên kết TK ngân hàng (tiền hoàn sẽ lưu giữ tại Ví)'}
                          </div>
                        </div>
                      </div>

                      {/* Admin Can thiệp đăng ký / hủy gói VIP */}
                      <div className="pt-2 border-t border-pink-100 dark:border-slate-700 space-y-2.5">
                        <div className="text-[11px] font-extrabold text-gray-700 dark:text-slate-200 uppercase">
                          Admin Can Thiệp Gói VIP (Khi người dùng / NTD gặp lỗi)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <select
                            value={vipActionPkg}
                            onChange={(e) => setVipActionPkg(e.target.value)}
                            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-semibold"
                          >
                            {userDetails.role === 'Recruiter' ? (
                              <>
                                <option value="trial|Dùng Thử VIP (NTD)|7 ngày|199000">Dùng Thử VIP 7 ngày (199.000đ)</option>
                                <option value="basic|Gói Cơ Bản (NTD)|30 ngày|1500000">Gói Cơ Bản 30 ngày (1.500.000đ)</option>
                                <option value="pro|Gói Chuyên Nghiệp (NTD)|30 ngày|3200000">Gói Chuyên Nghiệp 30 ngày (3.200.000đ)</option>
                                <option value="enterprise|Gói Doanh Nghiệp (NTD)|30 ngày|6500000">Gói Doanh Nghiệp 30 ngày (6.500.000đ)</option>
                              </>
                            ) : (
                              <>
                                <option value="cand-trial|Dùng Thử Ứng Viên|7 ngày|29000">Dùng Thử Ứng Viên 7 ngày (29.000đ)</option>
                                <option value="cand-pro|VIP Pro AI|1 Tháng|199000">VIP Pro AI 1 Tháng (199.000đ)</option>
                                <option value="cand-ultimate|VIP Ultimate|1 Tháng|499000">VIP Ultimate 1 Tháng (499.000đ)</option>
                              </>
                            )}
                          </select>
                          <input
                            type="text"
                            value={vipActionReason}
                            onChange={(e) => setVipActionReason(e.target.value)}
                            placeholder="Lý do can thiệp (ghi Audit Log)..."
                            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={vipActionLoading}
                            onClick={() => handleAdminVipAction('activate')}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            {vipActionLoading ? 'Đang xử lý...' : 'Admin Đăng ký / Kích hoạt gói này'}
                          </button>

                          {userDetails.vipSummary?.hasActiveVip && (
                            <button
                              type="button"
                              disabled={vipActionLoading}
                              onClick={() => handleAdminVipAction('cancel')}
                              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              Admin Hủy gói đang dùng
                            </button>
                          )}
                        </div>

                        {userDetails.vipSummary?.hasActiveVip && (
                          <div className="flex flex-wrap items-center gap-3 p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-rose-100 dark:border-slate-700 text-[11px]">
                            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={vipRefundToWallet}
                                onChange={(e) => setVipRefundToWallet(e.target.checked)}
                                className="accent-pink-600"
                              />
                              <span>Hoàn tiền vào Ví khi Admin hủy gói</span>
                            </label>
                            {vipRefundToWallet && (
                              <div className="flex items-center gap-1.5">
                                <span>Số tiền hoàn (đ):</span>
                                <input
                                  type="number"
                                  min={0}
                                  value={vipRefundAmount}
                                  onChange={(e) => setVipRefundAmount(e.target.value)}
                                  className="w-28 px-2 py-1 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-bold"
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {vipActionFeedback && (
                          <div className="text-xs font-semibold text-gray-800 dark:text-slate-200">
                            {vipActionFeedback}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Permission Audit Logs */}
                  {userDetails.permissionAuditLogs && userDetails.permissionAuditLogs.length > 0 && (
                    <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700 space-y-2">
                      <h4 className="font-bold text-gray-900 dark:text-white">🛡️ Nhật ký phân quyền gần nhất</h4>
                      {userDetails.permissionAuditLogs.slice(0, 5).map((log, idx) => (
                        <div key={idx} className="text-[11px] text-gray-600 dark:text-slate-300">
                          • Admin <strong>{log.adminId}</strong> cấp cổng [{log.grantedPortals.join(', ') || 'Mặc định'}] lúc{' '}
                          {new Date(log.timestamp).toLocaleString('vi-VN')}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
