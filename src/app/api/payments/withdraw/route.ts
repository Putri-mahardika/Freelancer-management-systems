import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { getCurrentSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Silakan login terlebih dahulu untuk menarik dana.' },
        { status: 401 }
      );
    }

    const body = (await request.json()) as { ID_Project?: string };
    const targetProjectId = body.ID_Project?.trim() || 'all';

    const supabase = await createSupabaseServerClient();

    let proposalQuery = supabase
      .from('Proposals')
      .select('ID_Project, BidAmount')
      .eq('ID_User', session.user.ID_User)
      .eq('Status', 'accepted');

    if (targetProjectId !== 'all') {
      proposalQuery = proposalQuery.eq('ID_Project', targetProjectId);
    }

    const { data: acceptedProposals, error: propErr } = await proposalQuery;
    if (propErr) {
      const formatted = formatSupabaseError(propErr);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    const projectIds = (acceptedProposals ?? []).map((p) => p.ID_Project);
    if (projectIds.length === 0) {
      return NextResponse.json(
        { error: 'Tidak ada saldo proyek selesai yang dapat ditarik.' },
        { status: 400 }
      );
    }

    const [projRes, delRes, payRes] = await Promise.all([
      supabase
        .from('Projects')
        .select('ID_Project, Status')
        .in('ID_Project', projectIds)
        .eq('Status', 'completed'),
      supabase
        .from('WorkDeliveries')
        .select('ID_Project')
        .in('ID_Project', projectIds)
        .eq('Status', 'approved'),
      supabase
        .from('Payments')
        .select('ID_Project, ID_User, Amount, Status')
        .in('ID_Project', projectIds),
    ]);

    const completedSet = new Set((projRes.data ?? []).map((p) => p.ID_Project));
    const approvedSet = new Set((delRes.data ?? []).map((d) => d.ID_Project));

    const toWithdraw: { ID_Project: string; ID_User: string; Amount: number; Status: 'withdrawn' }[] =
      [];

    for (const pid of projectIds) {
      if (!completedSet.has(pid) || !approvedSet.has(pid)) continue;
      const relatedPays = (payRes.data ?? []).filter((p) => p.ID_Project === pid);
      const paidTx = relatedPays.find((p) => p.Status === 'paid');
      const alreadyWithdrawn = relatedPays.some(
        (p) => p.Status === 'withdrawn' && p.ID_User === session.user.ID_User
      );

      if (paidTx && !alreadyWithdrawn) {
        toWithdraw.push({
          ID_Project: pid,
          ID_User: session.user.ID_User,
          Amount: Number(paidTx.Amount),
          Status: 'withdrawn',
        });
      }
    }

    if (toWithdraw.length === 0) {
      return NextResponse.json(
        { error: 'Semua dana proyek selesai sudah ditarik atau belum memenuhi syarat.' },
        { status: 400 }
      );
    }

    const { error: insertErr } = await supabase.from('Payments').insert(toWithdraw);
    if (insertErr) {
      const formatted = formatSupabaseError(insertErr, 'Gagal melakukan simulasi withdraw dana.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    const totalWithdrawn = toWithdraw.reduce((sum, item) => sum + item.Amount, 0);

    return NextResponse.json({
      ok: true,
      count: toWithdraw.length,
      totalWithdrawn,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menarik dana.' },
      { status: 500 }
    );
  }
}
