import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel, IUserDocument } from '@/lib/db/models/User';
import { mockUsers } from '@/features/admin/data/mockAdmin';
import { requireAdmin } from '@/lib/auth/adminGuard';
import { appendAuditLog } from '@/lib/admin/auditLog';
import { listVipTransactions, getUserVipSummary } from '@/lib/vip/transactionsStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;
  try {
    await dbConnect();
    let users = await UserModel.find({}).sort({ createdAt: -1 });

    if (users.length === 0) {
      const formattedMock = mockUsers.map(({ id, ...rest }) => rest);
      try {
        await UserModel.insertMany(formattedMock, { ordered: false });
      } catch {
        // Ignore duplicate key errors during seed
      }
      users = await UserModel.find({}).sort({ createdAt: -1 });
    }

    const { transactions: allVipTransactions } = await listVipTransactions();

    const data = users.map((u: IUserDocument) => {
      const vipSummary = getUserVipSummary(u.email, allVipTransactions);
      return {
        id: u._id ? u._id.toString() : '',
        email: u.email,
        role: u.role,
        status: u.status,
        allowedPortals: u.allowedPortals ?? undefined,
        aiConsent: u.aiConsent
          ? {
              accepted: Boolean(u.aiConsent.accepted),
              acceptedAt: u.aiConsent.acceptedAt ? new Date(u.aiConsent.acceptedAt).toISOString() : null,
              revokedAt: u.aiConsent.revokedAt ? new Date(u.aiConsent.revokedAt).toISOString() : null,
              policyVersion: u.aiConsent.policyVersion || 'v3.4',
            }
          : { accepted: false, acceptedAt: null, revokedAt: null, policyVersion: 'v3.4' },
        recruiterTermsConsent: u.recruiterTermsConsent
          ? {
              accepted: Boolean(u.recruiterTermsConsent.accepted),
              acceptedAt: u.recruiterTermsConsent.acceptedAt
                ? new Date(u.recruiterTermsConsent.acceptedAt).toISOString()
                : null,
              revokedAt: u.recruiterTermsConsent.revokedAt
                ? new Date(u.recruiterTermsConsent.revokedAt).toISOString()
                : null,
              policyVersion: u.recruiterTermsConsent.policyVersion || 'v1.0',
            }
          : { accepted: false, acceptedAt: null, revokedAt: null, policyVersion: 'v1.0' },
        vipStatus: {
          hasActiveVip: vipSummary.hasActiveVip,
          activeVip: vipSummary.activeVip,
          latestTransaction: vipSummary.latestTransaction
            ? {
                transactionCode: vipSummary.latestTransaction.transactionCode,
                packageName: vipSummary.latestTransaction.packageName,
                status: vipSummary.latestTransaction.status,
                createdAt: vipSummary.latestTransaction.createdAt,
              }
            : null,
        },
        createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
      };
    });

    return NextResponse.json({
      success: true,
      message: 'Lấy danh sách người dùng từ MongoDB Atlas thành công',
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('MongoDB Users Error (fallback to mockUsers):', error);
    return NextResponse.json({
      success: true,
      message: 'Đang hiển thị dữ liệu mẫu cục bộ (MongoDB chưa kết nối)',
      data: mockUsers,
      timestamp: new Date().toISOString(),
    });
  }
}

export async function PATCH(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { userId } = body;

    let user: IUserDocument | null = null;
    if (userId && userId.startsWith('usr-')) {
      user = await UserModel.findOne({ role: { $ne: 'Admin' } });
    } else if (userId) {
      user = await UserModel.findById(userId);
    }

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: 'Không tìm thấy người dùng',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 404 }
      );
    }

    const prevStatus = user.status;
    user.status = user.status === 'Active' ? 'Banned' : 'Active';
    await user.save();

    const guard = requireAdmin(request);
    appendAuditLog({
      module: 'USER_MANAGEMENT',
      status: 'SUCCESS',
      summary: `Đổi trạng thái tài khoản ${user.email}: ${prevStatus} -> ${user.status}`,
      reason: 'Thao tác khóa/mở khóa tài khoản từ trang Quản lý Người dùng',
      actor: guard.ok ? guard.adminEmail : 'admin@tuyendung.vn',
    });

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật trạng thái người dùng trên MongoDB Atlas`,
      data: {
        id: user._id ? user._id.toString() : '',
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('MongoDB Toggle User Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi cập nhật người dùng trên MongoDB',
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;

  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Thiếu userId cần xóa', data: null },
        { status: 400 }
      );
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy người dùng', data: null },
        { status: 404 }
      );
    }

    if (user.role === 'Admin') {
      return NextResponse.json(
        { success: false, message: 'Không thể xóa tài khoản Quản trị viên (Admin)', data: null },
        { status: 403 }
      );
    }

    await UserModel.findByIdAndDelete(userId);
    appendAuditLog({
      module: 'USER_MANAGEMENT',
      status: 'SUCCESS',
      summary: `Xóa tài khoản ${user.email} (Role: ${user.role})`,
      reason: 'Xóa tài khoản vi phạm/không hoạt động bởi Quản trị viên',
      actor: guard.adminEmail,
    });

    return NextResponse.json({
      success: true,
      message: `Đã xóa tài khoản ${user.email} khỏi hệ thống`,
      data: { id: userId },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('MongoDB Delete User Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi xóa tài khoản trên MongoDB',
        data: null,
      },
      { status: 500 }
    );
  }
}
