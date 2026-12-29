'use client';

import React, { useState } from 'react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/common/Badge';
import { Input } from '@/components/common/Input';
import { Textarea } from '@/components/common/Textarea';
import { JobItem } from '../data/mockJobs';
import { JobStatusBadge } from './JobStatusBadge';
import { JOB_STATUS, APPLICATION_STATUS } from '@/lib/constants/status';
import { mockApplications, ApplicationItem } from '@/features/applications/data/mockApplications';

export interface JobTableProps {
  jobs: JobItem[];
  onStatusChange: (id: string, status: typeof JOB_STATUS[keyof typeof JOB_STATUS]) => void;
  onRefresh?: () => void;
}

export const JobTable: React.FC<JobTableProps> = ({ jobs, onStatusChange, onRefresh }) => {
  const [selectedJobForApps, setSelectedJobForApps] = useState<JobItem | null>(null);
  const [editingJob, setEditingJob] = useState<JobItem | null>(null);
  const [deleteConfirmJob, setDeleteConfirmJob] = useState<JobItem | null>(null);
  const [applications, setApplications] = useState<ApplicationItem[]>(mockApplications);
  const [savingEdit, setSavingEdit] = useState(false);

  const handleDeleteJob = async (jobId: string) => {
    try {
      await fetch(`/api/jobs/${jobId}`, { method: 'DELETE' });
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Failed to delete job:', err);
    } finally {
      setDeleteConfirmJob(null);
    }
  };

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

  if (!jobs || jobs.length === 0) {
    return <EmptyState title="Chưa có tin tuyển dụng nào" description="Bạn chưa đăng tin tuyển dụng nào trên hệ thống." actionLabel="Tải lại danh sách" onAction={onRefresh} />;
  }

  const formatSalary = (salary: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(salary);
  };

  const getAppsForJob = (jobId: string) => {
    return applications.filter((app) => app.jobId === jobId || app.jobTitle === selectedJobForApps?.title);
  };

  const handleUpdateAppStatus = (appId: string, newStatus: any) => {
    setApplications((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, status: newStatus } : app))
    );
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

      // Update in memory
      editingJob.title = editForm.title;
      editingJob.employmentType = editForm.employmentType as any;
      editingJob.location = editForm.location;
      editingJob.salary = Number(editForm.salary);
      editingJob.description = editForm.description;
      editingJob.requirements = editForm.requirements;
      editingJob.status = editForm.status as any;

      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Failed to update job:', err);
    } finally {
      setSavingEdit(false);
      setEditingJob(null);
    }
  };

  const renderAppBadge = (status: string) => {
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

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tiêu đề tin tuyển dụng</TableHead>
            <TableHead>Hình thức</TableHead>
            <TableHead>Địa điểm</TableHead>
            <TableHead>Mức lương</TableHead>
            <TableHead>Ứng viên đã nộp</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead className="text-right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobs.map((job) => {
            const count = getAppsForJob(job.id).length || job.applicationsCount || 0;

            return (
              <TableRow key={job.id}>
                <TableCell className="font-semibold text-gray-900 dark:text-white">{job.title}</TableCell>
                <TableCell>{job.employmentType}</TableCell>
                <TableCell>{job.location}</TableCell>
                <TableCell className="font-medium text-pink-600">{formatSalary(job.salary)}</TableCell>
                <TableCell>
                  <button
                    id={`view-apps-${job.id}`}
                    onClick={() => setSelectedJobForApps(job)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-pink-700 border border-blue-200 transition-colors"
                  >
                    <span>👥 {count} hồ sơ</span>
                    <span className="text-[10px] text-pink-500 font-semibold underline">Xem →</span>
                  </button>
                </TableCell>
                <TableCell>
                  <JobStatusBadge status={job.status} />
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button variant="outline" size="sm" onClick={() => openEditModal(job)}>
                    ✏️ Sửa
                  </Button>

                  <Button variant="outline" size="sm" onClick={() => setSelectedJobForApps(job)}>
                    Xem ứng viên
                  </Button>

                  {job.status === JOB_STATUS.OPEN ? (
                    <Button variant="outline" size="sm" onClick={() => onStatusChange(job.id, JOB_STATUS.CLOSED)}>
                      Đóng tin
                    </Button>
                  ) : (
                    <Button variant="secondary" size="sm" onClick={() => onStatusChange(job.id, JOB_STATUS.OPEN)}>
                      Mở lại
                    </Button>
                  )}

                  <button
                    onClick={() => setDeleteConfirmJob(job)}
                    className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 font-semibold rounded-lg transition-colors text-xs border border-red-100"
                    title="Gỡ bài tuyển dụng"
                  >
                    🗑️ Gỡ bài
                  </button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* ── MODAL CHỈNH SỬA TƯỜNG MINH BÀI ĐĂNG ── */}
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
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Chỉnh sửa tin tuyển dụng</h3>
              <p className="text-xs text-gray-400">Cập nhật thông tin chi tiết bài viết tuyển dụng trên hệ thống</p>
            </div>

            <form onSubmit={handleSaveJobEdit} className="space-y-4">
              <Input
                label="Tiêu đề tin tuyển dụng"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1 dark:text-slate-200">Hình thức làm việc</label>
                  <select
                    value={editForm.employmentType}
                    onChange={(e) => setEditForm({ ...editForm, employmentType: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-pink-400 dark:bg-slate-900 dark:border-slate-700"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Remote">Remote</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1 dark:text-slate-200">Địa điểm</label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-pink-400 dark:bg-slate-900 dark:border-slate-700"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1 dark:text-slate-200">Mức lương hàng tháng (VNĐ)</label>
                  <input
                    type="number"
                    value={editForm.salary}
                    onChange={(e) => setEditForm({ ...editForm, salary: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-pink-400 dark:bg-slate-900 dark:border-slate-700"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1 dark:text-slate-200">Trạng thái bài đăng</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-pink-400 dark:bg-slate-900 dark:border-slate-700"
                  >
                    <option value="Open">Đang mở (Open)</option>
                    <option value="Closed">Đã đóng (Closed)</option>
                  </select>
                </div>
              </div>

              <Textarea
                label="Mô tả công việc"
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                rows={4}
                required
              />

              <Textarea
                label="Yêu cầu ứng viên"
                value={editForm.requirements}
                onChange={(e) => setEditForm({ ...editForm, requirements: e.target.value })}
                rows={3}
                required
              />

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingJob(null)}>
                  Hủy bỏ
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={savingEdit}>
                  {savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL XEM DANH SÁCH ỨNG VIÊN CỦA BÀI ĐĂNG ── */}
      {selectedJobForApps && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedJobForApps(null)} />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-4xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto dark:bg-slate-900">
            <button
              onClick={() => setSelectedJobForApps(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400"
            >
              ✕
            </button>

            {/* Header Modal */}
            <div className="flex items-start gap-4 border-b border-gray-100 pb-5 dark:border-slate-800">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 text-white font-extrabold text-2xl flex items-center justify-center shadow-md shrink-0">
                {selectedJobForApps.title.charAt(0)}
              </div>
              <div>
                <span className="px-2.5 py-0.5 bg-blue-50 text-pink-700 text-[10px] font-bold rounded-full border border-blue-100">
                  {selectedJobForApps.employmentType} • {selectedJobForApps.location}
                </span>
                <h3 className="text-lg font-bold text-gray-900 mt-1 dark:text-white">Danh sách ứng viên: {selectedJobForApps.title}</h3>
                <p className="text-xs text-gray-400">Xem và quản lý hồ sơ ứng viên đã nộp đơn cho bài tuyển dụng này</p>
              </div>
            </div>

            {/* Applicant Table inside Modal */}
            {getAppsForJob(selectedJobForApps.id).length === 0 ? (
              <div className="py-12 text-center text-gray-400 space-y-2">
                <div className="text-3xl">📭</div>
                <p className="font-semibold text-sm">Chưa có ứng viên nào ứng tuyển cho vị trí này</p>
                <p className="text-xs text-gray-400">Các hồ sơ ứng tuyển mới sẽ xuất hiện tại đây ngay khi được gửi.</p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-gray-100 rounded-2xl dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 font-bold text-gray-400 uppercase tracking-wider text-[11px] dark:bg-slate-950 dark:border-slate-800">
                      <th className="py-3 px-4">Ứng viên</th>
                      <th className="py-3 px-4">Email liên hệ</th>
                      <th className="py-3 px-4">Tệp CV</th>
                      <th className="py-3 px-4">Trạng thái</th>
                      <th className="py-3 px-4 text-right">Đổi trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {getAppsForJob(selectedJobForApps.id).map((app) => (
                      <tr key={app.id} className="hover:bg-gray-50/50 transition-colors dark:bg-slate-950">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-white font-bold flex items-center justify-center text-xs shadow-sm">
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
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-pink-700 font-semibold rounded-lg text-xs transition-colors border border-blue-100"
                          >
                            📄 {app.cvUrl.includes('/') ? app.cvUrl.split('/').pop() : app.cvUrl}
                          </a>
                        </td>
                        <td className="py-3.5 px-4">{renderAppBadge(app.status)}</td>
                        <td className="py-3.5 px-4 text-right">
                          <select
                            value={app.status}
                            onChange={(e) => handleUpdateAppStatus(app.id, e.target.value)}
                            className="text-xs font-semibold text-gray-700 bg-gray-100 border border-gray-200 rounded-lg px-2 py-1 outline-none cursor-pointer dark:text-slate-200 dark:border-slate-700"
                          >
                            <option value={APPLICATION_STATUS.PENDING}>Chờ duyệt</option>
                            <option value={APPLICATION_STATUS.REVIEWED}>Đã xem</option>
                            <option value={APPLICATION_STATUS.APPROVED}>Chấp nhận</option>
                            <option value={APPLICATION_STATUS.REJECTED}>Từ chối</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Footer */}
            <div className="flex justify-end border-t border-gray-100 pt-4 dark:border-slate-800">
              <Button variant="outline" size="sm" onClick={() => setSelectedJobForApps(null)}>
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── CONFIRM DELETE JOB DIALOG ── */}
      {deleteConfirmJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeleteConfirmJob(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4 dark:bg-slate-900">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 text-2xl flex items-center justify-center mx-auto">
              ⚠️
            </div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Xác nhận gỡ bài tuyển dụng?</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Bài tuyển dụng <strong className="text-gray-800 dark:text-slate-100">"{deleteConfirmJob.title}"</strong> sẽ bị xóa vĩnh viễn khỏi hệ thống.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmJob(null)}
                className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-xl dark:text-slate-200"
              >
                Hủy bỏ
              </button>
              <button
                onClick={() => handleDeleteJob(deleteConfirmJob.id)}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm"
              >
                Gỡ bài ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
