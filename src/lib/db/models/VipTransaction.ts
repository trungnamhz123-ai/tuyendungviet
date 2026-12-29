import mongoose, { Schema, Document, Types } from 'mongoose';

export type VipTransactionStatus = 'COMPLETED' | 'FAILED' | 'REJECTED' | 'PENDING' | 'CANCELLED';
export type VipPaymentMethod = 'vnpay' | 'momo' | 'zalopay' | 'vietqr' | 'atm' | 'card';
export type VipRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface IVipTransactionDocument extends Document {
  _id: Types.ObjectId;
  transactionCode: string;
  userEmail: string;
  userName: string;
  role: 'Recruiter' | 'Candidate';
  packageId: string;
  packageName: string;
  cycleLabel: string;
  originalPrice: number;
  deductedFee: number;
  finalPrice: number;
  paymentMethod: VipPaymentMethod;
  status: VipTransactionStatus;
  riskScore: number;
  riskLevel: VipRiskLevel;
  riskReasons: string[];
  failureReason?: string;
  note?: string;
  processedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const VipTransactionSchema = new Schema<IVipTransactionDocument>(
  {
    transactionCode: { type: String, required: true, unique: true, index: true },
    userEmail: { type: String, required: true, index: true },
    userName: { type: String, default: '' },
    role: { type: String, enum: ['Recruiter', 'Candidate'], default: 'Recruiter' },
    packageId: { type: String, required: true },
    packageName: { type: String, required: true },
    cycleLabel: { type: String, default: '30 ngày' },
    originalPrice: { type: Number, required: true },
    deductedFee: { type: Number, default: 0 },
    finalPrice: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['vnpay', 'momo', 'zalopay', 'vietqr', 'atm', 'card'], default: 'vnpay' },
    status: { type: String, enum: ['COMPLETED', 'FAILED', 'REJECTED', 'PENDING', 'CANCELLED'], default: 'COMPLETED' },
    riskScore: { type: Number, default: 10 },
    riskLevel: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'LOW' },
    riskReasons: { type: [String], default: [] },
    failureReason: { type: String, default: '' },
    note: { type: String, default: '' },
    processedBy: { type: String, default: 'AUTO_PAYMENT_ENGINE' },
  },
  {
    timestamps: true,
  }
);

export const VipTransactionModel =
  mongoose.models.VipTransaction ||
  mongoose.model<IVipTransactionDocument>('VipTransaction', VipTransactionSchema);
