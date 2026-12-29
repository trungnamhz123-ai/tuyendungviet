import { NextResponse } from 'next/server';
import { isOAuthConfigured, OAuthProvider } from '@/lib/auth/oauth';

export async function GET(
  request: Request,
  context: { params: { provider: string } }
) {
  const provider = context.params.provider as OAuthProvider;
  if (provider !== 'google' && provider !== 'facebook') {
    return NextResponse.json(
      { success: false, message: 'Unsupported OAuth provider' },
      { status: 400 }
    );
  }

  const url = new URL(request.url);
  const configured = isOAuthConfigured(provider);

  if (url.searchParams.get('check') === '1') {
    return NextResponse.json({ success: true, provider, configured });
  }

  const origin = url.origin;
  const from = url.searchParams.get('from') || '';
  const rememberMe = url.searchParams.get('rememberMe') !== '0';
  const role = url.searchParams.get('role') === 'Recruiter' ? 'Recruiter' : 'Candidate';
  const state = Buffer.from(JSON.stringify({ from, rememberMe, role })).toString('base64url');
  const redirectUri = `${origin}/api/auth/oauth/${provider}/callback`;

  if (!configured) {
    return NextResponse.redirect(
      `${origin}/login?oauth_modal=${provider}${from ? `&from=${encodeURIComponent(from)}` : ''}`
    );
  }

  if (provider === 'google') {
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID!);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid email profile');
    authUrl.searchParams.set('access_type', 'offline');
    authUrl.searchParams.set('prompt', 'select_account');
    authUrl.searchParams.set('state', state);
    return NextResponse.redirect(authUrl.toString());
  }

  const fbUrl = new URL('https://www.facebook.com/v19.0/dialog/oauth');
  fbUrl.searchParams.set('client_id', process.env.FACEBOOK_CLIENT_ID!);
  fbUrl.searchParams.set('redirect_uri', redirectUri);
  fbUrl.searchParams.set('scope', process.env.FACEBOOK_SCOPE || 'public_profile');
  fbUrl.searchParams.set('state', state);
  return NextResponse.redirect(fbUrl.toString());
}
