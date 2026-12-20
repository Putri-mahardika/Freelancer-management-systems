import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { User, UserRole } from '@/types/database';

export const SESSION_COOKIE_NAME = 'pm_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

export type PublicUser = Omit<User, 'Password'>;

export interface SessionPayload {
  userId: string;
  activeMode: UserRole;
  exp: number;
}

export interface AuthSessionResult {
  user: PublicUser;
  activeMode: UserRole;
}

function getSessionSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET?.trim() ||
    'pm-fase2-local-dev-secret-ubah-di-production'
  );
}

function encodeBase64Url(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function decodeBase64Url(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function sanitizeUser(user: User): PublicUser {
  const { Password: _removed, ...publicFields } = user;
  return publicFields;
}

export function createSessionToken(userId: string, activeMode: UserRole): string {
  const payload: SessionPayload = {
    userId,
    activeMode,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = encodeBase64Url(JSON.stringify(payload));
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded);
  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(decodeBase64Url(encoded)) as SessionPayload;
    if (!parsed.userId || !parsed.activeMode || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string, activeMode: UserRole): Promise<void> {
  const cookieStore = await cookies();
  const token = createSessionToken(userId, activeMode);

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentSession(): Promise<AuthSessionResult | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('Users')
      .select('ID_User, Username, Email, Role, Phone, Address')
      .eq('ID_User', payload.userId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const validMode: UserRole =
      payload.activeMode === 'admin' && data.Role !== 'admin'
        ? data.Role
        : payload.activeMode;

    return {
      user: data,
      activeMode: validMode,
    };
  } catch {
    return null;
  }
}
