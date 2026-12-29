import { NextResponse } from 'next/server';
import {
  getChatTicket,
  getLatestUserActiveTicket,
  upsertChatTicket,
  appendTicketMessage,
  updateTicketStatus,
  detectAdminHandoff,
  buildAdminQueuePayload,
  ChatSenderRole,
  ChatTicketMessage,
} from '@/lib/chat/handoffStore';
import { pushNotification } from '@/lib/notifications/store';
import {
  evaluateChatPolicy,
  recordPolicyAuditLog,
  buildGuardrailSystemInstruction,
  buildGuardrailedFallbackReply,
} from '@/lib/chat/policyEngine';
import { getLiveAiConfig } from '@/lib/recruiter/packages';

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest'];

const LOCKED_NO_AUTH_RESPONSE = {
  success: false,
  sessionState: 'LOCKED_NO_AUTH',
  uiAction: 'DISABLE_CHAT_INPUT',
  sessionId: null,
  policyDecision: 'NEED_LOGIN',
  policyRuleGroup: 'ĐIỀU KIỆN TIÊN QUYẾT: CHƯA ĐĂNG NHẬP',
  auditNote: 'Chặn yêu cầu do chưa xác thực (Is_Authenticated = false).',
  reply: 'Bạn chưa đăng nhập. Vui lòng đăng nhập tài khoản để sử dụng tính năng Chatbox hỗ trợ.',
};

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

