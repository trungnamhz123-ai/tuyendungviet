import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IChatTicketMessage {
  id: string;
  sender: 'user' | 'ai' | 'admin';
  content: string;
  createdAt: number;
}

export interface IChatTicketDocument extends Document {
  _id: Types.ObjectId;
  ticketId: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: 'CANDIDATE' | 'RECRUITER';
  status: 'AI_HANDLING' | 'PENDING_ADMIN' | 'ADMIN_ACTIVE' | 'CLOSED' | 'CLOSED_BY_LOGOUT';
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  aiSummary: string;
  messages: IChatTicketMessage[];
  targetAdminModule: string;
  createdAt: Date;
  updatedAt: Date;
}

const ChatTicketSchema = new Schema<IChatTicketDocument>(
  {
    ticketId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true, index: true },
    role: { type: String, enum: ['CANDIDATE', 'RECRUITER'], default: 'CANDIDATE' },
    status: {
      type: String,
      enum: ['AI_HANDLING', 'PENDING_ADMIN', 'ADMIN_ACTIVE', 'CLOSED', 'CLOSED_BY_LOGOUT'],
      default: 'PENDING_ADMIN',
    },
    priority: { type: String, enum: ['LOW', 'NORMAL', 'HIGH', 'URGENT'], default: 'NORMAL' },
    aiSummary: { type: String, default: '' },
    messages: {
      type: [
        {
          id: String,
          sender: { type: String, enum: ['user', 'ai', 'admin'] },
          content: String,
          createdAt: Number,
        },
      ],
      default: [],
    },
    targetAdminModule: { type: String, default: 'ADMIN_PORTAL > CHATBOX_MANAGEMENT' },
  },
  { timestamps: true }
);

export const ChatTicketModel =
  mongoose.models.ChatTicket ||
  mongoose.model<IChatTicketDocument>('ChatTicket', ChatTicketSchema);
