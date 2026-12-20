import { NextResponse } from 'next/server';
import { getCurrentSession, setSessionCookie } from '@/lib/auth/session';
import type { UserRole } from '@/types/database';

const ALLOWED_MODES: UserRole[] = ['client', 'freelancer', 'admin'];

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Silakan login terlebih dahulu untuk mengganti mode peran.' },
      { status: 401 }
    );
  }

  const body = (await request.json()) as { mode?: string };
  const mode = body.mode?.trim().toLowerCase() as UserRole;

  if (!ALLOWED_MODES.includes(mode)) {
    return NextResponse.json(
      { error: 'Mode peran tidak valid.' },
      { status: 400 }
    );
  }

  if (mode === 'admin' && session.user.Role !== 'admin') {
    return NextResponse.json(
      {
        error:
          'Mode Admin hanya tersedia untuk akun dengan Role admin. Gunakan akun Admin Demo untuk menguji fitur Admin.',
      },
      { status: 403 }
    );
  }

  await setSessionCookie(session.user.ID_User, mode);

  return NextResponse.json({
    user: session.user,
    activeMode: mode,
  });
}
