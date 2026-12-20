import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    if (session.user.Role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya Admin yang dapat mengakses daftar semua user.' },
        { status: 403 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('Users')
      .select('ID_User, Username, Email, Role, Phone, Address')
      .order('Role', { ascending: true })
      .order('Username', { ascending: true });

    if (error) {
      const formatted = formatSupabaseError(error);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    return NextResponse.json({ users: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mengambil data user.' },
      { status: 500 }
    );
  }
}
