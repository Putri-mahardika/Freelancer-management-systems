import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { sanitizeUser, setSessionCookie } from '@/lib/auth/session';
import type { UserRole } from '@/types/database';

const ALLOWED_ROLES: UserRole[] = ['client', 'freelancer', 'admin'];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      Username?: string;
      Email?: string;
      Password?: string;
      Role?: string;
      Phone?: string;
      Address?: string;
    };

    const username = body.Username?.trim() || '';
    const email = body.Email?.trim().toLowerCase() || '';
    const password = body.Password || '';
    const role = (body.Role?.trim().toLowerCase() || 'client') as UserRole;
    const phone = body.Phone?.trim() || null;
    const address = body.Address?.trim() || null;

    if (username.length < 3) {
      return NextResponse.json(
        { error: 'Username minimal 3 karakter.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Format email tidak valid.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password minimal 6 karakter.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return NextResponse.json(
        { error: 'Role harus client, freelancer, atau admin.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: existing, error: checkErr } = await supabase
      .from('Users')
      .select('ID_User, Email, Username')
      .or(`Email.eq.${email},Username.eq.${username}`)
      .limit(1);

    if (checkErr) {
      const formatted = formatSupabaseError(checkErr);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    if (existing && existing.length > 0) {
      return NextResponse.json(
        { error: 'Username atau Email sudah terdaftar.' },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const { data: created, error: insertErr } = await supabase
      .from('Users')
      .insert({
        Username: username,
        Email: email,
        Password: hashedPassword,
        Role: role,
        Phone: phone,
        Address: address,
      })
      .select('*')
      .single();

    if (insertErr || !created) {
      const formatted = formatSupabaseError(insertErr, 'Gagal mendaftarkan user baru.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    await setSessionCookie(created.ID_User, created.Role);

    return NextResponse.json(
      {
        user: sanitizeUser(created),
        activeMode: created.Role,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Terjadi kesalahan saat register.' },
      { status: 500 }
    );
  }
}
