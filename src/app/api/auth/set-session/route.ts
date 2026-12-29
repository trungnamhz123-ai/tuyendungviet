import { NextResponse } from 'next/server';
import { signSessionToken } from '@/lib/auth/session';

/**
 * POST /api/auth/set-session
 * Set server-side cookies for auth_token & user_role, then return redirect URL.
 * This ensures cookies are present BEFORE the browser navigates to protected routes.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { role, token, redirectTo, rememberMe = true } = body as {
      role: string;
      token: string;
      redirectTo: string;
      rememberMe?: boolean;
    };

    if (!role || !token || !redirectTo) {
      return NextResponse.json(
        { success: false, message: 'Missing role, token or redirectTo' },
        { status: 400 }
      );
    }

    // Validate role
    const allowedRoles = ['Admin', 'Recruiter', 'Candidate'];
    if (!allowedRoles.includes(role)) {
      return NextResponse.json(
        { success: false, message: 'Invalid role' },
        { status: 400 }
      );
    }

    const response = NextResponse.json({
      success: true,
      redirectTo,
    });

    const cookieBase = {
      path: '/',
      httpOnly: false,
      sameSite: 'lax' as const,
      ...(rememberMe ? { maxAge: 86400 * 7 } : {}),
    };

    const signedToken =
      token.startsWith('mock_token_') || !token.includes('.')
        ? signSessionToken(role, rememberMe ? 86400 * 7 : 86400)
        : token;

    response.cookies.set('auth_token', signedToken, cookieBase);
    response.cookies.set('user_role', role, cookieBase);

    const portalPrefix =
      role === 'Admin' ? 'admin' : role === 'Recruiter' ? 'recruiter' : 'candidate';
    response.cookies.set(`${portalPrefix}_auth_token`, signedToken, cookieBase);
    response.cookies.set(`${portalPrefix}_user_role`, role, cookieBase);
    response.cookies.set('auth_remember_me', rememberMe ? '1' : '0', cookieBase);

    return response;
  } catch (error) {
    console.error('set-session error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

