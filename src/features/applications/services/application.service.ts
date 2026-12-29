import { ApiResponse } from '@/types/api';
import { apiClient } from '@/lib/api/client';
import { ApplicationItem } from '../data/mockApplications';
import { APPLICATION_STATUS } from '@/lib/constants/status';

export interface InterviewSchedulePayload {
  date: string;
  time: string;
  mode: 'online' | 'offline';
  locationOrLink: string;
  note?: string;
}

export class ApplicationService {
  public async getApplications(): Promise<ApiResponse<ApplicationItem[]>> {
    return apiClient.get<ApplicationItem[]>('/api/applications');
  }

  public async updateStatus(
    id: string,
    status: typeof APPLICATION_STATUS[keyof typeof APPLICATION_STATUS],
    interviewSchedule?: InterviewSchedulePayload
  ): Promise<ApiResponse<ApplicationItem | null>> {
    return apiClient.patch<ApplicationItem | null>('/api/applications', {
      id,
      status,
      ...(interviewSchedule ? { interviewSchedule } : {}),
    });
  }
}

export const applicationService = new ApplicationService();
