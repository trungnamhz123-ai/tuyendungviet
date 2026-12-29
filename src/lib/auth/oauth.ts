import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { evaluatePortalAccess } from '@/lib/auth/rbac';
import { signSessionToken } from '@/lib/auth/session';
import { Role, User } from '@/types/common';

export type OAuthProvider = 'google' | 'facebook';

export interface OAuthProfileInput {
  provider: OAuthProvider;
  providerId: string;
  email: string;
  name?: string;
  avatar?: string;
  requestedRole?: 'Candidate' | 'Recruiter';
}

export type OAuthUserResult =
  | {
      ok: true;
      user: User;
      isNewUser: boolean;
      wasLinked: boolean;
    }
  | {
      ok: false;
      status: number;
      message: string;
    };

export function isOAuthConfigured(provider: OAuthProvider): boolean {
  if (provider === 'google') {
    return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  }
  return Boolean(process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET);
}

export function resolveSafeRedirect(role: Role, fromParam?: string | null): string {
  if (role === 'Recruiter') {
    return fromParam && fromParam.startsWith('/tuyen-dung') ? fromParam : '/tuyen-dung';
  }
  const isForbiddenAdmin =
    fromParam &&
    (fromParam.startsWith('/dashboard') ||
      fromParam.startsWith('/users') ||
      fromParam.startsWith('/companies') ||
      fromParam.startsWith('/admin-jobs') ||
      fromParam.startsWith('/admin-chatbox') ||
      fromParam.startsWith('/contacts'));
  return isForbiddenAdmin ? '/tim-viec' : fromParam || '/tim-viec';
}

export function applySessionCookies(
  response: {
    cookies: {
      set: (
        name: string,
        value: string,
        options?: {
          path?: string;
          httpOnly?: boolean;
          sameSite?: 'lax' | 'strict' | 'none' | boolean;
          maxAge?: number;
        }
      ) => unknown;
    };
  },
  role: Role,
  token: string,
  rememberMe = true
): void {
  const cookieBase = {
    path: '/',
    httpOnly: false,
    sameSite: 'lax' as const,
    ...(rememberMe ? { maxAge: 86400 * 7 } : {}),
  };

  const signedToken =
    !token.includes('.') ? signSessionToken(role, rememberMe ? 86400 * 7 : 86400) : token;

  response.cookies.set('auth_token', signedToken, cookieBase);
  response.cookies.set('user_role', role, cookieBase);

  const portalPrefix =
    role === 'Admin' ? 'admin' : role === 'Recruiter' ? 'recruiter' : 'candidate';
  response.cookies.set(`${portalPrefix}_auth_token`, signedToken, cookieBase);
  response.cookies.set(`${portalPrefix}_user_role`, role, cookieBase);
  response.cookies.set('auth_remember_me', rememberMe ? '1' : '0', cookieBase);
}

export async function findOrCreateOAuthUser(
  input: OAuthProfileInput
): Promise<OAuthUserResult> {
  await dbConnect();

  const normalizedEmail = input.email.toLowerCase().trim();
  const displayName = input.name?.trim() || normalizedEmail.split('@')[0];

  let user = await UserModel.findOne({
    $or: [
      { [`linkedProviders.${input.provider}.providerId`]: input.providerId },
      { email: normalizedEmail },
    ],
  });

  if (user) {
    if (user.status === 'Banned' || user.status === 'Locked') {
      return {
        ok: false,
        status: 403,
        message:
          'TÀI KHOẢN ĐÃ BỊ KHÓA: Tài khoản của bạn đã bị ngưng hoạt động bởi Quản trị viên.',
      };
    }

    if (user.role === 'Admin') {
      return {
        ok: false,
        status: 403,
        message:
          'Tài khoản Quản trị viên (Admin) không hỗ trợ đăng nhập qua mạng xã hội. Vui lòng đăng nhập bằng Email tại Cổng Quản Trị.',
      };
    }

    const existingLinked = user.linkedProviders?.[input.provider];
    const wasLinked = !existingLinked?.providerId;

    user.linkedProviders = {
      ...(user.linkedProviders || {}),
      [input.provider]: {
        providerId: input.providerId,
        email: normalizedEmail,
        name: displayName,
        avatar: input.avatar,
        linkedAt: existingLinked?.linkedAt || new Date(),
      },
    };
    if (!user.fullName && displayName) user.fullName = displayName;
    if (!user.avatar && input.avatar) user.avatar = input.avatar;
    if (!user.isVerified) user.isVerified = true;
    await user.save();

    const targetPortal = user.role === 'Recruiter' ? 'recruiter' : 'candidate';
    const rbac = evaluatePortalAccess(user.role, targetPortal, user.allowedPortals);
    if (rbac.decision === 'DENY') {
      return { ok: false, status: 403, message: rbac.reason };
    }

    return {
      ok: true,
      isNewUser: false,
      wasLinked,
      user: {
        id: user._id.toString(),
        name: user.fullName || displayName,
        avatar: user.avatar || input.avatar,
        email: user.email,
        role: user.role,
        status: user.status,
        allowedPortals: user.allowedPortals ?? undefined,
        createdAt: user.createdAt ? user.createdAt.toISOString() : new Date().toISOString(),
      },
    };
  }

  const role: Role = input.requestedRole === 'Recruiter' ? 'Recruiter' : 'Candidate';
  const created = await UserModel.create({
    email: normalizedEmail,
    fullName: displayName,
    avatar: input.avatar,
    role,
    status: 'Active',
    isVerified: true,
    authProvider: input.provider,
    linkedProviders: {
      [input.provider]: {
        providerId: input.providerId,
        email: normalizedEmail,
        name: displayName,
        avatar: input.avatar,
        linkedAt: new Date(),
      },
    },
  });

  return {
    ok: true,
    isNewUser: true,
    wasLinked: true,
    user: {
      id: created._id.toString(),
      name: created.fullName || displayName,
      avatar: created.avatar || input.avatar,
      email: created.email,
      role: created.role,
      status: created.status,
      allowedPortals: created.allowedPortals ?? undefined,
      createdAt: created.createdAt ? created.createdAt.toISOString() : new Date().toISOString(),
    },
  };
}
