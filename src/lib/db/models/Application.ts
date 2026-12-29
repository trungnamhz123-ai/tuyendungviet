import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IApplicationDocument extends Document {
  _id: Types.ObjectId;
  jobId: string;
  jobTitle: string;
  candidateName: string;
  candidateEmail: string;
  cvUrl: string;
  status: 'Pending' | 'Reviewed' | 'Approved' | 'Rejected';
  createdAt: Date;
  updatedAt: Date;
}

const ApplicationSchema = new Schema<IApplicationDocument>(
  {
    jobId: { type: String, required: true },
    jobTitle: { type: String, required: true },
    candidateName: { type: String, required: true },
    candidateEmail: { type: String, required: true },
    cvUrl: { type: String, required: true },
    status: { type: String, enum: ['Pending', 'Reviewed', 'Approved', 'Rejected'], default: 'Pending' },
  },
  {
    timestamps: true,
  }
);

export const ApplicationModel =
  mongoose.models.Application || mongoose.model<IApplicationDocument>('Application', ApplicationSchema);
