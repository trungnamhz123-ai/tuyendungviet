import mongoose, { Schema, Document } from 'mongoose';

export interface IContactDocument extends Document {
  ticketId: string;
  fullName: string;
  email: string;
  phone?: string;
  category: string;
  subject: string;
  message: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'closed';
  adminNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ContactSchema = new Schema<IContactDocument>(
  {
    ticketId: { type: String, required: true, unique: true },
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: '' },
    category: { type: String, default: 'candidate_support' },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'resolved', 'closed'],
      default: 'pending',
    },
    adminNote: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

export const ContactModel =
  mongoose.models.Contact || mongoose.model<IContactDocument>('Contact', ContactSchema);

