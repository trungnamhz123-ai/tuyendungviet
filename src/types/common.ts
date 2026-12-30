export type Role = 'Admin' | 'Recruiter' | 'Candidate';

export type UserStatus = 'Active' | 'Inactive' | 'Banned';

/**
 * Portal nào mà tài khoản này được phép đăng nhập:
 * - 'admin'    : Cổng Quản Trị (/dashboard, /users, ...)
 * - 'recruiter': Cổng Nhà Tuyển Dụng (/tuyen-dung, /jobs, ...)
 * - 'candidate': Cổng Ứng Viên (/tim-viec, /profile, ...)
 * Nếu không có trường này (undefined/null) → áp dụng quyền mặc định theo role
 */
export type AllowedPortal = 'admin' | 'recruiter' | 'candidate';

export interface User {
  id: string;
  name?: string;
  avatar?: string;
  email: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
  /** Danh sách cổng mà tài khoản được phép đăng nhập (admin quản lý) */
  allowedPortals?: AllowedPortal[];
  /** Trạng thái đồng ý Điều khoản sử dụng AI & Bảo vệ dữ liệu (Ứng viên) */
  aiConsent?: {
    accepted: boolean;
    acceptedAt?: string | null;
    revokedAt?: string | null;
    policyVersion?: string;
  };
  /** Trạng thái đồng ý Điều khoản Tuyển dụng & Bảo mật dữ liệu (Nhà tuyển dụng) */
  recruiterTermsConsent?: {
    accepted: boolean;
    acceptedAt?: string | null;
    revokedAt?: string | null;
    policyVersion?: string;
  };
  /** Trạng thái gói VIP hiện tại của tài khoản (Admin theo dõi) */
  vipStatus?: {
    hasActiveVip: boolean;
    activeVip?: {
      transactionCode: string;
      packageId: string;
      packageName: string;
      cycleLabel: string;
      activatedAt: string;
      expiresAt: string;
      remainingDays: number;
    } | null;
    latestTransaction?: {
      transactionCode: string;
      packageName: string;
      status: string;
      createdAt: string;
    } | null;
  };
}

export interface RecruiterProfile {
  id: string;
  userId: string;
  companyName: string;
  website?: string;
  logoUrl?: string;
  description?: string;
}

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt?: string;
}

export interface NavigationItem {
  title: string;
  href: string;
  iconName: string;
  badge?: string;
  children?: NavigationItem[];
}

export type ContactCategory = 'candidate_support' | 'recruiter_service' | 'technical_bug' | 'partnership' | 'other';
export type ContactStatus = 'pending' | 'in_progress' | 'resolved' | 'cancelled';

export interface ContactTicket {
  id: string;
  ticketId: string;
  fullName: string;
  email: string;
  phone?: string;
  category: ContactCategory;
  subject: string;
  message: string;
  status: ContactStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}
