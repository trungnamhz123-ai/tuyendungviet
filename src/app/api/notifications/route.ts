import { NextResponse } from 'next/server';
import { getUserNotifications, markUserNotificationRead } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

/** GET /api/notifications — lấy danh sách thông báo dành cho Ứng viên / Người dùng */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email')?.trim();
  if (!email) {
    return NextResponse.json({ success: true, data: [] });
  }
  const data = getUserNotifications(email);
  return NextResponse.json({ success: true, data });
}

/** PATCH /api/notifications — đánh dấu đã đọc thông báo người dùng */
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, email } = body;
    markUserNotificationRead(id ?? 'all', email);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
}
