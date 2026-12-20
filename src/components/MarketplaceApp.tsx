'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Briefcase,
  Calendar,
  CreditCard,
  Edit3,
  Eye,
  Filter,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  User as UserIcon,
  UserCog,
  AlertTriangle,
} from 'lucide-react';
import type { PublicUser } from '@/lib/auth/session';
import type { ProjectStatus, UserRole } from '@/types/database';
import { DEMO_SEED_ACCOUNTS, type ProjectWithOwner } from '@/types/marketplace';
import AuthModal from './AuthModal';
import ProfileModal from './ProfileModal';
import ProjectFormModal from './ProjectFormModal';
import ProjectDetailModal from './ProjectDetailModal';
import PaymentsFinancePanel from './PaymentsFinancePanel';
import AdminUsersPanel from './AdminUsersPanel';

interface MarketplaceAppProps {
  initialUser: PublicUser | null;
  initialMode: UserRole;
  initialProjects: ProjectWithOwner[];
  initialDbError: string | null;
  initialPermissionError: boolean;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function getModeLabel(mode: UserRole): string {
  if (mode === 'client') return 'As Client';
  if (mode === 'freelancer') return 'As Freelancer';
  return 'Admin';
}

function getStatusBadgeClass(status: ProjectStatus): string {
  if (status === 'open') {
    return 'bg-[#FF5A36]/15 text-[#FF5A36] border border-[#FF5A36]/30';
  }
  if (status === 'in_progress') {
    return 'bg-[#1E293B] text-white border border-[#1E293B]';
  }
  if (status === 'completed') {
    return 'bg-[#F8F7F4] text-[#1E293B] border border-[#E2E8F0]';
  }
  return 'bg-[#F8F7F4] text-[#1E293B]/60 border border-[#E2E8F0]';
}

export default function MarketplaceApp({
  initialUser,
  initialMode,
  initialProjects,
  initialDbError,
  initialPermissionError,
}: MarketplaceAppProps) {
  const [user, setUser] = useState<PublicUser | null>(initialUser);
  const [activeMode, setActiveMode] = useState<UserRole>(initialMode);
  const [projects, setProjects] = useState<ProjectWithOwner[]>(initialProjects);
  const [loadingProjects, setLoadingProjects] = useState(false);

  // Banner & feedback state
  const [dbError, setDbError] = useState<string | null>(initialDbError);
  const [isPermissionError, setIsPermissionError] = useState(initialPermissionError);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Workspace view tab
  const [workspaceTab, setWorkspaceTab] = useState<'projects' | 'payments' | 'users'>('projects');

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [sortBy, setSortBy] = useState<'deadline_asc' | 'budget_desc' | 'budget_asc'>('deadline_asc');
  const [onlyMine, setOnlyMine] = useState(false);

  // Modals & delete confirm
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectWithOwner | null>(null);
  const [detailProjectId, setDetailProjectId] = useState<string | null>(null);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [switchingDemo, setSwitchingDemo] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchProjects = useCallback(async () => {
    setLoadingProjects(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (minBudget.trim()) params.set('minBudget', minBudget.trim());
      if (maxBudget.trim()) params.set('maxBudget', maxBudget.trim());
      if (onlyMine && user) params.set('ownerId', user.ID_User);
      params.set('sort', sortBy);

      const res = await fetch(`/api/projects?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as {
        projects?: ProjectWithOwner[];
        error?: string;
        isPermissionError?: boolean;
      };

      if (!res.ok) {
        setDbError(data.error || 'Gagal memuat daftar proyek.');
        setIsPermissionError(Boolean(data.isPermissionError));
        return;
      }

      setDbError(null);
      setIsPermissionError(false);
      setProjects(data.projects ?? []);
    } catch {
      showToast('error', 'Gagal terhubung ke API proyek.');
    } finally {
      setLoadingProjects(false);
    }
  }, [searchQuery, statusFilter, minBudget, maxBudget, onlyMine, user, sortBy, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjects();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchProjects]);

  async function handleQuickSeedLogin(email: string, password: string) {
    setSwitchingDemo(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email, password }),
      });
      const data = (await res.json()) as {
        user?: PublicUser;
        activeMode?: UserRole;
        error?: string;
        isPermissionError?: boolean;
      };

      if (!res.ok || !data.user || !data.activeMode) {
        if (data.isPermissionError) {
          setDbError(data.error || null);
          setIsPermissionError(true);
        }
        showToast('error', data.error || 'Gagal beralih akun demo.');
        return;
      }

      setUser(data.user);
      setActiveMode(data.activeMode);
      setOnlyMine(false);
      setWorkspaceTab((prev) =>
        data.activeMode === 'admin'
          ? 'users'
          : prev === 'users'
            ? 'projects'
            : prev
      );
      showToast('success', `Aktif sebagai ${data.user.Username} (${getModeLabel(data.activeMode)}).`);
      fetchProjects();
    } catch {
      showToast('error', 'Gagal terhubung ke server.');
    } finally {
      setSwitchingDemo(false);
    }
  }

  async function handleSwitchMode(targetMode: UserRole) {
    if (!user) {
      // Login otomatis ke akun seed sesuai mode yang dipilih agar uji coba cepat
      const targetSeed =
        targetMode === 'client'
          ? DEMO_SEED_ACCOUNTS[0]
          : targetMode === 'freelancer'
            ? DEMO_SEED_ACCOUNTS[2]
            : DEMO_SEED_ACCOUNTS[4];
      await handleQuickSeedLogin(targetSeed.email, targetSeed.password);
      return;
    }

    if (targetMode === 'admin' && user.Role !== 'admin') {
      // Langsung tawarkan atau alihkan ke akun Admin seed bila user saat ini bukan admin
      const adminSeed = DEMO_SEED_ACCOUNTS[4];
      await handleQuickSeedLogin(adminSeed.email, adminSeed.password);
      return;
    }

    try {
      const res = await fetch('/api/auth/mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: targetMode }),
      });
      const data = (await res.json()) as {
        user?: PublicUser;
        activeMode?: UserRole;
        error?: string;
      };

      if (!res.ok || !data.activeMode) {
        showToast('error', data.error || 'Gagal mengganti mode.');
        return;
      }

      setActiveMode(data.activeMode);
      if (data.activeMode !== 'client') setOnlyMine(false);
      if (data.activeMode === 'admin') {
        setWorkspaceTab('users');
      } else if (workspaceTab === 'users') {
        setWorkspaceTab('projects');
      }
      showToast('success', `Mode aktif diubah ke ${getModeLabel(data.activeMode)}.`);
    } catch {
      showToast('error', 'Gagal menghubungi server.');
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setActiveMode('freelancer');
    setOnlyMine(false);
    setWorkspaceTab('projects');
    showToast('success', 'Anda telah keluar dari sesi.');
  }

  async function handleDeleteProject(project: ProjectWithOwner) {
    setDeletingProjectId(project.ID_Project);
    try {
      const res = await fetch(`/api/projects/${project.ID_Project}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        showToast('error', data.error || 'Gagal menghapus proyek.');
        return;
      }

      setConfirmDeleteProjectId(null);
      showToast('success', `Proyek "${project.Title}" berhasil dihapus.`);
      fetchProjects();
    } catch {
      showToast('error', 'Gagal terhubung ke server.');
    } finally {
      setDeletingProjectId(null);
    }
  }

  function resetFilters() {
    setSearchQuery('');
    setStatusFilter('all');
    setMinBudget('');
    setMaxBudget('');
    setSortBy('deadline_asc');
    setOnlyMine(false);
  }

  const canPostProject =
    Boolean(user) && (activeMode === 'client' || activeMode === 'admin');

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1E293B]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-[#FFFFFF]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E293B] text-white">
              <Briefcase className="h-5 w-5 text-[#FF5A36]" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#1E293B]">
                ProjectMarket
              </span>
            </div>
          </div>

          {/* Role / Mode Switcher */}
          <div
            className="flex items-center rounded-xl border border-[#E2E8F0] bg-[#F8F7F4] p-1"
            role="group"
            aria-label="Perpindahan Mode Peran"
          >
            {(['client', 'freelancer', 'admin'] as UserRole[]).map((mode) => {
              const isActive =
                user !== null && activeMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  disabled={switchingDemo}
                  onClick={() => handleSwitchMode(mode)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-[#FF5A36] text-white shadow-xs'
                      : 'text-[#1E293B] hover:bg-white'
                  }`}
                >
                  {getModeLabel(mode)}
                </button>
              );
            })}
          </div>

          {/* Auth / User Controls */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <div className="hidden items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8F7F4] px-3 py-1.5 sm:flex">
                  <UserIcon className="h-4 w-4 text-[#1E293B]" />
                  <div className="leading-tight">
                    <div className="text-xs font-bold text-[#1E293B]">{user.Username}</div>
                    <div className="text-[10px] font-medium uppercase text-[#FF5A36]">
                      Role: {user.Role}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setProfileModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#1E293B] transition hover:border-[#FF5A36]"
                >
                  <UserCog className="h-3.5 w-3.5" />
                  Edit Profil
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#1E293B] transition hover:border-[#FF5A36] hover:text-[#FF5A36]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalTab('login');
                    setAuthModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#1E293B] hover:border-[#FF5A36]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalTab('register');
                    setAuthModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#e84b29]"
                >
                  Daftar
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Toast notification */}
        {toast && (
          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
              toast.type === 'success'
                ? 'border-[#1E293B]/20 bg-[#FFFFFF] text-[#1E293B]'
                : 'border-[#FF5A36] bg-[#FF5A36]/10 text-[#1E293B]'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-4 text-xs font-bold text-[#FF5A36]"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Database / Permission Warning Banner */}
        {dbError && (
          <div className="rounded-2xl border border-[#FF5A36] bg-[#FFFFFF] p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF5A36]" />
                <div>
                  <h2 className="text-sm font-bold text-[#1E293B]">
                    {isPermissionError
                      ? 'Perlu Menjalankan Skrip GRANT & Policy Supabase (Fase 2 & 3)'
                      : 'Terjadi Masalah Koneksi Database'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#1E293B]/80">{dbError}</p>
                  {isPermissionError && (
                    <p className="mt-2 text-xs text-[#1E293B]/80">
                      Buka <strong>Supabase Dashboard → SQL Editor</strong>, lalu jalankan{' '}
                      <code className="rounded bg-[#F8F7F4] px-1.5 py-0.5 font-mono font-semibold text-[#FF5A36]">
                        supabase/04_phase2_permissions.sql
                      </code>{' '}
                      dan{' '}
                      <code className="rounded bg-[#F8F7F4] px-1.5 py-0.5 font-mono font-semibold text-[#FF5A36]">
                        supabase/05_phase3_permissions.sql
                      </code>
                      , kemudian klik Muat Ulang.
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={fetchProjects}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#e84b29]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Coba Muat Ulang
              </button>
            </div>
          </div>
        )}

        {/* Quick Account Switcher */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#FF5A36]" />
              <span className="text-xs font-semibold text-[#1E293B]">
                {user ? `${user.Username} (${getModeLabel(activeMode)})` : 'Demo Akun:'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {DEMO_SEED_ACCOUNTS.map((acc) => {
                const isCurrent = user?.Email === acc.email;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={switchingDemo}
                    onClick={() => handleQuickSeedLogin(acc.email, acc.password)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      isCurrent
                        ? 'border-[#FF5A36] bg-[#FF5A36] text-white'
                        : 'border-[#E2E8F0] bg-[#F8F7F4] text-[#1E293B] hover:border-[#FF5A36]'
                    }`}
                  >
                    {acc.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workspace Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
          <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">
            {activeMode === 'admin' && user?.Role === 'admin'
              ? 'Panel Admin'
              : activeMode === 'client' && user
                ? 'Kelola Proyek'
                : 'Daftar Proyek'}
          </h1>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-xl border border-[#E2E8F0] bg-[#F8F7F4] p-1">
              <button
                type="button"
                onClick={() => setWorkspaceTab('projects')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  workspaceTab === 'projects'
                    ? 'bg-[#1E293B] text-white'
                    : 'text-[#1E293B] hover:bg-white'
                }`}
              >
                Proyek
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('payments')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  workspaceTab === 'payments'
                    ? 'bg-[#1E293B] text-white'
                    : 'text-[#1E293B] hover:bg-white'
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                Payments &amp; Saldo
              </button>
              {user?.Role === 'admin' && activeMode === 'admin' && (
                <button
                  type="button"
                  onClick={() => setWorkspaceTab('users')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    workspaceTab === 'users'
                      ? 'bg-[#1E293B] text-white'
                      : 'text-[#1E293B] hover:bg-white'
                  }`}
                >
                  Kelola Users
                </button>
              )}
            </div>

            {canPostProject ? (
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setProjectModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#e84b29]"
              >
                <Plus className="h-4 w-4" />
                Post Project
              </button>
            ) : !user ? (
              <button
                type="button"
                onClick={() => {
                  setAuthModalTab('login');
                  setAuthModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#e84b29]"
              >
                <LogIn className="h-4 w-4" />
                Login untuk Post Project
              </button>
            ) : null}
          </div>
        </section>

        {/* Admin User Management View */}
        {user?.Role === 'admin' && activeMode === 'admin' && workspaceTab === 'users' && (
          <AdminUsersPanel
            currentUser={user}
            onUserDeleted={(msg) => {
              showToast('success', msg);
              fetchProjects();
            }}
            onError={(msg) => showToast('error', msg)}
          />
        )}

        {/* Payments & Freelancer Balance View */}
        {workspaceTab === 'payments' && (
          <PaymentsFinancePanel
            currentUser={user}
            activeMode={activeMode}
            onSuccess={(msg) => showToast('success', msg)}
            onError={(msg) => showToast('error', msg)}
          />
        )}

        {/* Search & Project List View */}
        {workspaceTab === 'projects' && (
          <>
            {/* Search & Filter Panel */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1E293B]">
                  <Filter className="h-4 w-4 text-[#FF5A36]" />
                  Search &amp; Filter Project
                </div>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-[#FF5A36] hover:underline"
                >
                  Reset Filter
                </button>
              </div>

              <div className="grid gap-3 md:grid-cols-12">
                <div className="relative md:col-span-4">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#1E293B]/50" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari judul atau deskripsi proyek..."
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] py-2 pr-3 pl-9 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as 'all' | ProjectStatus)
                    }
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                    aria-label="Filter Status Proyek"
                  >
                    <option value="all">Semua Status</option>
                    <option value="open">open</option>
                    <option value="in_progress">in_progress</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={minBudget}
                    onChange={(e) => setMinBudget(e.target.value)}
                    placeholder="Min Budget (Rp)"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    placeholder="Max Budget (Rp)"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(
                        e.target.value as 'deadline_asc' | 'budget_desc' | 'budget_asc'
                      )
                    }
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                    aria-label="Urutkan Proyek"
                  >
                    <option value="deadline_asc">Deadline Terdekat</option>
                    <option value="budget_desc">Budget Tertinggi</option>
                    <option value="budget_asc">Budget Terendah</option>
                  </select>
                </div>
              </div>

              {user && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1E293B]">
                    <input
                      type="checkbox"
                      checked={onlyMine}
                      onChange={(e) => setOnlyMine(e.target.checked)}
                      className="h-4 w-4 rounded border-[#E2E8F0] accent-[#FF5A36]"
                    />
                    Tampilkan hanya proyek saya ({user.Username})
                  </label>
                  <span className="text-xs text-[#1E293B]/65">
                    Menampilkan <strong>{projects.length}</strong> proyek
                  </span>
                </div>
              )}
            </section>

            {/* Projects Grid */}
            {loadingProjects ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] py-14 text-center text-sm text-[#1E293B]/65">
                Memuat daftar proyek...
              </div>
            ) : projects.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] py-14 text-center">
                <p className="text-sm font-semibold text-[#1E293B]">
                  Tidak ada proyek yang cocok dengan filter saat ini.
                </p>
                <p className="mt-1 text-xs text-[#1E293B]/65">
                  Coba ubah kata kunci pencarian atau reset filter.
                </p>
              </div>
            ) : (
              <section className="grid gap-4 md:grid-cols-2">
                {projects.map((project) => {
                  const isOwner = user?.ID_User === project.ID_User;
                  const canModify = Boolean(user && (isOwner || user.Role === 'admin'));
                  const isConfirmingDelete = confirmDeleteProjectId === project.ID_Project;

                  return (
                    <article
                      key={project.ID_Project}
                      className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs transition hover:border-[#FF5A36]/60"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-base font-bold leading-snug text-[#1E293B]">
                            {project.Title}
                          </h3>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                              project.Status
                            )}`}
                          >
                            {project.Status}
                          </span>
                        </div>

                        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#1E293B]/75">
                          {project.Desc}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded-md border border-[#E2E8F0] bg-[#F8F7F4] px-2 py-0.5 font-medium text-[#1E293B]">
                            {project.ProposalCount ?? 0} Proposal
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 font-medium ${
                              project.HasPaid
                                ? 'bg-[#1E293B] text-white'
                                : 'border border-[#E2E8F0] bg-[#F8F7F4] text-[#1E293B]/70'
                            }`}
                          >
                            {project.HasPaid ? 'Escrow Paid' : 'Belum Dibayar'}
                          </span>
                          <span className="rounded-md border border-[#E2E8F0] bg-[#F8F7F4] px-2 py-0.5 font-medium text-[#1E293B]">
                            {project.DeliveryCount ?? 0} Delivery
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 space-y-3 border-t border-[#E2E8F0] pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="text-[#1E293B]/60">Budget: </span>
                            <span className="font-bold text-[#1E293B]">
                              {formatRupiah(project.Budget)}
                            </span>
                          </div>
                          <div className="inline-flex items-center gap-1 text-[#1E293B]/75">
                            <Calendar className="h-3.5 w-3.5 text-[#FF5A36]" />
                            Deadline: <span className="font-semibold">{project.Deadline}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-[#1E293B]/70">
                            Client:{' '}
                            <span className="font-semibold text-[#1E293B]">
                              {project.OwnerUsername}
                            </span>
                            {isOwner && (
                              <span className="ml-1.5 rounded bg-[#FF5A36]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#FF5A36]">
                                Proyek Anda
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailProjectId(project.ID_Project)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#FF5A36] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#e84b29]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Lihat Detail
                            </button>

                            {canModify &&
                              (isConfirmingDelete ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={deletingProjectId === project.ID_Project}
                                    onClick={() => handleDeleteProject(project)}
                                    className="rounded-lg bg-[#FF5A36] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#e84b29] disabled:opacity-60"
                                  >
                                    {deletingProjectId === project.ID_Project
                                      ? 'Menghapus...'
                                      : 'Ya, Hapus'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteProjectId(null)}
                                    className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#1E293B] hover:bg-[#F8F7F4]"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingProject(project);
                                      setProjectModalOpen(true);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#1E293B] hover:border-[#FF5A36]"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDeleteProjectId(project.ID_Project)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#1E293B] hover:border-[#FF5A36] hover:text-[#FF5A36]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Delete
                                  </button>
                                </>
                              ))}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      {authModalOpen && (
        <AuthModal
          key={authModalTab}
          initialTab={authModalTab}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={(loggedInUser, mode, msg) => {
            setUser(loggedInUser);
            setActiveMode(mode);
            setWorkspaceTab((prev) =>
              mode === 'admin' ? 'users' : prev === 'users' ? 'projects' : prev
            );
            setAuthModalOpen(false);
            showToast('success', msg);
            fetchProjects();
          }}
        />
      )}

      {profileModalOpen && user && (
        <ProfileModal
          key={user.ID_User}
          user={user}
          onClose={() => setProfileModalOpen(false)}
          onUpdated={(updatedUser, nextMode) => {
            setUser(updatedUser);
            setActiveMode(nextMode);
            setProfileModalOpen(false);
            showToast('success', 'Profil & role akun berhasil diperbarui.');
            fetchProjects();
          }}
        />
      )}

      {projectModalOpen && (
        <ProjectFormModal
          key={editingProject?.ID_Project || 'new-project'}
          editingProject={editingProject}
          onClose={() => {
            setProjectModalOpen(false);
            setEditingProject(null);
          }}
          onSaved={(msg) => {
            setProjectModalOpen(false);
            setEditingProject(null);
            showToast('success', msg);
            fetchProjects();
          }}
        />
      )}

      {detailProjectId && (
        <ProjectDetailModal
          key={detailProjectId}
          projectId={detailProjectId}
          currentUser={user}
          activeMode={activeMode}
          onClose={() => setDetailProjectId(null)}
          onMutated={(msg) => {
            showToast('success', msg);
            fetchProjects();
          }}
          onOpenAuth={() => {
            setDetailProjectId(null);
            setAuthModalTab('login');
            setAuthModalOpen(true);
          }}
        />
      )}
    </div>
  );
}
