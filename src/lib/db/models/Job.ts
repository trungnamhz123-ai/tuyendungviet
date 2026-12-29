import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IJobDocument extends Document {
  _id: Types.ObjectId;
  title: string;
  companyName?: string;
  location: string;
  region?: string;
  employmentType: string;
  salary: number;
  description: string;
  requirements: string;
  benefits?: string;
  deadline?: string;
  status: 'Open' | 'Closed';
  applicationsCount: number;
  isUrgent?: boolean;
  isImmediate?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const JobSchema = new Schema<IJobDocument>(
  {
    title: { type: String, required: true },
    companyName: { type: String, default: 'Doanh nghiệp Tuyển Dụng Việt' },
    location: { type: String, required: true },
    region: { type: String, default: 'Miền Nam' },
    employmentType: { type: String, required: true, default: 'Full-time' },
    salary: { type: Number, required: true },
    description: { type: String, required: true },
    requirements: { type: String, required: true },
    benefits: { type: String, default: '' },
    deadline: { type: String, default: '' },
    status: { type: String, enum: ['Open', 'Closed'], default: 'Open' },
    applicationsCount: { type: Number, default: 0 },
    isUrgent: { type: Boolean, default: false },
    isImmediate: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export const JobModel = mongoose.models.Job || mongoose.model<IJobDocument>('Job', JobSchema);
