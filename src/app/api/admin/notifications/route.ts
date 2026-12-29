import { NextResponse } from 'next/server';
import { getNotifications, markRead } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

/** GET /api/admin/notifications — lấy danh sách thông báo */
export async function GET() {
  const data = getNotifications();
  return NextResponse.json({ success: true, data });
}

/** PATCH /api/admin/notifications — đánh dấu đã đọc */
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id } = body; // id hoặc 'all'
    markRead(id ?? 'all');
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
}

