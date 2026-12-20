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
    const body = (await request.json()) as { decision?: 'accepted' | 'rejected' };
    const decision = body.decision;

    if (decision !== 'accepted' && decision !== 'rejected') {
      return NextResponse.json(
        { error: 'Decision harus accepted atau rejected.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: proposal, error: propErr } = await supabase
      .from('Proposals')
      .select('*')
      .eq('ID_Proposal', id)
      .maybeSingle();

    if (propErr) {
      const formatted = formatSupabaseError(propErr);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    if (!proposal) {
      return NextResponse.json({ error: 'Proposal tidak ditemukan.' }, { status: 404 });
    }

    const { data: project, error: projErr } = await supabase
      .from('Projects')
      .select('ID_Project, ID_User, Status')
      .eq('ID_Project', proposal.ID_Project)
      .maybeSingle();

    if (projErr || !project) {
      return NextResponse.json({ error: 'Proyek terkait tidak ditemukan.' }, { status: 404 });
    }

    if (project.ID_User !== session.user.ID_User && session.user.Role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya Client pemilik proyek atau Admin yang dapat mereview proposal.' },
        { status: 403 }
      );
    }

    if (decision === 'accepted' && project.Status !== 'open') {
      return NextResponse.json(
        { error: 'Proyek ini sudah memiliki proposal yang diterima atau tidak lagi open.' },
        { status: 400 }
      );
    }

    if (decision === 'accepted') {
      // 1. Set proposal terpilih menjadi accepted
      const { error: acceptErr } = await supabase
        .from('Proposals')
        .update({ Status: 'accepted' })
        .eq('ID_Proposal', id);

      if (acceptErr) {
        const formatted = formatSupabaseError(acceptErr, 'Gagal menerima proposal.');
        return NextResponse.json(
          { error: formatted.message, isPermissionError: formatted.isPermissionError },
          { status: formatted.status }
        );
      }

      // 2. Proposal lain pada proyek yang sama otomatis rejected
      await supabase
        .from('Proposals')
        .update({ Status: 'rejected' })
        .eq('ID_Project', proposal.ID_Project)
        .neq('ID_Proposal', id);

      // 3. Status proyek otomatis berubah menjadi in_progress
      const { error: projUpdateErr } = await supabase
        .from('Projects')
        .update({ Status: 'in_progress' })
        .eq('ID_Project', proposal.ID_Project);

      if (projUpdateErr) {
        const formatted = formatSupabaseError(projUpdateErr, 'Gagal mengubah status proyek.');
        return NextResponse.json(
          { error: formatted.message, isPermissionError: formatted.isPermissionError },
          { status: formatted.status }
        );
      }
    } else {
      const { error: rejectErr } = await supabase
        .from('Proposals')
        .update({ Status: 'rejected' })
        .eq('ID_Proposal', id);

      if (rejectErr) {
        const formatted = formatSupabaseError(rejectErr, 'Gagal menolak proposal.');
        return NextResponse.json(
          { error: formatted.message, isPermissionError: formatted.isPermissionError },
          { status: formatted.status }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      decision,
      ID_Proposal: id,
      ID_Project: proposal.ID_Project,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memproses keputusan proposal.' },
      { status: 500 }
    );
  }
}
