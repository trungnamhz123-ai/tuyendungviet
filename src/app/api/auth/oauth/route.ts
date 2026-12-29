import { NextResponse } from 'next/server';
import {
  applySessionCookies,
  findOrCreateOAuthUser,
  OAuthProvider,
  resolveSafeRedirect,
} from '@/lib/auth/oauth';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      provider?: OAuthProvider;
      email?: string;
      name?: string;
      avatar?: string;
      role?: 'Candidate' | 'Recruiter';
      rememberMe?: boolean;
      from?: string | null;
    };

    const provider = body.provider;
    if (provider !== 'google' && provider !== 'facebook') {
      return NextResponse.json(
        { success: false, message: 'Nhà cung cấp OAuth không hợp lệ (chỉ hỗ trợ google hoặc facebook).' },
        { status: 400 }
      );
    }

    const email = body.email?.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng cung cấp Email hợp lệ để liên kết tài khoản.' },
        { status: 400 }
      );
    }

    const providerId = `${provider}_${Buffer.from(email).toString('base64url').slice(0, 24)}`;
    const result = await findOrCreateOAuthUser({
      provider,
      providerId,
      email,
      name: body.name,
      avatar: body.avatar,
      requestedRole: body.role,
    });

    if (!result.ok) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: result.status }
      );
    }

    const token = `oauth_${provider}_${Date.now()}`;
    const rememberMe = body.rememberMe ?? true;
    const redirectTo =
      result.isNewUser && result.user.role === 'Candidate'
        ? '/profile?tab=info&onboarding=1'
        : resolveSafeRedirect(result.user.role, body.from);

    const response = NextResponse.json({
      success: true,
      message: result.isNewUser
        ? `Đã tự động tạo và liên kết tài khoản ${provider === 'google' ? 'Google' : 'Facebook'} thành công`
        : result.wasLinked
        ? `Đã liên kết tài khoản ${provider === 'google' ? 'Google' : 'Facebook'} với tài khoản hiện có`
        : 'Đăng nhập thành công',
      data: result.user,
      isNewUser: result.isNewUser,
      wasLinked: result.wasLinked,
      redirectTo,
    });

    applySessionCookies(response, result.user.role, token, rememberMe);
    return response;
  } catch (error) {
    console.error('OAuth login error:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi máy chủ khi đăng nhập bằng mạng xã hội' },
      { status: 500 }
    );
  }
}
