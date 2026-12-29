export type ChatTicketStatus = 'AI_HANDLING' | 'PENDING_ADMIN' | 'ADMIN_ACTIVE' | 'CLOSED' | 'CLOSED_BY_LOGOUT';
export type ChatPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
export type ChatSenderRole = 'CANDIDATE' | 'RECRUITER';

export interface ChatTicketMessage {
  id: string;
  sender: 'user' | 'ai' | 'admin';
  content: string;
  createdAt: number;
}

export interface AdminQueuePayload {
  Ticket_ID: string;
  User_ID: string;
  Role: ChatSenderRole;
  Priority: ChatPriority;
  AI_Summary: string;
  Target_Admin_Module: 'ADMIN_PORTAL > CHATBOX_MANAGEMENT';
}

export interface ChatTicket {
  ticketId: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: ChatSenderRole;
  status: ChatTicketStatus;
  priority: ChatPriority;
  aiSummary: string;
  messages: ChatTicketMessage[];
  createdAt: number;
  updatedAt: number;
  targetAdminModule: 'ADMIN_PORTAL > CHATBOX_MANAGEMENT';
}

declare global {
  // eslint-disable-next-line no-var
  var __CHAT_TICKETS__: ChatTicket[] | undefined;
}

if (!globalThis.__CHAT_TICKETS__) {
  globalThis.__CHAT_TICKETS__ = [];
}

const tickets = globalThis.__CHAT_TICKETS__;

const DIRECT_ADMIN_KEYWORDS = [
  'gặp người thật',
  'nói chuyện với người',
  'nhân viên hỗ trợ',
  'chăm sóc khách hàng',
  'cskh',
  'quản trị viên',
  'gặp admin',
  'liên hệ admin',
  'chat với admin',
  'kết nối admin',
  'qtv',
  'tổng đài',
  'khiếu nại',
  'tranh chấp',
];

const URGENT_KEYWORDS = [
  'tài khoản bị khóa',
  'khóa tài khoản',
  'lỗi thanh toán',
  'chuyển khoản',
  'hoàn tiền',
  'hóa đơn',
  'lừa đảo',
  'giả mạo',
  'vi phạm bản quyền',
  'tranh chấp',
];

const HIGH_PRIORITY_KEYWORDS = [
  'ekyc',
  'mã số thuế',
  'mst',
  'xác thực doanh nghiệp',
  'phân quyền',
  'khiếu nại',
  'lỗi gói vip',
  'kích hoạt gói',
  'chưa kích hoạt gói',
];

const UNRESOLVED_KEYWORDS = [
  'chưa giải quyết',
  'không giải quyết được',
  'vẫn chưa được',
  'vẫn lỗi',
  'không đúng',
  'không giúp được',
  'trả lời sai',
];

export interface HandoffDetectionResult {
  shouldHandoff: boolean;
  priority: ChatPriority;
  reason: string;
}

export function detectAdminHandoff(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
): HandoffDetectionResult {
  const userMessages = messages.filter((m) => m.role === 'user');
  const lastText = (userMessages[userMessages.length - 1]?.content || '').toLowerCase().trim();

  if (!lastText) {
    return { shouldHandoff: false, priority: 'NORMAL', reason: '' };
  }

  if (URGENT_KEYWORDS.some((kw) => lastText.includes(kw))) {
    return {
      shouldHandoff: true,
      priority: 'URGENT',
      reason: 'Người dùng gặp vấn đề khẩn cấp (thanh toán, khóa tài khoản hoặc tin giả mạo/tranh chấp).',
    };
  }

  if (HIGH_PRIORITY_KEYWORDS.some((kw) => lastText.includes(kw))) {
    return {
      shouldHandoff: true,
      priority: 'HIGH',
      reason: 'Yêu cầu xử lý nghiệp vụ ngoài phạm vi AI (eKYC, MST, phân quyền hoặc khiếu nại).',
    };
  }

  if (DIRECT_ADMIN_KEYWORDS.some((kw) => lastText.includes(kw))) {
    return {
      shouldHandoff: true,
      priority: 'NORMAL',
      reason: 'Người dùng chủ động yêu cầu kết nối trực tiếp với Quản trị viên / nhân viên hỗ trợ.',
    };
  }

  // Check if user repeated the same request or reported unresolved issue after >= 2 AI replies
  const aiCount = messages.filter((m) => m.role === 'assistant').length;
  if (aiCount >= 2) {
    if (UNRESOLVED_KEYWORDS.some((kw) => lastText.includes(kw))) {
      return {
        shouldHandoff: true,
        priority: 'HIGH',
        reason: 'AI chưa giải quyết được yêu cầu của người dùng sau nhiều lượt phản hồi.',
      };
    }

    if (userMessages.length >= 2) {
      const prevText = userMessages[userMessages.length - 2].content.toLowerCase().trim();
      if (prevText === lastText && lastText.length > 6) {
        return {
          shouldHandoff: true,
          priority: 'HIGH',
          reason: 'Người dùng lặp lại cùng một yêu cầu sau 2 lượt AI phản hồi.',
        };
      }
    }
  }

  return { shouldHandoff: false, priority: 'NORMAL', reason: '' };
}

