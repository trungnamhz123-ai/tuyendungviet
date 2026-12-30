import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/adminGuard';
import { appendAuditLog } from '@/lib/admin/auditLog';
import { getNotifications, pushNotification } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;

  const items = getNotifications().slice(0, 30);
  return NextResponse.json({
    success: true,
    data: items,
  });
}

export async function POST(request: Request) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const title = String(body?.title || '').trim();
    const message = String(body?.message || '').trim();
    const targetRole = String(body?.targetRole || 'ALL').trim();
    const link = String(body?.link || '').trim() || '/tim-viec';

    if (!title || !message) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng nhập đầy đủ Tiêu đề và Nội dung thông báo.' },
        { status: 400 }
      );
    }

    const prefix =
      targetRole === 'Candidate'
        ? '[Ứng viên] '
        : targetRole === 'Recruiter'
        ? '[Nhà tuyển dụng] '
        : '[Toàn hệ thống] ';

    const created = pushNotification({
      title: `${prefix}${title}`,
      message,
      type: 'system',
      link,
    });

    appendAuditLog({
      module: 'Thông báo Hệ thống (Broadcast)',
      status: 'SUCCESS',
      summary: `Admin phát thông báo "${title}" tới ${targetRole}.`,
      reason: message.slice(0, 140),
      actor: 'ADMIN',
    });

    return NextResponse.json({
      success: true,
      message: 'Đã phát thông báo tới hệ thống theo thời gian thực.',
      data: created,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Không thể gửi thông báo.',
      },
      { status: 500 }
    );
  }
}
