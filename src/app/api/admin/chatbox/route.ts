import { NextResponse } from 'next/server';
import {
  listChatTickets,
  appendTicketMessage,
  updateTicketStatus,
  ChatTicketStatus,
} from '@/lib/chat/handoffStore';
import { pushUserNotification } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

/** GET /api/admin/chatbox — Lấy danh sách phiên chat bàn giao cho QTV */
export async function GET() {
  return NextResponse.json({
    success: true,
    data: listChatTickets(),
  });
}

/** POST /api/admin/chatbox — QTV gửi phản hồi trực tiếp cho người dùng */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { ticketId, message } = body;
    if (!ticketId || !message?.trim()) {
      return NextResponse.json({ success: false, message: 'Thiếu ticketId hoặc nội dung' }, { status: 400 });
    }

    const updated = appendTicketMessage(ticketId, 'admin', message.trim());
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Không tìm thấy phiên chat' }, { status: 404 });
    }

    if (updated.userEmail) {
      pushUserNotification({
        title: 'Quản trị viên đã phản hồi Chatbox',
        message: message.trim().slice(0, 120),
        type: 'system',
        link: '#open-chatbox',
        targetEmail: updated.userEmail,
      });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
}

/** PATCH /api/admin/chatbox — Cập nhật trạng thái phiên chat (ADMIN_ACTIVE / AI_HANDLING / CLOSED) */
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { ticketId, status } = body as { ticketId?: string; status?: ChatTicketStatus };
    if (!ticketId || !status) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
    const updated = updateTicketStatus(ticketId, status);
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Không tìm thấy phiên chat' }, { status: 404 });
    }

    if (status === 'AI_HANDLING') {
      appendTicketMessage(
        ticketId,
        'ai',
        '🔄 Quản trị viên đã chuyển giao phiên hỗ trợ lại cho Trợ lý AI. Bạn có thể tiếp tục trò chuyện với AI tại đây.'
      );
      if (updated.userEmail) {
        pushUserNotification({
          title: 'Admin đã chuyển giao lại cho Trợ lý AI',
          message: `Phiên hỗ trợ ${ticketId} đã được Quản trị viên chuyển lại cho AI tiếp tục hỗ trợ bạn.`,
          type: 'ai',
          link: '#open-chatbox',
          targetEmail: updated.userEmail,
        });
      }
    } else if (status === 'CLOSED') {
      appendTicketMessage(
        ticketId,
        'ai',
        '🔒 Phiên hỗ trợ trực tiếp đã được Quản trị viên đóng.'
      );
      if (updated.userEmail) {
        pushUserNotification({
          title: 'Phiên hỗ trợ Chatbox đã đóng',
          message: `Quản trị viên đã đóng phiên hỗ trợ ${ticketId}.`,
          type: 'system',
          link: '#open-chatbox',
          targetEmail: updated.userEmail,
        });
      }
    }

    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
}
