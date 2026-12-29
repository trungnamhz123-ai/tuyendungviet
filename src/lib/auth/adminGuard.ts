import { NextResponse } from 'next/server';
import { evaluatePortalAccess } from '@/lib/auth/rbac';
import { AllowedPortal } from '@/types/common';

function parseCookies(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  const map: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      map[key] = decodeURIComponent(val);
    } catch {
      map[key] = val;
    }
  }
  return map;
}

export function requireAdmin(
  request: Request
): { ok: true; adminEmail: string } | { ok: false; response: NextResponse } {
  const cookies = parseCookies(request.headers.get('cookie'));
  const legacyRole = cookies.user_role;
  const legacyToken = cookies.auth_token || cookies.app_access_token;

  const adminToken =
    cookies.admin_auth_token || (legacyRole === 'Admin' ? legacyToken : undefined);
  const adminRole =
    cookies.admin_user_role || (legacyRole === 'Admin' ? 'Admin' : undefined);

  if (!adminToken) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: 'Yêu cầu đăng nhập Quản trị viên (401).' },
        { status: 401 }
      ),
    };
  }

  let allowedPortals: AllowedPortal[] | undefined;
  if (cookies.allowed_portals) {
    try {
      const parsed = JSON.parse(cookies.allowed_portals);
      if (Array.isArray(parsed)) allowedPortals = parsed as AllowedPortal[];
    } catch {}
  }

  const rbac = evaluatePortalAccess(adminRole, 'ADMIN_PORTAL', allowedPortals);
  if (rbac.decision === 'DENY') {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: rbac.reason || 'Không có quyền Quản trị viên (403).' },
        { status: 403 }
      ),
    };
  }

  const adminEmail = cookies.admin_user_email || cookies.user_email || 'admin@tuyendung.vn';
  return { ok: true, adminEmail };
}
