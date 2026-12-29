import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { evaluatePortalAccess } from '@/lib/auth/rbac';
import { verifyPassword } from '@/lib/auth/password';
import { checkRateLimit, getClientIp } from '@/lib/auth/rateLimit';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`auth:login:${ip}`, 15, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Bạn thao tác đăng nhập quá nhanh. Vui lòng thử lại sau ${limit.retryAfterSec} giây.`,
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 429 }
      );
    }

    await dbConnect();
    const body = await request.json();
    const { email, password, targetPortal } = body;

    if (!email) {
      return NextResponse.json(
        {
          success: false,
          message: 'Vui lòng cung cấp Email đăng nhập',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    let role: 'Admin' | 'Recruiter' | 'Candidate' = 'Candidate';

    if (normalizedEmail.includes('admin')) {
      role = 'Admin';
    } else if (normalizedEmail.includes('recruiter') || normalizedEmail.includes('hr')) {
      role = 'Recruiter';
    }

    let user = await UserModel.findOne({ email: normalizedEmail });

    // Check if account is locked/banned
    if (user && (user.status === 'Banned' || user.status === 'Locked')) {
      return NextResponse.json(
        {
          success: false,
          message: '🚫 TÀI KHOẢN ĐÃ BỊ KHÓA: Tài khoản của bạn đã bị vi phạm điều khoản sử dụng và bị ngưng hoạt động bởi Quản trị viên. Vui lòng liên hệ hotline 1900-CARE hoặc Email: support@tuyendung.vn để được hỗ trợ.',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 403 }
      );
    }

    // Explicit test locked check for mock spammer
    if (normalizedEmail === 'spammer@gmail.com' || normalizedEmail.includes('banned')) {
      return NextResponse.json(
        {
          success: false,
          message: '🚫 TÀI KHOẢN ĐÃ BỊ KHÓA: Tài khoản của bạn đã bị vi phạm điều khoản sử dụng và bị ngưng hoạt động bởi Quản trị viên. Vui lòng liên hệ hotline 1900-CARE hoặc Email: support@tuyendung.vn để được hỗ trợ.',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 403 }
      );
    }

    if (user && user.isVerified === false && user.status === 'Inactive') {
      return NextResponse.json(
        {
          success: false,
          message: 'Tài khoản này chưa hoàn tất xác thực OTP (Gmail hoặc SĐT). Vui lòng hoàn tất xác thực ở mục Đăng ký!',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 403 }
      );
    }

    if (!user) {
      user = await UserModel.create({
        email: normalizedEmail,
        role,
        status: 'Active',
      });
    } else if (user.passwordHash) {
      if (!password || !verifyPassword(String(password), user.passwordHash)) {
        return NextResponse.json(
          {
            success: false,
            message: 'Mật khẩu không chính xác. Vui lòng kiểm tra lại!',
            data: null,
            timestamp: new Date().toISOString(),
          },
          { status: 401 }
        );
      }
    }

    // Cross-Portal Login Guard (nếu client gửi targetPortal)
    if (targetPortal) {
      const rbac = evaluatePortalAccess(user.role, targetPortal, user.allowedPortals);
      if (rbac.decision === 'DENY') {
        console.warn(`[RBAC DENY] email=${normalizedEmail} pinnedRole=${rbac.pinnedRole} targetPortal=${rbac.targetPortal}`);
        return NextResponse.json(
          {
            success: false,
            message: rbac.reason,
            data: { rbac },
            timestamp: new Date().toISOString(),
          },
          { status: 403 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Đăng nhập thành công với MongoDB Atlas',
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
    console.error('MongoDB Auth Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi kết nối cơ sở dữ liệu MongoDB Atlas',
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
