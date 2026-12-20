import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { getCurrentSession, sanitizeUser, setSessionCookie } from '@/lib/auth/session';
import type { UserRole } from '@/types/database';

const ALLOWED_ROLES: UserRole[] = ['client', 'freelancer', 'admin'];

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const body = (await request.json()) as {
      Username?: string;
      Email?: string;
      Phone?: string | null;
      Address?: string | null;
      Role?: string;
      Password?: string;
    };

    const username = body.Username?.trim() || '';
    const email = body.Email?.trim().toLowerCase() || '';
    const phone = body.Phone?.trim() || null;
    const address = body.Address?.trim() || null;
    const role = (body.Role?.trim().toLowerCase() || session.user.Role) as UserRole;
    const newPassword = body.Password?.trim() || '';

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

    if (!ALLOWED_ROLES.includes(role)) {
      return NextResponse.json(
        { error: 'Role tidak valid.' },
        { status: 400 }
      );
    }

    if (newPassword && newPassword.length < 6) {
      return NextResponse.json(
        { error: 'Password baru minimal 6 karakter.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const updatePayload: {
      Username: string;
      Email: string;
      Phone: string | null;
      Address: string | null;
      Role: UserRole;
      Password?: string;
    } = {
      Username: username,
      Email: email,
      Phone: phone,
      Address: address,
      Role: role,
    };

    if (newPassword) {
      updatePayload.Password = await bcrypt.hash(newPassword, 10);
    }

    const { data: updated, error } = await supabase
      .from('Users')
      .update(updatePayload)
      .eq('ID_User', session.user.ID_User)
      .select('*')
      .single();

    if (error || !updated) {
      const formatted = formatSupabaseError(error, 'Gagal memperbarui profil.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    const nextMode = updated.Role === 'admin' ? session.activeMode : updated.Role;
    await setSessionCookie(updated.ID_User, nextMode);

    return NextResponse.json({
      user: sanitizeUser(updated),
      activeMode: nextMode,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memperbarui profil.' },
      { status: 500 }
    );
  }
}
