'use client';

import { useState } from 'react';
import { LogIn, UserPlus, X, Sparkles } from 'lucide-react';
import type { PublicUser } from '@/lib/auth/session';
import type { UserRole } from '@/types/database';
import { DEMO_SEED_ACCOUNTS } from '@/types/marketplace';

interface AuthModalProps {
  initialTab?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: PublicUser, activeMode: UserRole, message: string) => void;
}

export default function AuthModal({
  initialTab = 'login',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('client');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password: loginPassword }),
      });
      const data = (await res.json()) as {
        user?: PublicUser;
        activeMode?: UserRole;
        error?: string;
      };

      if (!res.ok || !data.user || !data.activeMode) {
        setError(data.error || 'Gagal login.');
        return;
      }

      onSuccess(data.user, data.activeMode, `Berhasil login sebagai ${data.user.Username}.`);
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(emailSeed: string, passwordSeed: string) {
    setLoading(true);
    setError(null);
    setIdentifier(emailSeed);
    setLoginPassword(passwordSeed);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: emailSeed, password: passwordSeed }),
      });
      const data = (await res.json()) as {
        user?: PublicUser;
        activeMode?: UserRole;
        error?: string;
      };

      if (!res.ok || !data.user || !data.activeMode) {
        setError(data.error || 'Gagal login akun seed.');
        return;
      }

      onSuccess(
        data.user,
        data.activeMode,
        `Login demo berhasil: ${data.user.Username} (${data.user.Role}).`
      );
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Username: username,
          Email: email,
          Password: password,
          Role: role,
          Phone: phone,
          Address: address,
        }),
      });
      const data = (await res.json()) as {
        user?: PublicUser;
        activeMode?: UserRole;
        error?: string;
      };

      if (!res.ok || !data.user || !data.activeMode) {
        setError(data.error || 'Gagal mendaftar.');
        return;
      }

      onSuccess(
        data.user,
        data.activeMode,
        `Registrasi berhasil! Selamat datang, ${data.user.Username}.`
      );
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/60 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
          <h2 className="text-lg font-bold text-[#1E293B]">
            {tab === 'login' ? 'Masuk ke ProjectMarket' : 'Daftar Akun Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#1E293B] hover:bg-[#F8F7F4]"
            aria-label="Tutup modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#F8F7F4] p-1 border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
              tab === 'login'
                ? 'bg-[#FF5A36] text-white shadow-xs'
                : 'text-[#1E293B] hover:bg-white/70'
            }`}
          >
            <LogIn className="h-4 w-4" />
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
              tab === 'register'
                ? 'bg-[#FF5A36] text-white shadow-xs'
                : 'text-[#1E293B] hover:bg-white/70'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            Register
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[#FF5A36] bg-[#FF5A36]/10 px-4 py-3 text-sm text-[#1E293B]">
            {error}
          </div>
        )}

        {tab === 'login' ? (
          <div className="mt-5 space-y-5">
            <form onSubmit={handleLoginSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                  Email atau Username
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="andi@client.local atau client_andi"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password123!"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#FF5A36] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e84b29] disabled:opacity-60"
              >
                {loading ? 'Memproses...' : 'Login'}
              </button>
            </form>

            {/* Quick Seed Accounts */}
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8F7F4] p-4">
              <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1E293B]">
                <Sparkles className="h-3.5 w-3.5 text-[#FF5A36]" />
                Akun Demo
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {DEMO_SEED_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(acc.email, acc.password)}
                    className="flex flex-col items-start rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-2.5 text-left transition hover:border-[#FF5A36] disabled:opacity-60"
                  >
                    <span className="text-xs font-bold text-[#1E293B]">{acc.label}</span>
                    <span className="text-[11px] font-mono text-[#1E293B]/70">{acc.email}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                  Username *
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="nama_user"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                  Role Utama *
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                >
                  <option value="client">Client (Pemilik Proyek)</option>
                  <option value="freelancer">Freelancer (Pencari Proyek)</option>
                  <option value="admin">Admin (Penguji Moderasi)</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@email.com"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                  Password * (min. 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                />
              </div>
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
                  placeholder="081234567890"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                  Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Kota / Alamat lengkap"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-xl bg-[#FF5A36] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e84b29] disabled:opacity-60"
            >
              {loading ? 'Mendaftarkan...' : 'Buat Akun & Masuk'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
