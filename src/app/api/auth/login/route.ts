import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { sanitizeUser, setSessionCookie } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      identifier?: string;
      password?: string;
    };

    const identifier = body.identifier?.trim() || '';
    const password = body.password || '';

    if (!identifier || !password) {
      return NextResponse.json(
        { error: 'Email/Username dan Password wajib diisi.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const normalized = identifier.toLowerCase();

    const { data: user, error } = await supabase
      .from('Users')
      .select('*')
      .or(`Email.eq.${normalized},Username.eq.${identifier}`)
      .maybeSingle();

    if (error) {
      const formatted = formatSupabaseError(error);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Akun tidak ditemukan. Periksa kembali Email/Username Anda.' },
        { status: 401 }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.Password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Password salah.' },
        { status: 401 }
      );
    }

    await setSessionCookie(user.ID_User, user.Role);

    return NextResponse.json({
      user: sanitizeUser(user),
      activeMode: user.Role,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Terjadi kesalahan saat login.' },
      { status: 500 }
    );
  }
}
