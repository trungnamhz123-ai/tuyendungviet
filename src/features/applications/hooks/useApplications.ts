'use client';

import { useState, useEffect, useCallback } from 'react';
import { applicationService, InterviewSchedulePayload } from '../services/application.service';
import { ApplicationItem } from '../data/mockApplications';
import { APPLICATION_STATUS } from '@/lib/constants/status';

export const useApplications = () => {
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await applicationService.getApplications();
      if (res.success) {
        setApplications(res.data);
      } else {
        setError(res.message);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Xảy ra lỗi khi lấy danh sách hồ sơ ứng tuyển');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const updateStatus = useCallback(
    async (
      id: string,
      status: typeof APPLICATION_STATUS[keyof typeof APPLICATION_STATUS],
      interviewSchedule?: InterviewSchedulePayload
    ) => {
      // Optimistic update for instant UI feedback
      setApplications((prev) =>
        prev.map((app) => (app.id === id ? { ...app, status } : app))
      );

      try {
        const res = await applicationService.updateStatus(id, status, interviewSchedule);
        if (!res.success) {
          fetchApplications();
        }
        return res;
      } catch (err: unknown) {
        fetchApplications();
        return {
          success: false,
          message: err instanceof Error ? err.message : 'Cập nhật thất bại',
          data: null,
          timestamp: new Date().toISOString(),
        };
      }
    },
    [fetchApplications]
  );

  return {
    applications,
    loading,
    error,
    fetchApplications,
    updateStatus,
  };
};
