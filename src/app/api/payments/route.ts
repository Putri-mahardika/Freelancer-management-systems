import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { getCurrentSession } from '@/lib/auth/session';
import type { FreelancerBalanceSummary, FreelancerEarningItem } from '@/types/marketplace';

export async function GET(request: Request) {
  try {
    const session = await getCurrentSession();
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId')?.trim() || '';

    const supabase = await createSupabaseServerClient();

    let paymentQuery = supabase
      .from('Payments')
      .select('*')
      .order('PaymentDate', { ascending: false });

    if (projectId) {
      paymentQuery = paymentQuery.eq('ID_Project', projectId);
    }

    const { data: payments, error: payErr } = await paymentQuery;
    if (payErr) {
      const formatted = formatSupabaseError(payErr, 'Gagal mengambil riwayat pembayaran.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    const projectIds = Array.from(new Set((payments ?? []).map((p) => p.ID_Project)));
    const userIds = Array.from(new Set((payments ?? []).map((p) => p.ID_User)));

    const projectTitleMap: Record<string, string> = {};
    const usernameMap: Record<string, string> = {};

    if (projectIds.length > 0) {
      const { data: projects } = await supabase
        .from('Projects')
        .select('ID_Project, Title')
        .in('ID_Project', projectIds);
      for (const proj of projects ?? []) {
        projectTitleMap[proj.ID_Project] = proj.Title;
      }
    }

    if (userIds.length > 0) {
      const { data: users } = await supabase
        .from('Users')
        .select('ID_User, Username')
        .in('ID_User', userIds);
      for (const u of users ?? []) {
        usernameMap[u.ID_User] = u.Username;
      }
    }

    const enrichedPayments = (payments ?? []).map((p) => ({
      ...p,
      Amount: Number(p.Amount),
      ProjectTitle: projectTitleMap[p.ID_Project] || 'Proyek',
      PayerUsername: usernameMap[p.ID_User] || 'User',
    }));

    // Hitung saldo pendapatan Freelancer bila user sedang login
    let freelancerBalance: FreelancerBalanceSummary = {
      availableBalance: 0,
      withdrawnTotal: 0,
      items: [],
    };

    if (session) {
      const { data: myAcceptedProposals } = await supabase
        .from('Proposals')
        .select('ID_Project, BidAmount')
        .eq('ID_User', session.user.ID_User)
        .eq('Status', 'accepted');

      const acceptedProjectIds = (myAcceptedProposals ?? []).map((p) => p.ID_Project);

      if (acceptedProjectIds.length > 0) {
        const [projRes, delRes, payRes] = await Promise.all([
          supabase
            .from('Projects')
            .select('ID_Project, Title, Status')
            .in('ID_Project', acceptedProjectIds),
          supabase
            .from('WorkDeliveries')
            .select('ID_Project, Status')
            .in('ID_Project', acceptedProjectIds)
            .eq('Status', 'approved'),
          supabase
            .from('Payments')
            .select('ID_Project, ID_User, Amount, PaymentDate, Status')
            .in('ID_Project', acceptedProjectIds),
        ]);

        const projMap = new Map((projRes.data ?? []).map((p) => [p.ID_Project, p]));
        const approvedSet = new Set((delRes.data ?? []).map((d) => d.ID_Project));

        const items: FreelancerEarningItem[] = [];
        let availableBalance = 0;
        let withdrawnTotal = 0;

        for (const prop of myAcceptedProposals ?? []) {
          const proj = projMap.get(prop.ID_Project);
          if (!proj) continue;

          const relatedPays = (payRes.data ?? []).filter(
            (p) => p.ID_Project === prop.ID_Project
          );
          const paidTx = relatedPays.find((p) => p.Status === 'paid');
          const withdrawnTx = relatedPays.find(
            (p) => p.Status === 'withdrawn' && p.ID_User === session.user.ID_User
          );

          const deliveryApproved = approvedSet.has(prop.ID_Project);
          if (proj.Status === 'completed' && paidTx && deliveryApproved) {
            const amount = Number(paidTx.Amount);
            const withdrawn = Boolean(withdrawnTx);

            if (withdrawn) {
              withdrawnTotal += amount;
            } else {
              availableBalance += amount;
            }

            items.push({
              ID_Project: prop.ID_Project,
              ProjectTitle: proj.Title,
              Amount: amount,
              PaymentDate: paidTx.PaymentDate,
              DeliveryApproved: true,
              Withdrawn: withdrawn,
              WithdrawnDate: withdrawnTx?.PaymentDate ?? null,
            });
          }
        }

        freelancerBalance = {
          availableBalance,
          withdrawnTotal,
          items,
        };
      }
    }

    return NextResponse.json({
      payments: enrichedPayments,
      freelancerBalance,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat pembayaran.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Silakan login terlebih dahulu untuk melakukan pembayaran.' },
        { status: 401 }
      );
    }

    const body = (await request.json()) as { ID_Project?: string };
    const projectId = body.ID_Project?.trim() || '';

    if (!projectId) {
      return NextResponse.json({ error: 'ID_Project wajib diisi.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();

    const { data: project, error: projErr } = await supabase
      .from('Projects')
      .select('ID_Project, ID_User, Title, Status')
      .eq('ID_Project', projectId)
      .maybeSingle();

    if (projErr) {
      const formatted = formatSupabaseError(projErr);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    if (!project) {
      return NextResponse.json({ error: 'Proyek tidak ditemukan.' }, { status: 404 });
    }

    if (project.ID_User !== session.user.ID_User && session.user.Role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya Client pemilik proyek atau Admin yang dapat membayar escrow proyek ini.' },
        { status: 403 }
      );
    }

    const { data: acceptedProposal, error: propErr } = await supabase
      .from('Proposals')
      .select('ID_Proposal, BidAmount')
      .eq('ID_Project', projectId)
      .eq('Status', 'accepted')
      .maybeSingle();

    if (propErr || !acceptedProposal) {
      return NextResponse.json(
        { error: 'Belum ada proposal berstatus accepted pada proyek ini.' },
        { status: 400 }
      );
    }

    const { data: existingPaid } = await supabase
      .from('Payments')
      .select('ID_Payment')
      .eq('ID_Project', projectId)
      .eq('Status', 'paid')
      .maybeSingle();

    if (existingPaid) {
      return NextResponse.json(
        { error: 'Escrow untuk proyek ini sudah dibayar.' },
        { status: 409 }
      );
    }

    const { data: created, error: insertErr } = await supabase
      .from('Payments')
      .insert({
        ID_Project: projectId,
        ID_User: session.user.ID_User,
        Amount: Number(acceptedProposal.BidAmount),
        Status: 'paid',
      })
      .select('*')
      .single();

    if (insertErr || !created) {
      const formatted = formatSupabaseError(insertErr, 'Gagal menyimpan pembayaran.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    return NextResponse.json(
      {
        payment: {
          ...created,
          Amount: Number(created.Amount),
          ProjectTitle: project.Title,
          PayerUsername: session.user.Username,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memproses pembayaran.' },
      { status: 500 }
    );
  }
}
