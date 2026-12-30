import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { ApplicationModel } from '@/lib/db/models/Application';
import { mockApplications } from '@/features/applications/data/mockApplications';
import { requireAdmin } from '@/lib/auth/adminGuard';
import { appendAuditLog } from '@/lib/admin/auditLog';
import { pushNotification } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;

  try {
    await dbConnect();
    const docs = (await ApplicationModel.find({}).sort({ appliedAt: -1, createdAt: -1 }).lean()) as Array<
      Record<string, unknown>
    >;

    const data = docs.map((d) => ({
      id: String(d._id),
      jobId: String(d.jobId || ''),
      jobTitle: String(d.jobTitle || 'Tin tuyển dụng'),
      candidateName: String(d.candidateName || ''),
      candidateEmail: String(d.candidateEmail || ''),
      avatarUrl: d.avatarUrl ? String(d.avatarUrl) : undefined,
      cvUrl: String(d.cvUrl || ''),
      status: String(d.status || 'Pending'),
      appliedAt: d.appliedAt ? new Date(String(d.appliedAt)).toISOString() : new Date().toISOString(),
    }));

    return NextResponse.json({
      success: true,
      dbConnected: true,
      data,
    });
  } catch {
    return NextResponse.json({
      success: true,
      dbConnected: false,
      data: mockApplications,
    });
  }
}

export async function PATCH(request: Request) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    const status = String(body?.status || '').trim();
    const reason = String(body?.reason || '').trim();

    if (!id || !['Pending', 'Reviewed', 'Approved', 'Rejected'].includes(status)) {
      return NextResponse.json(
        { success: false, message: 'Thiếu ID đơn ứng tuyển hoặc trạng thái không hợp lệ.' },
        { status: 400 }
      );
    }

    await dbConnect();
    const updated = await ApplicationModel.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy đơn ứng tuyển trong cơ sở dữ liệu.' },
        { status: 404 }
      );
    }

    appendAuditLog({
      module: 'Quản lý Đơn ứng tuyển (Admin)',
      status: 'SUCCESS',
      summary: `Admin đổi trạng thái đơn ứng tuyển ${updated.candidateEmail} (${updated.jobTitle}) -> ${status}.`,
      reason: reason || 'Admin can thiệp xử lý hồ sơ ứng tuyển.',
      actor: 'ADMIN',
    });

    try {
      pushNotification({
        title: 'Cập nhật hồ sơ ứng tuyển từ Quản trị viên',
        message: `Đơn ứng tuyển vị trí "${updated.jobTitle}" của ${updated.candidateEmail} đã được cập nhật sang trạng thái: ${status}.`,
        type: 'application',
        link: '/profile?tab=applied',
      });
    } catch {
      // Ignore notification error
    }

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật trạng thái đơn ứng tuyển sang "${status}".`,
      data: {
        id: String(updated._id),
        status: updated.status,
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Không thể cập nhật đơn ứng tuyển.',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get('id') || '').trim();
    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Thiếu ID đơn ứng tuyển cần xóa.' },
        { status: 400 }
      );
    }

    await dbConnect();
    const deleted = await ApplicationModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy đơn ứng tuyển.' },
        { status: 404 }
      );
    }

    appendAuditLog({
      module: 'Quản lý Đơn ứng tuyển (Admin)',
      status: 'SUCCESS',
      summary: `Admin đã xóa đơn ứng tuyển của ${deleted.candidateEmail} (${deleted.jobTitle}).`,
      reason: 'Xóa hồ sơ vi phạm hoặc trùng lặp.',
      actor: 'ADMIN',
    });

    return NextResponse.json({
      success: true,
      message: 'Đã xóa đơn ứng tuyển thành công.',
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Không thể xóa đơn ứng tuyển.',
      },
      { status: 500 }
    );
  }
}
