import MarketplaceApp from '@/components/MarketplaceApp';
import { getCurrentSession } from '@/lib/auth/session';
import { enrichProjectsWithStats } from '@/lib/projects/enrich';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ProjectWithOwner } from '@/types/marketplace';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await getCurrentSession();

  let initialProjects: ProjectWithOwner[] = [];
  let initialDbError: string | null = null;
  let initialPermissionError = false;

  try {
    const supabase = await createSupabaseServerClient();
    const { data: projects, error } = await supabase
      .from('Projects')
      .select('*')
      .order('Deadline', { ascending: true });

    if (error) {
      const formatted = formatSupabaseError(error, 'Gagal memuat proyek dari Supabase.');
      initialDbError = formatted.message;
      initialPermissionError = formatted.isPermissionError;
    } else {
      initialProjects = await enrichProjectsWithStats(supabase, projects ?? []);
    }
  } catch (err) {
    initialDbError = err instanceof Error ? err.message : 'Gagal menghubungi Supabase.';
  }

  return (
    <MarketplaceApp
      initialUser={session?.user ?? null}
      initialMode={session?.activeMode ?? 'freelancer'}
      initialProjects={initialProjects}
      initialDbError={initialDbError}
      initialPermissionError={initialPermissionError}
    />
  );
}
