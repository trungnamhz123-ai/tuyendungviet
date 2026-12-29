import { Role, AllowedPortal } from '@/types/common';

export type StrictRole = 'CANDIDATE' | 'RECRUITER' | 'ADMIN';
export type TargetPortal = 'CANDIDATE_PORTAL' | 'RECRUITER_PORTAL' | 'ADMIN_PORTAL';

export interface RbacDecision {
  decision: 'ALLOW' | 'DENY';
  pinnedRole: StrictRole;
  targetPortal: TargetPortal;
  reason: string;
  redirectPath: string;
}

export function toStrictRole(role: Role | string | undefined): StrictRole {
  if (role === 'Admin' || role === 'ADMIN') return 'ADMIN';
  if (role === 'Recruiter' || role === 'RECRUITER') return 'RECRUITER';
  return 'CANDIDATE';
}

export function toTargetPortal(portal: AllowedPortal | TargetPortal | string | undefined): TargetPortal {
  if (portal === 'admin' || portal === 'ADMIN_PORTAL') return 'ADMIN_PORTAL';
  if (portal === 'recruiter' || portal === 'RECRUITER_PORTAL') return 'RECRUITER_PORTAL';
  return 'CANDIDATE_PORTAL';
}

export function getHomePathForRole(role: StrictRole): string {
  if (role === 'ADMIN') return '/dashboard';
  if (role === 'RECRUITER') return '/tuyen-dung';
  return '/tim-viec';
}

function portalToAllowedKey(portal: TargetPortal): AllowedPortal {
  if (portal === 'ADMIN_PORTAL') return 'admin';
  if (portal === 'RECRUITER_PORTAL') return 'recruiter';
  return 'candidate';
}

/**
 * RBAC Policy Engine:
 * - Cô lập 3 vai trò gốc: CANDIDATE, RECRUITER, ADMIN
 * - Admin luôn chỉ hoạt động trong ADMIN_PORTAL
 * - Candidate / Recruiter chỉ hoạt động trong cổng gốc, trừ khi có Allowed_Portals do ADMIN cấp
 */
export function evaluatePortalAccess(
  roleInput: Role | string | undefined,
  portalInput: AllowedPortal | TargetPortal | string | undefined,
  allowedPortals?: AllowedPortal[]
): RbacDecision {
  const pinnedRole = toStrictRole(roleInput);
  const targetPortal = toTargetPortal(portalInput);
  const defaultRedirect = getHomePathForRole(pinnedRole);

  if (pinnedRole === 'ADMIN') {
    if (targetPortal === 'ADMIN_PORTAL') {
      return {
        decision: 'ALLOW',
        pinnedRole,
        targetPortal,
        reason: 'Tài khoản ADMIN hợp lệ khi truy cập ADMIN_PORTAL.',
        redirectPath: '/dashboard',
      };
    }
    return {
      decision: 'DENY',
      pinnedRole,
      targetPortal,
      reason: 'Tài khoản Admin bị giới hạn chỉ hoạt động trong không gian Quản trị hệ thống.',
      redirectPath: '/dashboard',
    };
  }

  // Kiểm tra danh sách Allowed_Portals do Admin cấp (nếu có)
  const portalKey = portalToAllowedKey(targetPortal);
  if (Array.isArray(allowedPortals) && allowedPortals.length > 0) {
    if (allowedPortals.includes(portalKey) && portalKey !== 'admin') {
      return {
        decision: 'ALLOW',
        pinnedRole,
        targetPortal,
        reason: `Được phép truy cập ${targetPortal} theo cấu hình Allowed_Portals do Admin cấp.`,
        redirectPath: targetPortal === 'RECRUITER_PORTAL' ? '/tuyen-dung' : '/tim-viec',
      };
    }
  }

  if (pinnedRole === 'CANDIDATE') {
    if (targetPortal === 'CANDIDATE_PORTAL') {
      return {
        decision: 'ALLOW',
        pinnedRole,
        targetPortal,
        reason: 'Tài khoản CANDIDATE hợp lệ khi truy cập CANDIDATE_PORTAL.',
        redirectPath: '/tim-viec',
      };
    }
    return {
      decision: 'DENY',
      pinnedRole,
      targetPortal,
      reason: 'Tài khoản Ứng viên không có quyền truy cập cổng Nhà tuyển dụng/Quản trị. Vui lòng sử dụng đúng cổng dành cho Ứng viên.',
      redirectPath: defaultRedirect,
    };
  }

  // RECRUITER
  if (targetPortal === 'RECRUITER_PORTAL') {
    return {
      decision: 'ALLOW',
      pinnedRole,
      targetPortal,
      reason: 'Tài khoản RECRUITER hợp lệ khi truy cập RECRUITER_PORTAL.',
      redirectPath: '/tuyen-dung',
    };
  }

  return {
    decision: 'DENY',
    pinnedRole,
    targetPortal,
    reason: 'Tài khoản Nhà tuyển dụng không thể chuyển sang hoặc đăng nhập giao diện Ứng viên/Quản trị.',
    redirectPath: defaultRedirect,
  };
}
