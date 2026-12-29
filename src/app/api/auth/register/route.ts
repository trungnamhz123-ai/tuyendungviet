import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { pushNotification } from '@/lib/notifications/store';
import { sendCandidateRegisterOtpEmail } from '@/lib/email/mailer';
import { hashPassword } from '@/lib/auth/password';

export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { name, email, phone, password, role, verifyChannel = 'email' } = body as {
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
      role?: string;
      verifyChannel?: 'email' | 'phone';
    };

    if (!email) {
      return NextResponse.json(
        {
          success: false,
          message: 'Vui lòng cung cấp Email đăng ký',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedPhone = (phone || '').replace(/\s+/g, '').trim();

    if (verifyChannel === 'phone') {
      const phoneRegex = /^(0|\+84)[0-9]{8,10}$/;
      if (!normalizedPhone || !phoneRegex.test(normalizedPhone)) {
        return NextResponse.json(
          {
            success: false,
            message: 'Vui lòng nhập Số điện thoại hợp lệ (VD: 0912345678) để nhận mã OTP.',
            data: null,
            timestamp: new Date().toISOString(),
          },
          { status: 400 }
        );
      }
    }

    // Chặn không cho tự đăng ký tài khoản có chữ admin
    if (normalizedEmail.includes('admin')) {
      return NextResponse.json(
        {
          success: false,
          message: 'Email chứa từ khóa "admin" là tài khoản quản trị hệ thống, không thể tự đăng ký.',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    let user = await UserModel.findOne({ email: normalizedEmail });

    if (user && user.isVerified !== false && user.status === 'Active') {
      return NextResponse.json(
        {
          success: false,
          message: 'Tài khoản Email này đã tồn tại trong hệ thống. Vui lòng chuyển sang Đăng nhập!',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    const assignedRole = role === 'Recruiter' ? 'Recruiter' : 'Candidate';
    const passwordHash = password && password.length >= 6 ? hashPassword(password) : undefined;
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    if (user) {
      // Tài khoản chưa xác thực -> cập nhật lại OTP mới
      user.fullName = name?.trim() || user.fullName || normalizedEmail.split('@')[0];
      if (normalizedPhone) user.phone = normalizedPhone;
      if (passwordHash) user.passwordHash = passwordHash;
      user.otpCode = otpCode;
      user.otpExpiresAt = otpExpiresAt;
      user.isVerified = false;
      user.status = 'Inactive';
      await user.save();
    } else {
      user = await UserModel.create({
        email: normalizedEmail,
        passwordHash,
        fullName: name?.trim() || normalizedEmail.split('@')[0],
        phone: normalizedPhone || undefined,
        role: assignedRole,
        status: 'Inactive',
        isVerified: false,
        otpCode,
        otpExpiresAt,
        allowedPortals: assignedRole === 'Recruiter' ? ['recruiter'] : ['candidate'],
      });
    }

    let smsOtpDemo: string | undefined;
    let deliveryMessage = '';

    if (verifyChannel === 'phone') {
      // SMS Gateway sandbox (hiển thị OTP sandbox để xác thực SĐT ngay khi chưa tích hợp nhà mạng)
      smsOtpDemo = otpCode;
      deliveryMessage = `Đã gửi mã OTP xác thực tới số điện thoại ${normalizedPhone}.`;
    } else {
      try {
        await sendCandidateRegisterOtpEmail(normalizedEmail, otpCode, name);
        deliveryMessage = `Đã gửi mã OTP 6 chữ số tới Gmail ${normalizedEmail}. Vui lòng kiểm tra hộp thư (hoặc thư rác)!`;
      } catch (mailErr) {
        console.warn('Register email OTP SMTP fallback:', mailErr);
        smsOtpDemo = otpCode;
        deliveryMessage = `Hệ thống SMTP đang bận, mã OTP tạm thời của bạn được hiển thị bên dưới để xác thực.`;
      }
    }

    try {
      pushNotification({
        title: assignedRole === 'Recruiter' ? 'Nhà tuyển dụng mới đăng ký' : 'Ứng viên mới đăng ký',
        message: `Tài khoản ${normalizedEmail} (${name || 'Không tên'}) đang chờ xác thực OTP (${verifyChannel === 'phone' ? 'SĐT' : 'Gmail'}).`,
        type: assignedRole === 'Recruiter' ? 'company' : 'user',
        link: '/users',
      });
    } catch (e) {
      console.warn('Push notif error:', e);
    }

    return NextResponse.json({
      success: true,
      requiresVerification: true,
      verifyChannel,
      smsOtpDemo,
      message: deliveryMessage,
      data: {
        id: user._id.toString(),
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('Register API Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi khi lưu tài khoản vào cơ sở dữ liệu',
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