export function getChatTicket(ticketId: string): ChatTicket | undefined {
  return tickets.find((t) => t.ticketId === ticketId);
}

export function getLatestUserActiveTicket(userEmail: string): ChatTicket | undefined {
  const normalized = userEmail.trim().toLowerCase();
  if (!normalized || normalized === 'guest@tuyendungviet.vn') return undefined;
  return tickets
    .filter(
      (t) =>
        t.userEmail.toLowerCase() === normalized &&
        t.status !== 'CLOSED' &&
        t.status !== 'CLOSED_BY_LOGOUT'
    )
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
}

export function listChatTickets(): ChatTicket[] {
  const priorityOrder: Record<ChatPriority, number> = {
    URGENT: 0,
    HIGH: 1,
    NORMAL: 2,
    LOW: 3,
  };
  const statusOrder: Record<ChatTicketStatus, number> = {
    PENDING_ADMIN: 0,
    ADMIN_ACTIVE: 1,
    AI_HANDLING: 2,
    CLOSED: 3,
    CLOSED_BY_LOGOUT: 4,
  };
  return [...tickets].sort((a, b) => {
    const sDiff = statusOrder[a.status] - statusOrder[b.status];
    if (sDiff !== 0) return sDiff;
    const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (pDiff !== 0) return pDiff;
    return b.updatedAt - a.updatedAt;
  });
}

export function upsertChatTicket(params: {
  ticketId: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: ChatSenderRole;
  status: ChatTicketStatus;
  priority: ChatPriority;
  aiSummary: string;
  messages: ChatTicketMessage[];
}): ChatTicket {
  const now = Date.now();
  const existing = tickets.find((t) => t.ticketId === params.ticketId);
  if (existing) {
    existing.status = params.status;
    existing.priority = params.priority;
    existing.aiSummary = params.aiSummary || existing.aiSummary;
    existing.messages = params.messages;
    existing.updatedAt = now;
    return existing;
  }

  const created: ChatTicket = {
    ...params,
    createdAt: now,
    updatedAt: now,
    targetAdminModule: 'ADMIN_PORTAL > CHATBOX_MANAGEMENT',
  };
  tickets.unshift(created);
  if (tickets.length > 100) tickets.pop();
  return created;
}

export function appendTicketMessage(
  ticketId: string,
  sender: 'user' | 'ai' | 'admin',
  content: string
): ChatTicket | undefined {
  const ticket = tickets.find((t) => t.ticketId === ticketId);
  if (!ticket) return undefined;
  ticket.messages.push({
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sender,
    content,
    createdAt: Date.now(),
  });
  if (sender === 'admin') {
    ticket.status = 'ADMIN_ACTIVE';
  }
  ticket.updatedAt = Date.now();
  return ticket;
}

export function updateTicketStatus(ticketId: string, status: ChatTicketStatus): ChatTicket | undefined {
  const ticket = tickets.find((t) => t.ticketId === ticketId);
  if (!ticket) return undefined;
  ticket.status = status;
  ticket.updatedAt = Date.now();
  return ticket;
}

export function buildAdminQueuePayload(ticket: ChatTicket): AdminQueuePayload {
  return {
    Ticket_ID: ticket.ticketId,
    User_ID: ticket.userId,
    Role: ticket.role,
    Priority: ticket.priority,
    AI_Summary: ticket.aiSummary,
    Target_Admin_Module: 'ADMIN_PORTAL > CHATBOX_MANAGEMENT',
  };
}
