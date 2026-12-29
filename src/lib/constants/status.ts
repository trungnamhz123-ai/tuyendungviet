export const JOB_STATUS = {
  OPEN: 'Open',
  CLOSED: 'Closed',
} as const;

export type JobStatusType = (typeof JOB_STATUS)[keyof typeof JOB_STATUS];

export const APPLICATION_STATUS = {
  PENDING: 'Pending',
  REVIEWED: 'Reviewed',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
} as const;

export type ApplicationStatusType = (typeof APPLICATION_STATUS)[keyof typeof APPLICATION_STATUS];

export const USER_STATUS = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  BANNED: 'Banned',
} as const;

export type UserStatusType = (typeof USER_STATUS)[keyof typeof USER_STATUS];
