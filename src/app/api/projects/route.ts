import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { enrichProjectsWithStats } from '@/lib/projects/enrich';
import { getCurrentSession } from '@/lib/auth/session';
import type { ProjectStatus } from '@/types/database';

const ALLOWED_STATUSES: ProjectStatus[] = ['open', 'in_progress', 'completed', 'cancelled'];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim() || '';
    const status = searchParams.get('status')?.trim() || 'all';
    const minBudgetRaw = searchParams.get('minBudget');
    const maxBudgetRaw = searchParams.get('maxBudget');
    const ownerId = searchParams.get('ownerId')?.trim() || '';
    const sort = searchParams.get('sort')?.trim() || 'deadline_asc';

    const supabase = await createSupabaseServerClient();

    let query = supabase.from('Projects').select('*');

    if (q) {
      const escaped = q.replace(/[%_,]/g, '');
      if (escaped) {
        query = query.or(`Title.ilike.%${escaped}%,Desc.ilike.%${escaped}%`);
      }
    }

    if (status !== 'all' && ALLOWED_STATUSES.includes(status as ProjectStatus)) {
      query = query.eq('Status', status as ProjectStatus);
    }

    if (ownerId) {
      query = query.eq('ID_User', ownerId);
    }

    const minBudget = minBudgetRaw ? Number(minBudgetRaw) : NaN;
    if (!Number.isNaN(minBudget) && minBudget > 0) {
      query = query.gte('Budget', minBudget);
    }

    const maxBudget = maxBudgetRaw ? Number(maxBudgetRaw) : NaN;
    if (!Number.isNaN(maxBudget) && maxBudget > 0) {
      query = query.lte('Budget', maxBudget);
    }

    if (sort === 'budget_desc') {
      query = query.order('Budget', { ascending: false });
    } else if (sort === 'budget_asc') {
      query = query.order('Budget', { ascending: true });
    } else {
      query = query.order('Deadline', { ascending: true });
    }

    const { data: projects, error } = await query;

    if (error) {
      const formatted = formatSupabaseError(error, 'Gagal mengambil daftar proyek.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    const enriched = await enrichProjectsWithStats(supabase, projects ?? []);

    return NextResponse.json({ projects: enriched });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat proyek.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Silakan login terlebih dahulu untuk memposting proyek.' },
        { status: 401 }
      );
    }

    if (session.activeMode === 'freelancer' && session.user.Role !== 'admin') {
      return NextResponse.json(
        { error: 'Pindah ke mode "As Client" terlebih dahulu untuk memposting proyek.' },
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
    const status = (body.Status?.trim() || 'open') as ProjectStatus;

    if (title.length < 4) {
      return NextResponse.json(
        { error: 'Judul proyek minimal 4 karakter.' },
        { status: 400 }
      );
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
      return NextResponse.json(
        { error: 'Status proyek tidak valid.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data: created, error } = await supabase
      .from('Projects')
      .insert({
        ID_User: session.user.ID_User,
        Title: title,
        Desc: desc,
        Budget: budget,
        Deadline: deadline,
        Status: status,
      })
      .select('*')
      .single();

    if (error || !created) {
      const formatted = formatSupabaseError(error, 'Gagal membuat proyek baru.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    return NextResponse.json(
      {
        project: {
          ...created,
          Budget: Number(created.Budget),
          OwnerUsername: session.user.Username,
          OwnerRole: session.user.Role,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal membuat proyek.' },
      { status: 500 }
    );
  }
}
