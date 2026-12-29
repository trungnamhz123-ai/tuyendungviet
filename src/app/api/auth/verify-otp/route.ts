import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { checkRateLimit, getClientIp } from '@/lib/auth/rateLimit';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`auth:otp:${ip}`, 10, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Quá số lần thử mã OTP cho phép. Vui lòng đợi ${limit.retryAfterSec} giây.`,
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 429 }
      );
    }

    await dbConnect();
    const body = await request.json();
    const { email, otpCode } = body;

    if (!email || !otpCode) {
      return NextResponse.json(
        {
          success: false,
          message: 'Vui lòng cung cấp Email và Mã xác nhận OTP.',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await UserModel.findOne({ email: normalizedEmail });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: 'Không tìm thấy thông tin đăng ký cho email này.',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 404 }
      );
    }

    if (user.otpExpiresAt && new Date(user.otpExpiresAt).getTime() < Date.now()) {
      return NextResponse.json(
        {
          success: false,
          message: 'Mã OTP đã hết hạn (quá 10 phút). Vui lòng bấm Gửi lại OTP!',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    // Verify exact OTP stored in MongoDB
    const isOtpValid = Boolean(user.otpCode && user.otpCode === otpCode.trim());

    if (!isOtpValid) {
      return NextResponse.json(
        {
          success: false,
          message: 'Mã OTP không chính xác. Vui lòng kiểm tra lại email!',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    // Mark user as verified & active
    user.isVerified = true;
    user.status = 'Active';
    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    await user.save();

    return NextResponse.json({
      success: true,
      message:
        user.role === 'Recruiter'
          ? 'Xác thực tài khoản Nhà tuyển dụng thành công!'
          : 'Xác thực tài khoản thành công!',
      data: {
        id: user._id.toString(),
        email: user.email,
        name: user.fullName,
        role: user.role,
        fullName: user.fullName,
        companyName: user.companyName,
        phone: user.phone,
        status: user.status,
        createdAt: user.createdAt ? user.createdAt.toISOString() : new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('Verify OTP Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi khi xác thực mã OTP',
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