function hasValidAuthCookie(request: Request): boolean {
  const cookieHeader = request.headers.get('cookie') || '';
  return (
    cookieHeader.includes('auth_token=') ||
    cookieHeader.includes('app_access_token=') ||
    cookieHeader.includes('user_role=')
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ticketId = searchParams.get('ticketId');
  const userEmail = (searchParams.get('userEmail') || '').trim();
  const isAuthenticated =
    hasValidAuthCookie(request) || (Boolean(userEmail) && userEmail !== 'guest@tuyendungviet.vn');

  if (!isAuthenticated) {
    return NextResponse.json(LOCKED_NO_AUTH_RESPONSE, { status: 401 });
  }

  let ticket = ticketId ? getChatTicket(ticketId) : undefined;
  if (!ticket && userEmail) {
    ticket = getLatestUserActiveTicket(userEmail);
  }
  if (!ticket) {
    return NextResponse.json({ success: true, data: null });
  }
  return NextResponse.json({ success: true, data: ticket });
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const ticketId = searchParams.get('ticketId');
    if (ticketId) {
      const existing = getChatTicket(ticketId);
      if (existing) {
        const wasConnectedToAdmin =
          existing.status === 'PENDING_ADMIN' || existing.status === 'ADMIN_ACTIVE';
        appendTicketMessage(
          ticketId,
          'ai',
          'Người dùng đã đăng xuất — Phiên trò chuyện đã đóng tự động (CLOSED_BY_LOGOUT).'
        );
        updateTicketStatus(ticketId, 'CLOSED_BY_LOGOUT');
        if (wasConnectedToAdmin) {
          pushNotification({
            title: `[Chatbox] Phiên ${ticketId} đã ngắt kết nối`,
            message: `${existing.userName} đã đăng xuất khỏi hệ thống.`,
            type: 'system',
            link: '/admin-chatbox',
          });
        }
      }
    }
    return NextResponse.json({
      success: true,
      sessionState: 'RESET_ON_LOGOUT',
      uiAction: 'WIPE_HISTORY_AND_LOCK',
      reply: 'Phiên làm việc đã được đóng và xóa lịch sử an toàn.',
    });
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userEmail = typeof body?.userEmail === 'string' ? body.userEmail.trim() : '';
    const isAuthenticated =
      hasValidAuthCookie(request) || (Boolean(userEmail) && userEmail !== 'guest@tuyendungviet.vn');

    if (!isAuthenticated) {
      return NextResponse.json(LOCKED_NO_AUTH_RESPONSE, { status: 401 });
    }

    const messages: IncomingMessage[] = Array.isArray(body?.messages) ? body.messages : [];
    const lastMessage = messages[messages.length - 1]?.content?.trim() || '';
    const pathname = typeof body?.pathname === 'string' ? body.pathname : '/';
    const userName = typeof body?.userName === 'string' ? body.userName : userEmail.split('@')[0] || 'Ứng viên';
    const userId = typeof body?.userId === 'string' && body.userId !== 'guest' ? body.userId : userEmail;
    const role: ChatSenderRole = body?.role === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE';
    const ticketId =
      typeof body?.ticketId === 'string' && body.ticketId.trim()
        ? body.ticketId.trim()
        : `TKT-${Date.now().toString().slice(-6)}`;

    // 1. Check if this ticket is already handed off to Admin (PENDING_ADMIN or ADMIN_ACTIVE)
    const existingTicket = getChatTicket(ticketId);
    if (existingTicket && (existingTicket.status === 'PENDING_ADMIN' || existingTicket.status === 'ADMIN_ACTIVE')) {
      if (lastMessage) {
        appendTicketMessage(ticketId, 'user', lastMessage);
      }
      return NextResponse.json({
        success: true,
        sessionState: 'ACTIVE_SESSION',
        uiAction: 'ALLOW_CHAT',
        ticketId,
        status: existingTicket.status,
        skipAiReply: true,
        reply: '',
        ticket: existingTicket,
      });
    }

    // 1.5. Evaluate AI Response Policy & Guardrail Engine
    const policy = evaluateChatPolicy(lastMessage, role, isAuthenticated);
    if (policy.decision === 'BLOCKED_POLICY' || policy.decision === 'HANDOFF_TO_ADMIN') {
      recordPolicyAuditLog({
        ticketId,
        userEmail,
        role,
        decision: policy.decision,
        ruleGroup: policy.ruleGroup,
        auditNote: policy.auditNote,
        messagePreview: lastMessage,
      });

      return NextResponse.json({
        success: true,
        sessionState: 'ACTIVE_SESSION',
        uiAction: 'ALLOW_CHAT',
        ticketId,
        status: 'AI_HANDLING',
        policyDecision: policy.decision,
        policyRuleGroup: policy.ruleGroup,
        auditNote: policy.auditNote,
        reply: policy.userReply,
        provider: 'policy-guardrail',
      });
    }

    // 2. Check Admin Handoff Triggers
    const aiCfg = getLiveAiConfig();
    const handoff = aiCfg.enableAutoAdminHandoff
      ? detectAdminHandoff(messages)
      : { shouldHandoff: false, priority: 'NORMAL' as const, reason: '' };
    if (handoff.shouldHandoff) {
      recordPolicyAuditLog({
        ticketId,
        userEmail,
        role,
        decision: 'HANDOFF_TO_ADMIN',
        ruleGroup: 'CHUYỂN TIẾP QUẢN TRỊ VIÊN (ADMIN_PORTAL > CHATBOX_MANAGEMENT)',
        auditNote: handoff.reason,
        messagePreview: lastMessage,
      });
      const aiSummary = `${handoff.reason} Nội dung gần nhất: "${lastMessage.slice(0, 140)}"`;
      const formattedMessages: ChatTicketMessage[] = messages.map((m, idx) => ({
        id: `m-${Date.now()}-${idx}`,
        sender: m.role === 'assistant' ? 'ai' : 'user',
        content: m.content,
        createdAt: Date.now() - (messages.length - idx) * 1000,
      }));

      const handoffReply =
        `Đã kết nối phiên hỗ trợ tới Quản trị viên (Mã: ${ticketId}). Thời gian chờ dự kiến: 1–3 phút. Bạn có thể tiếp tục nhắn tin tại đây, Quản trị viên sẽ phản hồi trực tiếp.`;

      formattedMessages.push({
        id: `m-handoff-${Date.now()}`,
        sender: 'ai',
        content: handoffReply,
        createdAt: Date.now(),
      });

      const ticket = upsertChatTicket({
        ticketId,
        userId,
        userName,
        userEmail,
        role,
        status: 'PENDING_ADMIN',
        priority: handoff.priority,
        aiSummary,
        messages: formattedMessages,
      });

      pushNotification({
        title: `[Chatbox ${handoff.priority}] Cần QTV hỗ trợ`,
        message: `${userName} (${role}): ${aiSummary}`,
        type: 'contact',
        link: '/admin-chatbox',
      });

      return NextResponse.json({
        success: true,
        sessionState: 'ACTIVE_SESSION',
        uiAction: 'ALLOW_CHAT',
        ticketId,
        status: 'PENDING_ADMIN',
        reply: handoffReply,
        adminQueuePayload: buildAdminQueuePayload(ticket),
        ticket,
      });
    }

    // 3. Normal AI Handling
    const apiKey = process.env.GEMINI_API_KEY;
    let reply = '';
    let usedProvider = 'fallback';

    if (apiKey) {
      const systemInstruction = buildGuardrailSystemInstruction({
        userName,
        role,
        pathname,
      });

      const contents = messages.slice(-8).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      for (const model of GEMINI_MODELS) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemInstruction }] },
                contents,
                generationConfig: { temperature: aiCfg.aiTemperature, maxOutputTokens: 500 },
              }),
              signal: AbortSignal.timeout(12000),
            }
          );

          if (!res.ok) continue;
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) {
            reply = text;
            usedProvider = model;
            break;
          }
        } catch {
          continue;
        }
      }
    }

    if (!reply) {
      reply = buildGuardrailedFallbackReply(lastMessage, role);
    }

    recordPolicyAuditLog({
      ticketId,
      userEmail,
      role,
      decision: policy.decision,
      ruleGroup: policy.ruleGroup,
      auditNote: policy.auditNote,
      messagePreview: lastMessage,
    });

    return NextResponse.json({
      success: true,
      sessionState: 'ACTIVE_SESSION',
      uiAction: 'ALLOW_CHAT',
      ticketId,
      status: 'AI_HANDLING',
      policyDecision: policy.decision,
      policyRuleGroup: policy.ruleGroup,
      auditNote: policy.auditNote,
      reply,
      provider: usedProvider,
    });
  } catch {
    return NextResponse.json(
      { success: false, reply: 'Xin lỗi, đã có lỗi xảy ra. Bạn vui lòng thử lại.' },
      { status: 400 }
    );
  }
}
