import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { getCurrentSession } from '@/lib/auth/session';
import type { ProjectStatus } from '@/types/database';

const ALLOWED_STATUSES: ProjectStatus[] = ['open', 'in_progress', 'completed', 'cancelled'];

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();

    const { data: existing, error: findErr } = await supabase
      .from('Projects')
      .select('*')
      .eq('ID_Project', id)
      .maybeSingle();

    if (findErr) {
      const formatted = formatSupabaseError(findErr);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    if (!existing) {
      return NextResponse.json({ error: 'Proyek tidak ditemukan.' }, { status: 404 });
    }

    if (existing.ID_User !== session.user.ID_User && session.user.Role !== 'admin') {
      return NextResponse.json(
        { error: 'Anda tidak memiliki izin untuk mengedit proyek ini.' },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      Title?: string;
      Desc?: string;
      Budget?: number | string;
      Deadline?: string;
      Status?: string;
    };

    const title = body.Title?.trim() || '';
    const desc = body.Desc?.trim() || '';
    const budget = Number(body.Budget);
    const deadline = body.Deadline?.trim() || '';
    const status = (body.Status?.trim() || existing.Status) as ProjectStatus;

    if (title.length < 4) {
      return NextResponse.json({ error: 'Judul proyek minimal 4 karakter.' }, { status: 400 });
    }
    if (desc.length < 10) {
      return NextResponse.json(
        { error: 'Deskripsi proyek minimal 10 karakter.' },
        { status: 400 }
      );
    }
    if (!Number.isFinite(budget) || budget <= 0) {
      return NextResponse.json(
        { error: 'Budget proyek harus lebih besar dari 0.' },
        { status: 400 }
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
      return NextResponse.json(
        { error: 'Format deadline harus YYYY-MM-DD.' },
        { status: 400 }
      );
    }
    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Status proyek tidak valid.' }, { status: 400 });
    }

    const { data: updated, error: updateErr } = await supabase
      .from('Projects')
      .update({
        Title: title,
        Desc: desc,
        Budget: budget,
        Deadline: deadline,
        Status: status,
      })
      .eq('ID_Project', id)
      .select('*')
      .single();

    if (updateErr || !updated) {
      const formatted = formatSupabaseError(updateErr, 'Gagal memperbarui proyek.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    return NextResponse.json({
      project: {
        ...updated,
        Budget: Number(updated.Budget),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memperbarui proyek.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();

    const { data: existing, error: findErr } = await supabase
      .from('Projects')
      .select('ID_Project, ID_User')
      .eq('ID_Project', id)
      .maybeSingle();

    if (findErr) {
      const formatted = formatSupabaseError(findErr);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    if (!existing) {
      return NextResponse.json({ error: 'Proyek tidak ditemukan.' }, { status: 404 });
    }

    if (existing.ID_User !== session.user.ID_User && session.user.Role !== 'admin') {
      return NextResponse.json(
        { error: 'Anda tidak memiliki izin untuk menghapus proyek ini.' },
        { status: 403 }
      );
    }

    const { error: deleteErr } = await supabase
      .from('Projects')
      .delete()
      .eq('ID_Project', id);

    if (deleteErr) {
      const formatted = formatSupabaseError(deleteErr, 'Gagal menghapus proyek.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menghapus proyek.' },
      { status: 500 }
    );
  }
}
