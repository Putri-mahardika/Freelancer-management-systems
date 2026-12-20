import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { getCurrentSession } from '@/lib/auth/session';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { id } = await context.params;
    const body = (await request.json()) as {
      decision?: 'approved' | 'revision_requested';
    };
    const decision = body.decision;

    if (decision !== 'approved' && decision !== 'revision_requested') {
      return NextResponse.json(
        { error: 'Decision harus approved atau revision_requested.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: delivery, error: delErr } = await supabase
      .from('WorkDeliveries')
      .select('*')
      .eq('ID_Delivery', id)
      .maybeSingle();

    if (delErr) {
      const formatted = formatSupabaseError(delErr);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    if (!delivery) {
      return NextResponse.json({ error: 'WorkDelivery tidak ditemukan.' }, { status: 404 });
    }

    const { data: project, error: projErr } = await supabase
      .from('Projects')
      .select('ID_Project, ID_User, Status')
      .eq('ID_Project', delivery.ID_Project)
      .maybeSingle();

    if (projErr || !project) {
      return NextResponse.json({ error: 'Proyek terkait tidak ditemukan.' }, { status: 404 });
    }

    if (project.ID_User !== session.user.ID_User && session.user.Role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya Client pemilik proyek atau Admin yang dapat menyetujui hasil kerja.' },
        { status: 403 }
      );
    }

    const { error: updateDelErr } = await supabase
      .from('WorkDeliveries')
      .update({ Status: decision })
      .eq('ID_Delivery', id);

    if (updateDelErr) {
      const formatted = formatSupabaseError(updateDelErr, 'Gagal memperbarui status delivery.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    if (decision === 'approved') {
      const { error: updateProjErr } = await supabase
        .from('Projects')
        .update({ Status: 'completed' })
        .eq('ID_Project', delivery.ID_Project);

      if (updateProjErr) {
        const formatted = formatSupabaseError(
          updateProjErr,
          'Gagal mengubah status proyek menjadi completed.'
        );
        return NextResponse.json(
          { error: formatted.message, isPermissionError: formatted.isPermissionError },
          { status: formatted.status }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      ID_Delivery: id,
      ID_Project: delivery.ID_Project,
      decision,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memproses review hasil kerja.' },
      { status: 500 }
    );
  }
}
