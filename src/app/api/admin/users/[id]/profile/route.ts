import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { requireAdmin } from '@/lib/auth/adminGuard';
import { appendAuditLog } from '@/lib/admin/auditLog';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;

  try {
    await dbConnect();
    const { id } = context.params;
    const body = await request.json();

    const allowedFields = [
      'fullName',
      'phone',
      'companyName',
      'taxCode',
      'companyAddress',
      'industry',
      'employeeScale',
      'website',
      'title',
      'location',
      'skills',
      'bio',
    ] as const;

    const updateFields: Record<string, string> = {};
    for (const key of allowedFields) {
      if (body?.[key] !== undefined) {
        updateFields[key] = String(body[key]).trim();
      }
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { success: false, message: 'Không có trường thông tin nào được cập nhật.' },
        { status: 400 }
      );
    }

    const updated = await UserModel.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true }
    )
      .select('-otpCode -otpExpiresAt')
      .lean();

    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy tài khoản người dùng.' },
        { status: 404 }
      );
    }

    appendAuditLog({
      module: 'Chỉnh sửa Hồ sơ Người dùng (Admin)',
      status: 'SUCCESS',
      summary: `Admin cập nhật hồ sơ cho ${updated.email} (${Object.keys(updateFields).join(', ')}).`,
      reason: String(body?.reason || 'Admin hỗ trợ chỉnh sửa thông tin hồ sơ.'),
      actor: 'ADMIN',
    });

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật hồ sơ tài khoản ${updated.email}.`,
      data: updateFields,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Không thể cập nhật hồ sơ.',
      },
      { status: 500 }
    );
  }
}
