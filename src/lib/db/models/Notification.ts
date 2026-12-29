import mongoose, { Schema, Document, Types } from 'mongoose';

export interface INotificationDocument extends Document {
  _id: Types.ObjectId;
  notificationId: string;
  title: string;
  message: string;
  type: 'job' | 'application' | 'ai' | 'cv' | 'contact' | 'system';
  isRead: boolean;
  link?: string;
  targetEmail?: string;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotificationDocument>(
  {
    notificationId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['job', 'application', 'ai', 'cv', 'contact', 'system'],
      default: 'system',
    },
    isRead: { type: Boolean, default: false },
    link: { type: String, default: '' },
    targetEmail: { type: String, default: '' },
  },
  { timestamps: true }
);

export const NotificationModel =
  mongoose.models.Notification ||
  mongoose.model<INotificationDocument>('Notification', NotificationSchema);
