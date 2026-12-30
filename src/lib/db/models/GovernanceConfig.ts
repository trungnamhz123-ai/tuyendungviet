import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IGovernanceConfigDocument extends Document {
  _id: Types.ObjectId;
  configKey: string;
  aiScoreWeight: number;
  priorityWeightFactor: number;
  minMatchThreshold: number;
  vipMinMatchThreshold: number;
  aiTemperature: number;
  maxReplySentences: number;
  enableStrictGuardrail: boolean;
  enableAutoAdminHandoff: boolean;
  enableTrialDeduction: boolean;
  customSystemPromptNote: string;
  aiTerms?: {
    requireAiConsent: boolean;
    policyVersion: string;
    title: string;
    contentText: string;
    checkboxLabel: string;
    documentName?: string;
    documentUrl?: string;
    fullDocumentText?: string;
  };
  recruiterTerms?: {
    requireRecruiterConsent: boolean;
    policyVersion: string;
    title: string;
    contentText: string;
    checkboxLabel: string;
    documentName?: string;
    documentUrl?: string;
    fullDocumentText?: string;
  };
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const GovernanceConfigSchema = new Schema<IGovernanceConfigDocument>(
  {
    configKey: { type: String, required: true, unique: true, default: 'AI_GOVERNANCE_MAIN' },
    aiScoreWeight: { type: Number, default: 0.7 },
    priorityWeightFactor: { type: Number, default: 0.3 },
    minMatchThreshold: { type: Number, default: 40 },
    vipMinMatchThreshold: { type: Number, default: 40 },
    aiTemperature: { type: Number, default: 0.6 },
    maxReplySentences: { type: Number, default: 5 },
    enableStrictGuardrail: { type: Boolean, default: true },
    enableAutoAdminHandoff: { type: Boolean, default: true },
    enableTrialDeduction: { type: Boolean, default: true },
    customSystemPromptNote: { type: String, default: '' },
    aiTerms: {
      type: {
        requireAiConsent: { type: Boolean, default: true },
        policyVersion: { type: String, default: 'v3.4' },
        title: { type: String, default: 'Điều khoản Sử dụng AI & Bảo vệ Dữ liệu Cá nhân (v3.4)' },
        contentText: { type: String, default: '' },
        checkboxLabel: { type: String, default: '' },
        documentName: { type: String, default: '' },
        documentUrl: { type: String, default: '' },
        fullDocumentText: { type: String, default: '' },
      },
      default: undefined,
    },
    recruiterTerms: {
      type: {
        requireRecruiterConsent: { type: Boolean, default: true },
        policyVersion: { type: String, default: 'v1.0' },
        title: { type: String, default: 'Điều khoản Tuyển dụng, Bảo vệ Dữ liệu & Sử dụng AI dành cho Nhà tuyển dụng (v1.0)' },
        contentText: { type: String, default: '' },
        checkboxLabel: { type: String, default: '' },
        documentName: { type: String, default: '' },
        documentUrl: { type: String, default: '' },
        fullDocumentText: { type: String, default: '' },
      },
      default: undefined,
    },
    updatedBy: { type: String, default: 'SYSTEM_DEFAULT' },
  },
  { timestamps: true }
);

export const GovernanceConfigModel =
  mongoose.models.GovernanceConfig ||
  mongoose.model<IGovernanceConfigDocument>('GovernanceConfig', GovernanceConfigSchema);
