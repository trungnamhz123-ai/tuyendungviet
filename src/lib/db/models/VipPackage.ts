import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IVipPackageDocument extends Document {
  _id: Types.ObjectId;
  packageId: string;
  targetType: 'recruiter' | 'candidate';
  name: string;
  tier?: 'STD' | 'VIP';
  durationDays?: 7 | 30;
  priceVnd: number;
  priceLabel?: string;
  annualDiscountPct?: number;
  maxActiveJobs?: number | null;
  priorityWeight?: number;
  badgeLabel: string;
  requiresVerifiedBusiness?: boolean;
  pushTopPerDay?: number;
  aiJdLimit?: number | null;
  aiCvScoringLimit?: number | null;
  talentUnlockLimit?: number;
  highlights: string[];
  expiryBehavior?: string;
  isFeatured?: boolean;
  isPaymentEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const VipPackageSchema = new Schema<IVipPackageDocument>(
  {
    packageId: { type: String, required: true, unique: true, index: true },
    targetType: { type: String, enum: ['recruiter', 'candidate'], required: true, index: true },
    name: { type: String, required: true },
    tier: { type: String, enum: ['STD', 'VIP'] },
    durationDays: { type: Number },
    priceVnd: { type: Number, required: true },
    priceLabel: { type: String, default: '' },
    annualDiscountPct: { type: Number, default: 25 },
    maxActiveJobs: { type: Number, default: null },
    priorityWeight: { type: Number, default: 1.0 },
    badgeLabel: { type: String, default: '' },
    requiresVerifiedBusiness: { type: Boolean, default: false },
    pushTopPerDay: { type: Number, default: 0 },
    aiJdLimit: { type: Number, default: null },
    aiCvScoringLimit: { type: Number, default: null },
    talentUnlockLimit: { type: Number, default: 0 },
    highlights: { type: [String], default: [] },
    expiryBehavior: { type: String, default: '' },
    isFeatured: { type: Boolean, default: false },
    isPaymentEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const VipPackageModel =
  mongoose.models.VipPackage ||
  mongoose.model<IVipPackageDocument>('VipPackage', VipPackageSchema);

export interface IPaymentGatewayConfigDocument extends Document {
  _id: Types.ObjectId;
  configKey: string;
  enableVnpay: boolean;
  enableMomo: boolean;
  enableZalopay: boolean;
  enableVietqr: boolean;
  enableAtm: boolean;
  enableCard: boolean;
  vietqrBankId: string;
  vietqrBankName: string;
  vietqrAccountNo: string;
  vietqrAccountName: string;
  transferPrefix: string;
  vnpayTmnCode: string;
  vnpayMerchantName: string;
  allowVatInvoice: boolean;
  maintenanceNotice: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentGatewayConfigSchema = new Schema<IPaymentGatewayConfigDocument>(
  {
    configKey: { type: String, required: true, unique: true, default: 'MAIN_GATEWAY' },
    enableVnpay: { type: Boolean, default: true },
    enableMomo: { type: Boolean, default: true },
    enableZalopay: { type: Boolean, default: true },
    enableVietqr: { type: Boolean, default: true },
    enableAtm: { type: Boolean, default: true },
    enableCard: { type: Boolean, default: true },
    vietqrBankId: { type: String, default: 'MB' },
    vietqrBankName: { type: String, default: 'MB Bank (Ngân hàng Quân Đội)' },
    vietqrAccountNo: { type: String, default: '0888999686' },
    vietqrAccountName: { type: String, default: 'CONG TY CP TUYEN DUNG VIET' },
    transferPrefix: { type: String, default: 'TDV' },
    vnpayTmnCode: { type: String, default: 'TDVVNP01' },
    vnpayMerchantName: { type: String, default: 'CÔNG TY CP TUYỂN DỤNG VIỆT' },
    allowVatInvoice: { type: Boolean, default: true },
    maintenanceNotice: { type: String, default: '' },
  },
  { timestamps: true }
);

export const PaymentGatewayConfigModel =
  mongoose.models.PaymentGatewayConfig ||
  mongoose.model<IPaymentGatewayConfigDocument>('PaymentGatewayConfig', PaymentGatewayConfigSchema);
