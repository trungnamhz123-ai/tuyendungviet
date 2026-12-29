import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { AllowedPortal } from '@/types/common';

/**
 * PATCH /api/admin/users/[id]/permissions
 * Body: { allowedPortals: AllowedPortal[] }
 * Cập nhật danh sách cổng được phép đăng nhập cho một tài khoản.
 * Tài khoản Admin KHÔNG thể bị giới hạn (luôn có toàn quyền).
 */
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await dbConnect();

    // Chỉ duy nhất ADMIN đã xác thực mới được quyền Grant/Revoke Allowed_Portals
    const cookieHeader = request.headers.get('cookie') || '';
    const isAdminCookie = /(?:^|;\s*)(?:admin_user_role|user_role)=Admin(?:;|$)/.test(cookieHeader);
    const adminActorHeader = request.headers.get('x-admin-id') || 'admin-system';

    if (!isAdminCookie) {
      return NextResponse.json(
        {
          success: false,
          message: '🚫 HTTP 403 Forbidden: Chỉ duy nhất tài khoản ADMIN đã xác thực mới có quyền phân quyền đa cổng.',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 403 }
      );
    }

    const { id } = params;
    const body = await request.json();
    const { allowedPortals, adminId } = body as { allowedPortals: AllowedPortal[]; adminId?: string };

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Thiếu user ID', data: null, timestamp: new Date().toISOString() },
        { status: 400 }
      );
    }

    // Validate allowedPortals array
    const validPortals: AllowedPortal[] = ['admin', 'recruiter', 'candidate'];
    if (!Array.isArray(allowedPortals) || allowedPortals.some((p) => !validPortals.includes(p))) {
      return NextResponse.json(
        { success: false, message: 'allowedPortals không hợp lệ', data: null, timestamp: new Date().toISOString() },
        { status: 400 }
      );
    }

    const user = await UserModel.findById(id);

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy người dùng', data: null, timestamp: new Date().toISOString() },
        { status: 404 }
      );
    }

    // Admin KHÔNG bị giới hạn portal — bảo vệ tài khoản quản trị
    if (user.role === 'Admin') {
      return NextResponse.json(
        {
          success: false,
          message: '🛡️ Tài khoản Admin có toàn quyền hệ thống, không thể giới hạn cổng đăng nhập.',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 403 }
      );
    }

    // Cập nhật allowedPortals & lưu Audit Log
    user.allowedPortals = allowedPortals.length > 0 ? allowedPortals : undefined;
    user.permissionAuditLogs = user.permissionAuditLogs || [];
    user.permissionAuditLogs.push({
      adminId: adminId || adminActorHeader,
      targetUserId: user._id.toString(),
      grantedPortals: allowedPortals,
      timestamp: new Date(),
    });
    await user.save();

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật phân quyền cổng đăng nhập cho ${user.email}`,
      data: {
        id: user._id.toString(),
        email: user.email,
        role: user.role,
        status: user.status,
        allowedPortals: user.allowedPortals ?? null,
        createdAt: user.createdAt ? user.createdAt.toISOString() : new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('Update permissions error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi server',
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

