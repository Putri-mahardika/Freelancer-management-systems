'use client';

import { useState } from 'react';
import { UserCog, X } from 'lucide-react';
import type { PublicUser } from '@/lib/auth/session';
import type { UserRole } from '@/types/database';

interface ProfileModalProps {
  user: PublicUser;
  onClose: () => void;
  onUpdated: (user: PublicUser, activeMode: UserRole) => void;
}

export default function ProfileModal({
  user,
  onClose,
  onUpdated,
}: ProfileModalProps) {
  const [username, setUsername] = useState(user.Username);
  const [email, setEmail] = useState(user.Email);
  const [phone, setPhone] = useState(user.Phone || '');
  const [address, setAddress] = useState(user.Address || '');
  const [role, setRole] = useState<UserRole>(user.Role);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/users/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Username: username,
          Email: email,
          Phone: phone,
          Address: address,
          Role: role,
          Password: password || undefined,
        }),
      });

      const data = (await res.json()) as {
        user?: PublicUser;
        activeMode?: UserRole;
        error?: string;
      };

      if (!res.ok || !data.user || !data.activeMode) {
        setError(data.error || 'Gagal menyimpan profil.');
        return;
      }

      onUpdated(data.user, data.activeMode);
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-[#FF5A36]" />
            <h2 className="text-lg font-bold text-[#1E293B]">Edit Profile</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#1E293B] hover:bg-[#F8F7F4]"
            aria-label="Tutup modal profil"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[#FF5A36] bg-[#FF5A36]/10 px-4 py-3 text-sm text-[#1E293B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                Role / Peran Akun
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
              >
                <option value="client">Client</option>
                <option value="freelancer">Freelancer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                Password Baru (Opsional)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kosongkan jika tidak diubah"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
              Address
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Alamat lengkap"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#1E293B] hover:bg-[#F8F7F4]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#FF5A36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e84b29] disabled:opacity-60"
            >
              {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
