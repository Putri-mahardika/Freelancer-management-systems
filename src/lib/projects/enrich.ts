import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Project } from '@/types/database';
import type { ProjectWithOwner } from '@/types/marketplace';

/**
 * Memperkaya daftar proyek dengan informasi pemilik (Username/Role) serta
 * ringkasan jumlah proposal, status escrow paid, dan jumlah work delivery.
 */
export async function enrichProjectsWithStats(
  supabase: SupabaseClient<Database>,
  projects: Project[]
): Promise<ProjectWithOwner[]> {
  if (projects.length === 0) return [];

  const ownerIds = Array.from(new Set(projects.map((p) => p.ID_User)));
  const projectIds = projects.map((p) => p.ID_Project);

  const [ownersRes, proposalsRes, paymentsRes, deliveriesRes] = await Promise.all([
    supabase
      .from('Users')
      .select('ID_User, Username, Role')
      .in('ID_User', ownerIds),
    supabase
      .from('Proposals')
      .select('ID_Project')
      .in('ID_Project', projectIds),
    supabase
      .from('Payments')
      .select('ID_Project, Status')
      .in('ID_Project', projectIds)
      .eq('Status', 'paid'),
    supabase
      .from('WorkDeliveries')
      .select('ID_Project')
      .in('ID_Project', projectIds),
  ]);

  const ownerMap: Record<string, { Username: string; Role: string }> = {};
  for (const owner of ownersRes.data ?? []) {
    ownerMap[owner.ID_User] = { Username: owner.Username, Role: owner.Role };
  }

  const proposalCounts: Record<string, number> = {};
  for (const prop of proposalsRes.data ?? []) {
    proposalCounts[prop.ID_Project] = (proposalCounts[prop.ID_Project] || 0) + 1;
  }

  const paidSet = new Set((paymentsRes.data ?? []).map((pay) => pay.ID_Project));

  const deliveryCounts: Record<string, number> = {};
  for (const del of deliveriesRes.data ?? []) {
    deliveryCounts[del.ID_Project] = (deliveryCounts[del.ID_Project] || 0) + 1;
  }

  return projects.map((project) => ({
    ...project,
    Budget: Number(project.Budget),
    OwnerUsername: ownerMap[project.ID_User]?.Username || 'Unknown Client',
    OwnerRole: ownerMap[project.ID_User]?.Role || 'client',
    ProposalCount: proposalCounts[project.ID_Project] || 0,
    HasPaid: paidSet.has(project.ID_Project),
    DeliveryCount: deliveryCounts[project.ID_Project] || 0,
  }));
}
