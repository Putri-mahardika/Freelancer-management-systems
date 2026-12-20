import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { getCurrentSession } from '@/lib/auth/session';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    if (session.user.Role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya Admin yang dapat menghapus user.' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: 'ID user tidak valid.' }, { status: 400 });
    }

    if (id === session.user.ID_User) {
      return NextResponse.json(
        { error: 'Admin tidak dapat menghapus akunnya sendiri yang sedang login.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('Users')
      .delete()
      .eq('ID_User', id);

    if (error) {
      const formatted = formatSupabaseError(error, 'Gagal menghapus user.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menghapus user.' },
      { status: 500 }
    );
  }
}
