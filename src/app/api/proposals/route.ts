import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId')?.trim() || '';
    const userId = searchParams.get('userId')?.trim() || '';

    const supabase = await createSupabaseServerClient();
    let query = supabase.from('Proposals').select('*');

    if (projectId) query = query.eq('ID_Project', projectId);
    if (userId) query = query.eq('ID_User', userId);

    const { data: proposals, error } = await query.order('BidAmount', { ascending: true });

    if (error) {
      const formatted = formatSupabaseError(error, 'Gagal mengambil data proposal.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    const userIds = Array.from(new Set((proposals ?? []).map((p) => p.ID_User)));
    const projectIds = Array.from(new Set((proposals ?? []).map((p) => p.ID_Project)));

    const userMap: Record<string, { Username: string; Email: string }> = {};
    const projectMap: Record<string, { Title: string; Status: string }> = {};

    if (userIds.length > 0) {
      const { data: users } = await supabase
        .from('Users')
        .select('ID_User, Username, Email')
        .in('ID_User', userIds);
      for (const u of users ?? []) {
        userMap[u.ID_User] = { Username: u.Username, Email: u.Email };
      }
    }

    if (projectIds.length > 0) {
      const { data: projects } = await supabase
        .from('Projects')
        .select('ID_Project, Title, Status')
        .in('ID_Project', projectIds);
      for (const p of projects ?? []) {
        projectMap[p.ID_Project] = { Title: p.Title, Status: p.Status };
      }
    }

    return NextResponse.json({
      proposals: (proposals ?? []).map((p) => ({
        ...p,
        BidAmount: Number(p.BidAmount),
        FreelancerUsername: userMap[p.ID_User]?.Username || 'Freelancer',
        FreelancerEmail: userMap[p.ID_User]?.Email || '',
        ProjectTitle: projectMap[p.ID_Project]?.Title || 'Project',
        ProjectStatus: projectMap[p.ID_Project]?.Status || 'open',
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat proposal.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Silakan login terlebih dahulu untuk mengajukan proposal.' },
        { status: 401 }
      );
    }

    if (session.activeMode === 'client' && session.user.Role !== 'admin') {
      return NextResponse.json(
        { error: 'Pindah ke mode "As Freelancer" terlebih dahulu untuk mengajukan proposal.' },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      ID_Project?: string;
      BidAmount?: number | string;
      Duration?: number | string;
    };

    const projectId = body.ID_Project?.trim() || '';
    const bidAmount = Number(body.BidAmount);
    const duration = Number(body.Duration);

    if (!projectId) {
      return NextResponse.json({ error: 'ID_Project wajib diisi.' }, { status: 400 });
    }
    if (!Number.isFinite(bidAmount) || bidAmount <= 0) {
      return NextResponse.json({ error: 'BidAmount harus lebih besar dari 0.' }, { status: 400 });
    }
    if (!Number.isInteger(duration) || duration <= 0) {
      return NextResponse.json(
        { error: 'Duration (hari) harus berupa bilangan bulat positif.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: project, error: projectErr } = await supabase
      .from('Projects')
      .select('ID_Project, ID_User, Status')
      .eq('ID_Project', projectId)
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

    if (project.Status !== 'open') {
      return NextResponse.json(
        { error: 'Proposal hanya dapat diajukan pada proyek berstatus open.' },
        { status: 400 }
      );
    }

    if (project.ID_User === session.user.ID_User) {
      return NextResponse.json(
        { error: 'Anda tidak dapat mengajukan proposal ke proyek Anda sendiri.' },
        { status: 400 }
      );
    }

    const { data: existingProposal } = await supabase
      .from('Proposals')
      .select('ID_Proposal')
      .eq('ID_Project', projectId)
      .eq('ID_User', session.user.ID_User)
      .maybeSingle();

    if (existingProposal) {
      return NextResponse.json(
        { error: 'Anda sudah mengajukan proposal untuk proyek ini.' },
        { status: 409 }
      );
    }

    const { data: created, error: insertErr } = await supabase
      .from('Proposals')
      .insert({
        ID_Project: projectId,
        ID_User: session.user.ID_User,
        BidAmount: bidAmount,
        Duration: duration,
        Status: 'pending',
      })
      .select('*')
      .single();

    if (insertErr || !created) {
      const formatted = formatSupabaseError(insertErr, 'Gagal mengajukan proposal.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    return NextResponse.json(
      {
        proposal: {
          ...created,
          BidAmount: Number(created.BidAmount),
          FreelancerUsername: session.user.Username,
          FreelancerEmail: session.user.Email,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mengirim proposal.' },
      { status: 500 }
    );
  }
}
