import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();

    const { data: project, error: projectErr } = await supabase
      .from('Projects')
      .select('*')
      .eq('ID_Project', id)
      .maybeSingle();

    if (projectErr) {
      const formatted = formatSupabaseError(projectErr);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    if (!project) {
      return NextResponse.json({ error: 'Proyek tidak ditemukan.' }, { status: 404 });
    }

    const [proposalsRes, paymentsRes, deliveriesRes] = await Promise.all([
      supabase
        .from('Proposals')
        .select('*')
        .eq('ID_Project', id)
        .order('BidAmount', { ascending: true }),
      supabase
        .from('Payments')
        .select('*')
        .eq('ID_Project', id)
        .order('PaymentDate', { ascending: false }),
      supabase
        .from('WorkDeliveries')
        .select('*')
        .eq('ID_Project', id)
        .order('SubmissionDate', { ascending: false }),
    ]);

    const firstErr = proposalsRes.error || paymentsRes.error || deliveriesRes.error;
    if (firstErr) {
      const formatted = formatSupabaseError(firstErr);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    const userIds = Array.from(
      new Set([
        project.ID_User,
        ...(proposalsRes.data ?? []).map((p) => p.ID_User),
        ...(paymentsRes.data ?? []).map((p) => p.ID_User),
        ...(deliveriesRes.data ?? []).map((d) => d.ID_User),
      ])
    );

    const userMap: Record<string, { Username: string; Email: string; Role: string }> = {};
    if (userIds.length > 0) {
      const { data: users } = await supabase
        .from('Users')
        .select('ID_User, Username, Email, Role')
        .in('ID_User', userIds);

      for (const u of users ?? []) {
        userMap[u.ID_User] = {
          Username: u.Username,
          Email: u.Email,
          Role: u.Role,
        };
      }
    }

    return NextResponse.json({
      project: {
        ...project,
        Budget: Number(project.Budget),
        OwnerUsername: userMap[project.ID_User]?.Username || 'Unknown Client',
        OwnerRole: userMap[project.ID_User]?.Role || 'client',
      },
      proposals: (proposalsRes.data ?? []).map((p) => ({
        ...p,
        BidAmount: Number(p.BidAmount),
        FreelancerUsername: userMap[p.ID_User]?.Username || 'Freelancer',
        FreelancerEmail: userMap[p.ID_User]?.Email || '',
      })),
      payments: (paymentsRes.data ?? []).map((pay) => ({
        ...pay,
        Amount: Number(pay.Amount),
        ProjectTitle: project.Title,
        PayerUsername: userMap[pay.ID_User]?.Username || 'User',
      })),
      deliveries: (deliveriesRes.data ?? []).map((del) => ({
        ...del,
        FreelancerUsername: userMap[del.ID_User]?.Username || 'Freelancer',
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat detail proyek.' },
      { status: 500 }
    );
  }
}
