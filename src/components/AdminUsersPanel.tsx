'use client';

import { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, Trash2, Users, RefreshCw } from 'lucide-react';
import type { PublicUser } from '@/lib/auth/session';

interface AdminUsersPanelProps {
  currentUser: PublicUser;
  onUserDeleted: (message: string) => void;
  onError: (message: string) => void;
}

export default function AdminUsersPanel({
  currentUser,
  onUserDeleted,
  onError,
}: AdminUsersPanelProps) {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    const res = await fetch('/api/users', { cache: 'no-store' });
    const data = (await res.json()) as { users?: PublicUser[]; error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Gagal memuat daftar user.');
    }
    return data.users ?? [];
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchUsers();
      setUsers(list);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal terhubung ke server saat memuat user.');
    } finally {
      setLoading(false);
    }
  }, [fetchUsers, onError]);

  useEffect(() => {
    let active = true;
    fetchUsers()
      .then((list) => {
        if (active) setUsers(list);
      })
      .catch((err) => {
        if (active) {
          onError(
            err instanceof Error ? err.message : 'Gagal terhubung ke server saat memuat user.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchUsers, onError]);

  async function handleDelete(targetUser: PublicUser) {
    setDeletingId(targetUser.ID_User);
    try {
      const res = await fetch(`/api/users/${targetUser.ID_User}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onError(data.error || 'Gagal menghapus user.');
        return;
      }
      setConfirmDeleteId(null);
      setUsers((prev) => prev.filter((u) => u.ID_User !== targetUser.ID_User));
      onUserDeleted(`User "${targetUser.Username}" berhasil dihapus.`);
    } catch {
      onError('Gagal terhubung ke server.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E293B] text-white">
            <Users className="h-5 w-5" />
          </div>
          <h2 className="text-base font-bold text-[#1E293B]">Manajemen User</h2>
        </div>

        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8F7F4] px-3 py-2 text-xs font-semibold text-[#1E293B] hover:border-[#FF5A36]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-[#1E293B]/60">
          Memuat daftar user...
        </div>
      ) : users.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#1E293B]/60">
          Belum ada user terdaftar.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#1E293B]/60">
                <th className="py-3 pr-4 font-semibold">Username</th>
                <th className="py-3 pr-4 font-semibold">Email</th>
                <th className="py-3 pr-4 font-semibold">Role</th>
                <th className="py-3 pr-4 font-semibold">Phone</th>
                <th className="py-3 pr-4 font-semibold">Address</th>
                <th className="py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {users.map((u) => {
                const isSelf = u.ID_User === currentUser.ID_User;
                const isConfirming = confirmDeleteId === u.ID_User;

                return (
                  <tr key={u.ID_User} className="hover:bg-[#F8F7F4]/70">
                    <td className="py-3 pr-4 font-semibold text-[#1E293B]">
                      {u.Username}
                      {isSelf && (
                        <span className="ml-2 rounded-full bg-[#FF5A36]/15 px-2 py-0.5 text-[10px] font-bold text-[#FF5A36]">
                          Anda
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#1E293B]/80">{u.Email}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.Role === 'admin'
                            ? 'bg-[#1E293B] text-white'
                            : u.Role === 'client'
                              ? 'bg-[#FF5A36]/15 text-[#FF5A36]'
                              : 'border border-[#E2E8F0] bg-[#F8F7F4] text-[#1E293B]'
                        }`}
                      >
                        {u.Role}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#1E293B]/80">{u.Phone || '-'}</td>
                    <td className="max-w-[200px] truncate py-3 pr-4 text-xs text-[#1E293B]/80">
                      {u.Address || '-'}
                    </td>
                    <td className="py-3 text-right">
                      {isSelf ? (
                        <span className="inline-flex items-center gap-1 text-xs text-[#1E293B]/50">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Aktif
                        </span>
                      ) : isConfirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingId === u.ID_User}
                            onClick={() => handleDelete(u)}
                            className="rounded-lg bg-[#FF5A36] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#e84b29] disabled:opacity-60"
                          >
                            {deletingId === u.ID_User ? 'Menghapus...' : 'Ya, Hapus'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#1E293B] hover:bg-[#F8F7F4]"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(u.ID_User)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#1E293B] hover:border-[#FF5A36] hover:text-[#FF5A36]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete User
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
