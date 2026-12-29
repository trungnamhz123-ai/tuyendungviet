import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { evaluatePortalAccess } from '@/lib/auth/rbac';
import { AllowedPortal } from '@/types/common';

function parseAllowedPortals(rawCookie: string | undefined): AllowedPortal[] | undefined {
  if (!rawCookie) return undefined;
  try {
    const parsed = JSON.parse(decodeURIComponent(rawCookie));
    return Array.isArray(parsed) ? (parsed as AllowedPortal[]) : undefined;
  } catch {
    return undefined;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const legacyAuthToken =
    request.cookies.get('auth_token')?.value || request.cookies.get('app_access_token')?.value;
  const legacyUserRole = request.cookies.get('user_role')?.value;
  const allowedPortals = parseAllowedPortals(request.cookies.get('allowed_portals')?.value);

  const adminToken =
    request.cookies.get('admin_auth_token')?.value ||
    (legacyUserRole === 'Admin' ? legacyAuthToken : undefined);
  const adminRole =
    request.cookies.get('admin_user_role')?.value ||
    (legacyUserRole === 'Admin' ? 'Admin' : undefined);

  const recruiterToken =
    request.cookies.get('recruiter_auth_token')?.value ||
    (legacyUserRole === 'Recruiter' ? legacyAuthToken : undefined);
  const recruiterRole =
    request.cookies.get('recruiter_user_role')?.value ||
    (legacyUserRole === 'Recruiter' ? 'Recruiter' : undefined);

  const candidateToken =
    request.cookies.get('candidate_auth_token')?.value ||
    (legacyUserRole === 'Candidate' ? legacyAuthToken : undefined);
  const candidateRole =
    request.cookies.get('candidate_user_role')?.value ||
    (legacyUserRole === 'Candidate' ? 'Candidate' : undefined);

  const isAdminRoute =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/users') ||
    pathname.startsWith('/companies') ||
    pathname.startsWith('/admin-jobs') ||
    pathname.startsWith('/admin-chatbox') ||
    pathname.startsWith('/admin-governance') ||
    pathname.startsWith('/contacts') ||
    pathname.startsWith('/resumes') ||
    pathname.startsWith('/admin');

  const isRecruiterRoute =
    pathname.startsWith('/tuyen-dung') ||
    pathname.startsWith('/jobs') ||
    pathname.startsWith('/applications');

  const isCandidatePortalRoute =
    pathname === '/' ||
    pathname.startsWith('/tim-viec') ||
    pathname.startsWith('/goi-y-ai') ||
    pathname.startsWith('/tao-cv') ||
    pathname.startsWith('/profile');

  // ── 1. BẢO VỆ CỔNG ADMIN (ADMIN_PORTAL) ──
  if (isAdminRoute) {
    if (!adminToken) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('portal', 'admin');
      loginUrl.searchParams.set('from', pathname);
      loginUrl.searchParams.set('notice', 'admin_auth_required');
      return NextResponse.redirect(loginUrl);
    }

    const rbac = evaluatePortalAccess(adminRole, 'ADMIN_PORTAL', allowedPortals);
    if (rbac.decision === 'DENY') {
      const redirectUrl = new URL(rbac.redirectPath, request.url);
      redirectUrl.searchParams.set('error', 'forbidden_admin');
      redirectUrl.searchParams.set('msg', encodeURIComponent(rbac.reason));
      return NextResponse.redirect(redirectUrl);
    }
  }

  // ── 2. BẢO VỆ CỔNG NHÀ TUYỂN DỤNG (RECRUITER_PORTAL) ──
  if (isRecruiterRoute) {
    if (!recruiterToken) {
      // Cho phép khách chưa đăng nhập xem trang giới thiệu /tuyen-dung ở chế độ Guest,
      // nhưng chặn các route nghiệp vụ /jobs, /applications nếu chưa đăng nhập
      if (pathname.startsWith('/jobs') || pathname.startsWith('/applications')) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('portal', 'recruiter');
        loginUrl.searchParams.set('from', pathname);
        loginUrl.searchParams.set('notice', 'recruiter_auth_required');
        return NextResponse.redirect(loginUrl);
      }
    } else if (recruiterRole) {
      const rbac = evaluatePortalAccess(recruiterRole, 'RECRUITER_PORTAL', allowedPortals);
      if (rbac.decision === 'DENY') {
        const redirectUrl = new URL(rbac.redirectPath, request.url);
        redirectUrl.searchParams.set('error', 'forbidden_recruiter');
        redirectUrl.searchParams.set('msg', encodeURIComponent(rbac.reason));
        return NextResponse.redirect(redirectUrl);
      }
    }
  }

  // ── 3. BẢO VỆ CỔNG ỨNG VIÊN (CANDIDATE_PORTAL) ──
  if (isCandidatePortalRoute && candidateToken && candidateRole) {
    const rbac = evaluatePortalAccess(candidateRole, 'CANDIDATE_PORTAL', allowedPortals);
    if (rbac.decision === 'DENY') {
      const redirectUrl = new URL(rbac.redirectPath, request.url);
      redirectUrl.searchParams.set('error', 'forbidden_candidate');
      redirectUrl.searchParams.set('msg', encodeURIComponent(rbac.reason));
      return NextResponse.redirect(redirectUrl);
    }
  }

  // ── 4. TRÁNH ĐĂNG NHẬP CHÉO KHI ĐÃ CÓ PHIÊN CÙNG PORTAL ──
  if (pathname === '/login') {
    const portalParam = request.nextUrl.searchParams.get('portal');
    if (portalParam === 'admin' && adminToken && adminRole === 'Admin') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    if (portalParam === 'recruiter' && recruiterToken && recruiterRole === 'Recruiter') {
      return NextResponse.redirect(new URL('/tuyen-dung', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/tim-viec/:path*',
    '/goi-y-ai/:path*',
    '/tao-cv/:path*',
    '/tuyen-dung/:path*',
    '/dashboard/:path*',
    '/users/:path*',
    '/companies/:path*',
    '/admin-jobs/:path*',
    '/admin-chatbox/:path*',
    '/admin-governance/:path*',
    '/contacts/:path*',
    '/resumes/:path*',
    '/jobs/:path*',
    '/applications/:path*',
    '/profile/:path*',
    '/login',
  ],
};
