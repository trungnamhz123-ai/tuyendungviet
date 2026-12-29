'use client';

import React, { useState, useMemo } from 'react';
import { ContactTicket, ContactStatus, ContactCategory } from '@/types/common';

interface ContactTableProps {
  contacts: ContactTicket[];
  onUpdateStatus: (id: string, status: ContactStatus, adminNote?: string) => Promise<boolean>;
  onDeleteContact: (id: string) => Promise<boolean>;
}

const CATEGORY_MAP: Record<ContactCategory, { label: string; color: string }> = {
  candidate_support: {
    label: 'Ứng viên & CV',
    color: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  },
  recruiter_service: {
    label: 'Doanh nghiệp',
    color: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
  },
  technical_bug: {
    label: 'Sự cố kỹ thuật',
    color: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  },
  partnership: {
    label: 'Hợp tác đối tác',
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
  other: {
    label: 'Ý kiến khác',
    color: 'bg-gray-50 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
};

const STATUS_MAP: Record<ContactStatus, { label: string; badgeClass: string }> = {
  pending: {
    label: 'Chờ tiếp nhận',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  in_progress: {
    label: 'Đang xử lý',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  },
  resolved: {
    label: 'Đã giải quyết',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
  cancelled: {
    label: 'Đã hủy',
    badgeClass: 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  },
};

export const ContactTable: React.FC<ContactTableProps> = ({
  contacts,
  onUpdateStatus,
  onDeleteContact,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedTicket, setSelectedTicket] = useState<ContactTicket | null>(null);
  const [editingNote, setEditingNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  const filteredContacts = useMemo(() => {
    return contacts.filter((c) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        !searchTerm ||
        (c.ticketId || '').toLowerCase().includes(q) ||
        (c.fullName || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(searchTerm)) ||
        (c.subject || '').toLowerCase().includes(q) ||
        (c.message || '').toLowerCase().includes(q);

      const matchStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchCategory = categoryFilter === 'all' || c.category === categoryFilter;

      return matchSearch && matchStatus && matchCategory;
    });
  }, [contacts, searchTerm, statusFilter, categoryFilter]);

  const stats = useMemo(() => {
    return {
      total: contacts.length,
      pending: contacts.filter((c) => c.status === 'pending').length,
      in_progress: contacts.filter((c) => c.status === 'in_progress').length,
      resolved: contacts.filter((c) => c.status === 'resolved').length,
    };
  }, [contacts]);

  const handleOpenDetail = (ticket: ContactTicket) => {
    setSelectedTicket(ticket);
    setEditingNote(ticket.adminNote || '');
    setActionSuccessMsg(null);
  };

  const handleSaveModal = async () => {
    if (!selectedTicket) return;
    setUpdating(true);
    const success = await onUpdateStatus(selectedTicket.id, selectedTicket.status, editingNote);
    setUpdating(false);
    if (success) {
      setActionSuccessMsg('✓ Đã cập nhật ghi chú & trạng thái thành công!');
      setTimeout(() => setActionSuccessMsg(null), 3000);
    }
  };

  const handleQuickStatusChange = async (id: string, newStatus: ContactStatus) => {
    await onUpdateStatus(id, newStatus);
  };

  return (
    <div className="space-y-6">
      {/* ── STATS CARDS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-gray-500 dark:text-slate-400">Tổng liên hệ</div>
          <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">{stats.total}</div>
          <div className="text-[11px] text-gray-400 mt-0.5">Tất cả yêu cầu gửi về</div>
        </div>

        <div className="bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-bold text-amber-700 dark:text-amber-400">Chờ tiếp nhận</div>
          <div className="text-2xl font-black text-amber-800 dark:text-amber-300 mt-1">{stats.pending}</div>
          <div className="text-[11px] text-amber-600/80 dark:text-amber-400/80 mt-0.5">Cần chuyên viên phản hồi</div>
        </div>

        <div className="bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/40 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-bold text-blue-700 dark:text-blue-400">Đang xử lý</div>
          <div className="text-2xl font-black text-blue-800 dark:text-blue-300 mt-1">{stats.in_progress}</div>
          <div className="text-[11px] text-blue-600/80 dark:text-blue-400/80 mt-0.5">Đang trao đổi tư vấn</div>
        </div>

        <div className="bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Đã giải quyết</div>
          <div className="text-2xl font-black text-emerald-800 dark:text-emerald-300 mt-1">{stats.resolved}</div>
          <div className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">Đã hoàn tất hỗ trợ</div>
        </div>
      </div>

      {/* ── TOOLBAR: SEARCH & FILTER ── */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo Ticket ID, Họ tên, Email, SĐT..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-slate-100 transition-all"
          />
          <svg className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Lọc theo Trạng thái */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">⏳ Chờ tiếp nhận</option>
            <option value="in_progress">🔄 Đang xử lý</option>
            <option value="resolved">✅ Đã giải quyết</option>
            <option value="cancelled">❌ Đã hủy</option>
          </select>

          {/* Lọc theo Chủ đề */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Tất cả chủ đề</option>
            <option value="candidate_support">Ứng viên &amp; CV</option>
            <option value="recruiter_service">Doanh nghiệp</option>
            <option value="technical_bug">Sự cố kỹ thuật</option>
            <option value="partnership">Hợp tác đối tác</option>
            <option value="other">Khác</option>
          </select>
        </div>
      </div>

      {/* ── DATA TABLE ── */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800 text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Mã Sự Vụ</th>
                <th className="py-3.5 px-4">Người Gửi</th>
                <th className="py-3.5 px-4">Chủ Đề</th>
                <th className="py-3.5 px-4">Tiêu Đề &amp; Nội Dung</th>
                <th className="py-3.5 px-4">Trạng Thái</th>
                <th className="py-3.5 px-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400 dark:text-slate-500">
                    <span className="text-3xl block mb-2">📭</span>
                    Không tìm thấy yêu cầu liên hệ nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredContacts.map((ticket) => {
                  const catInfo = CATEGORY_MAP[ticket.category] || CATEGORY_MAP.other;
                  const statusInfo = STATUS_MAP[ticket.status] || STATUS_MAP.pending;
                  const dateStr = new Date(ticket.createdAt).toLocaleDateString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  });

                  return (
                    <tr
                      key={ticket.id}
                      className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40 transition-colors dark:bg-slate-950"
                    >
                      {/* Mã ticket & Thời gian */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/70 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800/60 text-[11px]">
                          {ticket.ticketId}
                        </span>
                        <div className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">
                          {dateStr}
                        </div>
                      </td>

                      {/* Người gửi */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900 dark:text-slate-100 truncate max-w-[160px]">
                          {ticket.fullName}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-slate-400 truncate max-w-[160px]">
                          {ticket.email}
                        </div>
                        {ticket.phone && (
                          <div className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                            {ticket.phone}
                          </div>
                        )}
                      </td>

                      {/* Chủ đề */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${catInfo.color}`}
                        >
                          {catInfo.label}
                        </span>
                      </td>

                      {/* Tiêu đề & Nội dung */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-bold text-gray-800 dark:text-slate-200 truncate" title={ticket.subject}>
                          {ticket.subject}
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-slate-400 line-clamp-1 mt-0.5" title={ticket.message}>
                          {ticket.message}
                        </p>
                        {ticket.adminNote && (
                          <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold truncate">
                            <span>💬 Ghi chú:</span>
                            <span className="truncate">{ticket.adminNote}</span>
                          </div>
                        )}
                      </td>

                      {/* Trạng thái (Quick selector) */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={ticket.status}
                          onChange={(e) => handleQuickStatusChange(ticket.id, e.target.value as ContactStatus)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${statusInfo.badgeClass}`}
                        >
                          <option value="pending">⏳ Chờ tiếp nhận</option>
                          <option value="in_progress">🔄 Đang xử lý</option>
                          <option value="resolved">✅ Đã giải quyết</option>
                          <option value="cancelled">❌ Đã hủy</option>
                        </select>
                      </td>

                      {/* Thao tác */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1">
                        <button
                          onClick={() => handleOpenDetail(ticket)}
                          className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-bold rounded-lg border border-indigo-200 dark:border-indigo-800 text-[11px] transition-colors"
                        >
                          Chi tiết
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Bạn có chắc muốn xóa yêu cầu #${ticket.ticketId}?`)) {
                              onDeleteContact(ticket.id);
                            }
                          }}
                          className="px-2 py-1 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg text-[11px] transition-colors"
                          title="Xóa yêu cầu"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── MODAL: CHI TIẾT SỰ VỤ & PHẢN HỒI LIÊN HỆ ── */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-5 animate-scaleUp">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-gray-100 dark:border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 px-2.5 py-1 rounded border border-indigo-200 dark:border-indigo-800">
                    {selectedTicket.ticketId}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      CATEGORY_MAP[selectedTicket.category]?.color
                    }`}
                  >
                    {CATEGORY_MAP[selectedTicket.category]?.label}
                  </span>
                </div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white mt-2">
                  {selectedTicket.subject}
                </h3>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Thông báo cập nhật thành công */}
            {actionSuccessMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold rounded-xl">
                {actionSuccessMsg}
              </div>
            )}

            {/* Sender Info Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-gray-50 dark:bg-slate-800/60 rounded-2xl text-xs">
              <div>
                <span className="text-gray-400 dark:text-slate-500 block text-[10px] uppercase font-bold">Họ và tên:</span>
                <span className="font-bold text-gray-800 dark:text-slate-100">{selectedTicket.fullName}</span>
              </div>
              <div>
                <span className="text-gray-400 dark:text-slate-500 block text-[10px] uppercase font-bold">Email:</span>
                <a href={`mailto:${selectedTicket.email}`} className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                  {selectedTicket.email}
                </a>
              </div>
              {selectedTicket.phone && (
                <div>
                  <span className="text-gray-400 dark:text-slate-500 block text-[10px] uppercase font-bold">Số điện thoại:</span>
                  <a href={`tel:${selectedTicket.phone}`} className="font-bold text-blue-600 dark:text-blue-400 hover:underline">
                    {selectedTicket.phone}
                  </a>
                </div>
              )}
              <div>
                <span className="text-gray-400 dark:text-slate-500 block text-[10px] uppercase font-bold">Thời gian gửi:</span>
                <span className="text-gray-600 dark:text-slate-300">
                  {new Date(selectedTicket.createdAt).toLocaleString('vi-VN')}
                </span>
              </div>
            </div>

            {/* Message Body */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                Nội dung yêu cầu từ người dùng:
              </label>
              <div className="p-3.5 bg-gray-50 dark:bg-slate-800/80 border border-gray-100 dark:border-slate-800 rounded-2xl text-xs text-gray-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto">
                {selectedTicket.message}
              </div>
            </div>

            {/* Admin Response & Status Edit */}
            <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                  Trạng thái xử lý:
                </label>
                <select
                  value={selectedTicket.status}
                  onChange={(e) =>
                    setSelectedTicket({ ...selectedTicket, status: e.target.value as ContactStatus })
                  }
                  className="px-3 py-1.5 text-xs font-bold rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="pending">⏳ Chờ tiếp nhận</option>
                  <option value="in_progress">🔄 Đang xử lý</option>
                  <option value="resolved">✅ Đã giải quyết</option>
                  <option value="cancelled">❌ Đã hủy</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                  Ghi chú tiến độ / Nội dung phản hồi của Quản trị viên:
                </label>
                <textarea
                  rows={3}
                  value={editingNote}
                  onChange={(e) => setEditingNote(e.target.value)}
                  placeholder="Ví dụ: Đã gọi điện trao đổi trực tiếp, gửi báo giá qua email..."
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setSelectedTicket(null)}
                className="flex-1 py-2.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-colors"
              >
                Đóng
              </button>
              <button
                onClick={handleSaveModal}
                disabled={updating}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                {updating ? 'Đang lưu...' : 'Lưu Thay Đổi ✓'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
