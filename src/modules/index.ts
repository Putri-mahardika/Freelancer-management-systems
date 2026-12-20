/**
 * Pemetaan 5 Modul Utama Aplikasi Project Marketplace terhadap Data Design:
 *
 * 1. ManageUser     -> Tabel "Users" (Register, Login, Edit Profile, Delete User Admin, Mode Switcher)
 *    - API: /api/auth/{login,register,logout,mode}, /api/users, /api/users/profile, /api/users/[id]
 *    - UI : AuthModal, ProfileModal, AdminUsersPanel
 *
 * 2. ManageProject  -> Tabel "Projects" (Search Project, Post Project, Edit Project, Delete Project)
 *    - API: /api/projects, /api/projects/[id], /api/projects/[id]/detail
 *    - UI : MarketplaceApp, ProjectFormModal
 *
 * 3. ManageProposal -> Tabel "Proposals" (Submit Proposal, Review Proposals Accept/Reject)
 *    - API: /api/proposals, /api/proposals/[id]/decision
 *    - UI : ProjectDetailModal (Section 1)
 *
 * 4. ManagePayment  -> Tabel "Payments" (Escrow Payment, Riwayat Transaksi, Withdraw Funds)
 *    - API: /api/payments, /api/payments/withdraw
 *    - UI : ProjectDetailModal (Section 2), PaymentsFinancePanel
 *
 * 5. ManageDelivery -> Tabel "WorkDeliveries" + Bucket "work-deliveries" (Submit Work, Download, Approve Work)
 *    - API: /api/deliveries, /api/deliveries/[id]/download, /api/deliveries/[id]/decision
 *    - UI : ProjectDetailModal (Section 3)
 */
export const MARKETPLACE_MODULES = [
  { name: 'ManageUser', table: 'Users' },
  { name: 'ManageProject', table: 'Projects' },
  { name: 'ManageProposal', table: 'Proposals' },
  { name: 'ManagePayment', table: 'Payments' },
  { name: 'ManageDelivery', table: 'WorkDeliveries' },
] as const;
