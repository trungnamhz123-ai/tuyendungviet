import mongoose, { Schema, Document, Types } from 'mongoose';
import { Role, UserStatus, AllowedPortal } from '@/types/common';

export interface IUserDocument extends Document {
  _id: Types.ObjectId;
  email: string;
  passwordHash?: string;
  role: Role;
  status: UserStatus;
  fullName?: string;
  avatar?: string;
  authProvider?: 'local' | 'google' | 'facebook';
  linkedProviders?: {
    google?: {
      providerId: string;
      email?: string;
      name?: string;
      avatar?: string;
      linkedAt?: Date;
    };
    facebook?: {
      providerId: string;
      email?: string;
      name?: string;
      avatar?: string;
      linkedAt?: Date;
    };
  };
  phone?: string;
  companyName?: string;
  taxCode?: string;
  licenseNumber?: string;
  licenseFileUrl?: string;
  companyAddress?: string;
  industry?: string;
  employeeScale?: string;
  website?: string;
  isVerified?: boolean;
  otpCode?: string;
  otpExpiresAt?: Date;
  /** Danh sách cổng được phép đăng nhập do admin phân quyền */
  allowedPortals?: AllowedPortal[];
  /** Audit log thay đổi phân quyền bởi Admin */
  permissionAuditLogs?: Array<{
    adminId: string;
    targetUserId: string;
    grantedPortals: AllowedPortal[];
    timestamp: Date;
  }>;
  /** Thông tin hồ sơ ứng viên */
  title?: string;
  location?: string;
  bio?: string;
  skills?: string;
  experience?: string;
  education?: string;
  /** CV đã tải lên */
  cv?: {
    name: string;
    size: string;
    uploadedAt: string;
    mimeType?: string;
    base64?: string;
    extractedText?: string;
    isUploaded?: boolean;
  } | null;
  /** Trạng thái đồng ý Điều khoản & Chính sách sử dụng AI (v3.4) — Dành cho Ứng viên */
  aiConsent?: {
    accepted: boolean;
    acceptedAt?: Date | null;
    revokedAt?: Date | null;
    policyVersion?: string;
  } | null;
  /** Trạng thái đồng ý Điều khoản Tuyển dụng & Bảo mật dữ liệu (v1.0) — Dành cho Nhà tuyển dụng */
  recruiterTermsConsent?: {
    accepted: boolean;
    acceptedAt?: Date | null;
    revokedAt?: Date | null;
    policyVersion?: string;
  } | null;
  /** Ví tiền hoàn & Tài khoản ngân hàng liên kết */
  walletBalance?: number;
  bankAccount?: {
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
    updatedAt?: Date | null;
  } | null;
  walletTransactions?: Array<{
    id: string;
    type: 'REFUND' | 'WITHDRAW' | 'ADJUST';
    amount: number;
    description: string;
    referenceCode?: string;
    status: 'COMPLETED' | 'PENDING_BANK' | 'WITHDRAWN';
    bankInfo?: string;
    createdAt: Date;
  }>;
  /** Kết quả đánh giá CV & gợi ý việc làm bằng AI */
  aiEvaluation?: {
    usedProvider?: string;
    modelName?: string;
    cvScore?: number;
    cvLevel?: string;
    cvSummary?: string;
    cvStrengths?: string[];
    cvImprovements?: string[];
    detectedSkills?: string[];
    recommendations?: Array<{ jobId: string; score: number; reason: string }>;
    updatedAt?: Date;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUserDocument>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String },
    role: { type: String, enum: ['Admin', 'Recruiter', 'Candidate'], default: 'Candidate' },
    status: { type: String, enum: ['Active', 'Inactive', 'Banned'], default: 'Active' },
    fullName: { type: String },
    avatar: { type: String },
    authProvider: { type: String, enum: ['local', 'google', 'facebook'], default: 'local' },
    linkedProviders: {
      type: {
        google: {
          providerId: { type: String },
          email: { type: String },
          name: { type: String },
          avatar: { type: String },
          linkedAt: { type: Date },
        },
        facebook: {
          providerId: { type: String },
          email: { type: String },
          name: { type: String },
          avatar: { type: String },
          linkedAt: { type: Date },
        },
      },
      default: {},
    },
    phone: { type: String },
    companyName: { type: String },
    taxCode: { type: String },
    licenseNumber: { type: String },
    licenseFileUrl: { type: String },
    companyAddress: { type: String },
    industry: { type: String },
    employeeScale: { type: String },
    website: { type: String },
    isVerified: { type: Boolean, default: false },
    otpCode: { type: String },
    otpExpiresAt: { type: Date },
    allowedPortals: { type: [String], enum: ['admin', 'recruiter', 'candidate'], default: undefined },
    permissionAuditLogs: {
      type: [
        {
          adminId: { type: String },
          targetUserId: { type: String },
          grantedPortals: { type: [String], enum: ['admin', 'recruiter', 'candidate'] },
          timestamp: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    title: { type: String },
    location: { type: String },
    bio: { type: String },
    skills: { type: String },
    experience: { type: String },
    education: { type: String },
    cv: {
      type: {
        name: { type: String },
        size: { type: String },
        uploadedAt: { type: String },
        mimeType: { type: String },
        base64: { type: String },
        extractedText: { type: String },
        isUploaded: { type: Boolean, default: true },
      },
      default: null,
    },
    aiConsent: {
      type: {
        accepted: { type: Boolean, default: false },
        acceptedAt: { type: Date, default: null },
        revokedAt: { type: Date, default: null },
        policyVersion: { type: String, default: 'v3.4' },
      },
      default: { accepted: false, policyVersion: 'v3.4' },
    },
    recruiterTermsConsent: {
      type: {
        accepted: { type: Boolean, default: false },
        acceptedAt: { type: Date, default: null },
        revokedAt: { type: Date, default: null },
        policyVersion: { type: String, default: 'v1.0' },
      },
      default: { accepted: false, policyVersion: 'v1.0' },
    },
    walletBalance: { type: Number, default: 0 },
    bankAccount: {
      type: {
        bankName: { type: String, default: '' },
        accountNumber: { type: String, default: '' },
        accountHolder: { type: String, default: '' },
        updatedAt: { type: Date, default: null },
      },
      default: null,
    },
    walletTransactions: {
      type: [
        {
          id: { type: String },
          type: { type: String, enum: ['REFUND', 'WITHDRAW', 'ADJUST'] },
          amount: { type: Number },
          description: { type: String },
          referenceCode: { type: String },
          status: { type: String, enum: ['COMPLETED', 'PENDING_BANK', 'WITHDRAWN'] },
          bankInfo: { type: String },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    aiEvaluation: {
      type: {
        usedProvider: { type: String },
        modelName: { type: String },
        cvScore: { type: Number },
        cvLevel: { type: String },
        cvSummary: { type: String },
        cvStrengths: { type: [String], default: [] },
        cvImprovements: { type: [String], default: [] },
        detectedSkills: { type: [String], default: [] },
        recommendations: {
          type: [
            {
              jobId: { type: String },
              score: { type: Number },
              reason: { type: String },
            },
          ],
          default: [],
        },
        updatedAt: { type: Date },
      },
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const UserModel = mongoose.models.User || mongoose.model<IUserDocument>('User', UserSchema);
