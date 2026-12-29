import { ApiResponse } from '@/types/api';
import { apiClient } from '@/lib/api/client';
import { JobItem } from '../data/mockJobs';
import { JOB_STATUS } from '@/lib/constants/status';

export interface CreateJobDto {
  title: string;
  location: string;
  employmentType: string;
  salary: number;
  description: string;
  requirements: string;
  benefits?: string;
  deadline?: string;
  isUrgent?: boolean;
  isImmediate?: boolean;
}

export class JobService {
  public async getJobs(): Promise<ApiResponse<JobItem[]>> {
    return apiClient.get<JobItem[]>('/api/jobs');
  }

  public async getJobById(id: string): Promise<ApiResponse<JobItem | null>> {
    return apiClient.get<JobItem | null>(`/api/jobs/${id}`);
  }

  public async createJob(dto: CreateJobDto): Promise<ApiResponse<JobItem>> {
    return apiClient.post<JobItem>('/api/jobs', dto);
  }

  public async updateStatus(
    id: string,
    status: typeof JOB_STATUS[keyof typeof JOB_STATUS]
  ): Promise<ApiResponse<JobItem | null>> {
    return apiClient.patch<JobItem | null>(`/api/jobs/${id}`, { status });
  }
}

export const jobService = new JobService();
