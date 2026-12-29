import { NextResponse } from 'next/server';

/**
 * POST /api/auth/logout
 * Hỗ trợ đăng xuất theo từng luồng portal (admin / recruiter / candidate) hoặc toàn bộ.
 */
export async function POST(request: Request) {
  let portal: string | null = null;
  try {
    const { searchParams } = new URL(request.url);
    portal = searchParams.get('portal');
    if (!portal) {
      const body = await request.json().catch(() => ({}));
      portal = body?.portal || null;
    }
  } catch { }

  const response = NextResponse.json({
    success: true,
    message: 'Đăng xuất thành công, đã xóa phiên làm việc.',
    timestamp: new Date().toISOString(),
  });

  if (portal === 'admin' || portal === 'recruiter' || portal === 'candidate') {
    response.cookies.set(`${portal}_auth_token`, '', { path: '/', maxAge: 0 });
    response.cookies.set(`${portal}_user_role`, '', { path: '/', maxAge: 0 });
    response.cookies.set('auth_token', '', { path: '/', maxAge: 0 });
    response.cookies.set('user_role', '', { path: '/', maxAge: 0 });
    return response;
  }

  // Xóa toàn bộ cookie nếu không chỉ định portal
  response.cookies.set('auth_token', '', { path: '/', maxAge: 0 });
  response.cookies.set('user_role', '', { path: '/', maxAge: 0 });
  response.cookies.set('app_access_token', '', { path: '/', maxAge: 0 });
  response.cookies.set('admin_auth_token', '', { path: '/', maxAge: 0 });
  response.cookies.set('admin_user_role', '', { path: '/', maxAge: 0 });
  response.cookies.set('recruiter_auth_token', '', { path: '/', maxAge: 0 });
  response.cookies.set('recruiter_user_role', '', { path: '/', maxAge: 0 });
  response.cookies.set('candidate_auth_token', '', { path: '/', maxAge: 0 });
  response.cookies.set('candidate_user_role', '', { path: '/', maxAge: 0 });

  return response;
}
