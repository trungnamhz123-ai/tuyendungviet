import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { pushNotification } from '@/lib/notifications/store';
import { sendOtpEmail } from '@/lib/email/mailer';
import { hashPassword } from '@/lib/auth/password';

export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();

    const {
      fullName,
      email,
      phone,
      password,
      companyName,
      location,
      employeeScale,
      industry,
      taxCode,
      licenseNumber,
      licenseFileUrl,
      representativeName,
      companyAddress,
      website,
      recruiterTermsConsent,
    } = body;

    // Basic Validation
    if (!email || !phone || !companyName) {
      return NextResponse.json(
        {
          success: false,
          message: 'Vui lòng cung cấp đầy đủ các thông tin bắt buộc (Email, SĐT, Tên công ty).',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Generate random 6-digit OTP
    const generatedOtp = crypto.randomInt(100000, 1000000).toString();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // Expires in 10 mins

    let user = await UserModel.findOne({ email: normalizedEmail });

    if (user && user.isVerified) {
      return NextResponse.json(
        {
          success: false,
          message: 'Email này đã đăng ký tài khoản Nhà tuyển dụng và đã được xác thực. Vui lòng đăng nhập!',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    const userData = {
      email: normalizedEmail,
      ...(password && String(password).length >= 6 ? { passwordHash: hashPassword(String(password)) } : {}),
      role: 'Recruiter',
      status: 'Active',
      fullName: fullName || representativeName || 'Đại diện Nhà tuyển dụng',
      phone,
      companyName,
      taxCode: taxCode || '',
      licenseNumber: licenseNumber || '',
      licenseFileUrl: licenseFileUrl || '',
      companyAddress: companyAddress || location || '',
      industry: industry || 'Công nghệ thông tin',
      employeeScale: employeeScale || '50-200 nhân viên',
      website: website || '',
      isVerified: false,
      otpCode: generatedOtp,
      otpExpiresAt,
      ...(recruiterTermsConsent && typeof recruiterTermsConsent === 'object'
        ? {
            recruiterTermsConsent: {
              accepted: Boolean(recruiterTermsConsent.accepted),
              acceptedAt: recruiterTermsConsent.accepted ? new Date() : null,
              revokedAt: recruiterTermsConsent.accepted ? null : new Date(),
              policyVersion: String(recruiterTermsConsent.policyVersion || 'v1.0'),
            },
          }
        : {}),
    };

    if (user) {
      Object.assign(user, userData);
      await user.save();
    } else {
      user = await UserModel.create(userData);
    }

    // Send real OTP email via Gmail SMTP
    await sendOtpEmail(normalizedEmail, generatedOtp, companyName);

    // 🔔 Real-time push thông báo Nhà tuyển dụng đăng ký mới tới Admin
    try {
      pushNotification({
        title: 'Doanh nghiệp đăng ký tài khoản mới',
        message: `Công ty "${companyName}" (Đại diện: ${userData.fullName}, Email: ${normalizedEmail}) vừa đăng ký cổng Nhà tuyển dụng.`,
        type: 'company',
        link: '/companies',
      });
    } catch (e) {
      console.warn('Push notif error:', e);
    }

    return NextResponse.json({
      success: true,
      message: `Mã OTP 6 chữ số đã được gửi đến email ${normalizedEmail}. Vui lòng kiểm tra hộp thư (hoặc thư mục Spam).`,
      data: {
        email: normalizedEmail,
        otpSent: true,
        expiresInSeconds: 600,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('Register Recruiter Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi xử lý đăng ký Nhà tuyển dụng',
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
