import React from 'react';
import { Badge } from '@/components/common/Badge';
import { JOB_STATUS, JobStatusType } from '@/lib/constants/status';

export interface JobStatusBadgeProps {
  status: JobStatusType;
}

export const JobStatusBadge: React.FC<JobStatusBadgeProps> = ({ status }) => {
  if (status === JOB_STATUS.OPEN) {
    return <Badge variant="success">Đang mở tuyển (Open)</Badge>;
  }

  return <Badge variant="default">Đã đóng (Closed)</Badge>;
};
