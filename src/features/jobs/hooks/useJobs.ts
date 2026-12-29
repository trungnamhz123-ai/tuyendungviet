'use client';

import { useState, useEffect, useCallback } from 'react';
import { jobService, CreateJobDto } from '../services/job.service';
import { JobItem } from '../data/mockJobs';
import { JOB_STATUS } from '@/lib/constants/status';

export const useJobs = () => {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await jobService.getJobs();
      if (res.success) {
        setJobs(res.data);
      } else {
        setError(res.message);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Xảy ra lỗi khi lấy danh sách việc làm');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const createJob = useCallback(async (dto: CreateJobDto) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await jobService.createJob(dto);
      if (res.success && res.data) {
        setJobs((prev) => [res.data, ...prev]);
        return res;
      } else {
        setError(res.message);
        return res;
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Lỗi khi tạo tin tuyển dụng';
      setError(errMsg);
      return { success: false, message: errMsg, data: null as unknown as JobItem, timestamp: new Date().toISOString() };
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const changeStatus = useCallback(async (id: string, status: typeof JOB_STATUS[keyof typeof JOB_STATUS]) => {
    try {
      const res = await jobService.updateStatus(id, status);
      if (res.success && res.data) {
        setJobs((prev) => prev.map((j) => (j.id === id ? res.data! : j)));
      }
      return res;
    } catch (err: unknown) {
      return { success: false, message: err instanceof Error ? err.message : 'Lỗi cập nhật', data: null, timestamp: new Date().toISOString() };
    }
  }, []);

  return {
    jobs,
    loading,
    error,
    isSubmitting,
    fetchJobs,
    createJob,
    changeStatus,
  };
};
