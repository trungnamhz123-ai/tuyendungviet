import { NextResponse } from 'next/server';
import {
  applySessionCookies,
  findOrCreateOAuthUser,
  OAuthProvider,
  resolveSafeRedirect,
} from '@/lib/auth/oauth';

interface OAuthStatePayload {
  from?: string;
  rememberMe?: boolean;
  role?: 'Candidate' | 'Recruiter';
}

function parseState(rawState: string | null): OAuthStatePayload {
  if (!rawState) return {};
  try {
    return JSON.parse(Buffer.from(rawState, 'base64url').toString('utf8')) as OAuthStatePayload;
  } catch {
    return {};
  }
}

export async function GET(
  request: Request,
  context: { params: { provider: string } }
) {
  const provider = context.params.provider as OAuthProvider;
  const url = new URL(request.url);
  const origin = url.origin;

  if (provider !== 'google' && provider !== 'facebook') {
    return NextResponse.redirect(`${origin}/login?oauth_error=unsupported_provider`);
  }

  const errorParam = url.searchParams.get('error');
  const code = url.searchParams.get('code');
  if (errorParam || !code) {
    return NextResponse.redirect(
      `${origin}/login?oauth_error=${encodeURIComponent(errorParam || 'cancelled')}`
    );
  }

  const state = parseState(url.searchParams.get('state'));
  const redirectUri = `${origin}/api/auth/oauth/${provider}/callback`;

  try {
    let profile: { id: string; email: string; name?: string; avatar?: string };

    if (provider === 'google') {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID || '',
          client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        return NextResponse.redirect(`${origin}/login?oauth_error=google_token_failed`);
      }

      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      const userJson = (await userRes.json()) as {
        id?: string;
        email?: string;
        name?: string;
        picture?: string;
      };
      if (!userJson.id || !userJson.email) {
        return NextResponse.redirect(`${origin}/login?oauth_error=google_profile_failed`);
      }
      profile = {
        id: userJson.id,
        email: userJson.email,
        name: userJson.name,
        avatar: userJson.picture,
      };
    } else {
      const tokenUrl = new URL('https://graph.facebook.com/v19.0/oauth/access_token');
      tokenUrl.searchParams.set('client_id', process.env.FACEBOOK_CLIENT_ID || '');
      tokenUrl.searchParams.set('client_secret', process.env.FACEBOOK_CLIENT_SECRET || '');
      tokenUrl.searchParams.set('redirect_uri', redirectUri);
      tokenUrl.searchParams.set('code', code);

      const tokenRes = await fetch(tokenUrl.toString());
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        return NextResponse.redirect(`${origin}/login?oauth_error=facebook_token_failed`);
      }

      const fbProfileUrl = new URL('https://graph.facebook.com/me');
      fbProfileUrl.searchParams.set('fields', 'id,name,email,picture.type(large)');
      fbProfileUrl.searchParams.set('access_token', tokenJson.access_token);

      const userRes = await fetch(fbProfileUrl.toString());
      const userJson = (await userRes.json()) as {
        id?: string;
        email?: string;
        name?: string;
        picture?: { data?: { url?: string } };
      };
      if (!userJson.id) {
        return NextResponse.redirect(`${origin}/login?oauth_error=facebook_profile_failed`);
      }
      profile = {
        id: userJson.id,
        email: userJson.email || `fb_${userJson.id}@facebook.tuyendung.vn`,
        name: userJson.name,
        avatar: userJson.picture?.data?.url,
      };
    }

    const result = await findOrCreateOAuthUser({
      provider,
      providerId: profile.id,
      email: profile.email,
      name: profile.name,
      avatar: profile.avatar,
      requestedRole: state.role,
    });

    if (!result.ok) {
      return NextResponse.redirect(
        `${origin}/login?oauth_error=${encodeURIComponent(result.message)}`
      );
    }

    const token = `oauth_${provider}_${Date.now()}`;
    const rememberMe = state.rememberMe ?? true;
    const redirectTo =
      result.isNewUser && result.user.role === 'Candidate'
        ? '/profile?tab=info&onboarding=1'
        : resolveSafeRedirect(result.user.role, state.from);
    const syncPayload = Buffer.from(
      JSON.stringify({ user: result.user, redirectTo, rememberMe })
    ).toString('base64url');

    const response = NextResponse.redirect(
      `${origin}/login?oauth_sync=${encodeURIComponent(syncPayload)}`
    );
    applySessionCookies(response, result.user.role, token, rememberMe);
    return response;
  } catch (error) {
    console.error('OAuth callback error:', error);
    return NextResponse.redirect(`${origin}/login?oauth_error=server_error`);
  }
}
