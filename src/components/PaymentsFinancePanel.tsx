'use client';

import { useState, useEffect, useCallback } from 'react';
import { Banknote, CheckCircle2, RefreshCw, Wallet } from 'lucide-react';
import type { PublicUser } from '@/lib/auth/session';
import type { UserRole } from '@/types/database';
import type {
  FreelancerBalanceSummary,
  PaymentWithDetails,
} from '@/types/marketplace';

interface PaymentsFinancePanelProps {
  currentUser: PublicUser | null;
  activeMode: UserRole;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function PaymentsFinancePanel({
  currentUser,
  activeMode,
  onSuccess,
  onError,
}: PaymentsFinancePanelProps) {
  const [payments, setPayments] = useState<PaymentWithDetails[]>([]);
  const [balance, setBalance] = useState<FreelancerBalanceSummary>({
    availableBalance: 0,
    withdrawnTotal: 0,
    items: [],
  });
  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawTarget, setWithdrawTarget] = useState('BCA / GoPay — Akun Demo');

  const fetchPaymentsData = useCallback(async () => {
    const res = await fetch('/api/payments', { cache: 'no-store' });
    const data = (await res.json()) as {
      payments?: PaymentWithDetails[];
      freelancerBalance?: FreelancerBalanceSummary;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error || 'Gagal memuat data pembayaran.');
    }
    return data;
  }, []);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPaymentsData();
      setPayments(data.payments ?? []);
      if (data.freelancerBalance) {
        setBalance(data.freelancerBalance);
      }
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Gagal terhubung ke server saat memuat pembayaran.'
      );
    } finally {
      setLoading(false);
    }
  }, [fetchPaymentsData, onError]);

  useEffect(() => {
    let active = true;
    fetchPaymentsData()
      .then((data) => {
        if (!active) return;
        setPayments(data.payments ?? []);
        if (data.freelancerBalance) {
          setBalance(data.freelancerBalance);
        }
      })
      .catch((err) => {
        if (active) {
          onError(
            err instanceof Error
              ? err.message
              : 'Gagal terhubung ke server saat memuat pembayaran.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchPaymentsData, currentUser?.ID_User, onError]);

  async function handleWithdraw(projectId: string) {
    setWithdrawing(true);
    try {
      const res = await fetch('/api/payments/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ID_Project: projectId }),
      });
      const data = (await res.json()) as {
        totalWithdrawn?: number;
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Gagal menarik dana.');
        return;
      }
      const dest = withdrawTarget.trim() || 'Rekening Terdaftar';
      onSuccess(
        `Simulasi Withdraw Funds berhasil: ${formatRupiah(data.totalWithdrawn || 0)} dicairkan ke ${dest}.`
      );
      await loadPayments();
    } catch {
      onError('Gagal terhubung ke server.');
    } finally {
      setWithdrawing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Freelancer Earnings & Withdraw Funds Card */}
      {currentUser && (activeMode === 'freelancer' || currentUser.Role === 'freelancer') && (
        <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1E293B] text-white">
                <Wallet className="h-5 w-5 text-[#FF5A36]" />
              </div>
              <h2 className="text-base font-bold text-[#1E293B]">
                Saldo &amp; Pendapatan ({currentUser.Username})
              </h2>
            </div>

            {balance.availableBalance > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={withdrawTarget}
                  onChange={(e) => setWithdrawTarget(e.target.value)}
                  placeholder="Rekening / E-Wallet tujuan"
                  className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={withdrawing}
                  onClick={() => handleWithdraw('all')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e84b29] disabled:opacity-60"
                >
                  <Banknote className="h-4 w-4" />
                  {withdrawing ? 'Memproses...' : 'Withdraw Semua Saldo'}
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#FF5A36]/30 bg-[#FF5A36]/5 p-4">
              <span className="text-xs font-semibold text-[#1E293B]/70">
                Saldo Siap Tarik
              </span>
              <p className="mt-1 text-2xl font-bold text-[#FF5A36]">
                {formatRupiah(balance.availableBalance)}
              </p>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8F7F4] p-4">
              <span className="text-xs font-semibold text-[#1E293B]/70">
                Total Sudah Dicairkan
              </span>
              <p className="mt-1 text-2xl font-bold text-[#1E293B]">
                {formatRupiah(balance.withdrawnTotal)}
              </p>
            </div>
          </div>

          {balance.items.length > 0 && (
            <div className="mt-4 space-y-2">
              {balance.items.map((item) => (
                <div
                  key={item.ID_Project}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8F7F4]/70 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#1E293B]">{item.ProjectTitle}</p>
                    <p className="mt-0.5 text-[#1E293B]/70">
                      Nominal: <strong>{formatRupiah(item.Amount)}</strong>
                    </p>
                  </div>
                  {item.Withdrawn ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1E293B] px-3 py-1 font-semibold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#FF5A36]" />
                      Sudah Withdraw
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={withdrawing}
                      onClick={() => handleWithdraw(item.ID_Project)}
                      className="rounded-xl bg-[#FF5A36] px-3 py-1.5 font-semibold text-white hover:bg-[#e84b29] disabled:opacity-60"
                    >
                      Withdraw Funds
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Riwayat Seluruh Transaksi Payments */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <h2 className="text-base font-bold text-[#1E293B]">
            Riwayat Transaksi ({payments.length})
          </h2>
          <button
            type="button"
            onClick={loadPayments}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8F7F4] px-3 py-2 text-xs font-semibold text-[#1E293B] hover:border-[#FF5A36]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#1E293B]/60">
            Memuat riwayat pembayaran...
          </div>
        ) : payments.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#1E293B]/60">
            Belum ada transaksi pembayaran tercatat.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#1E293B]/60">
                  <th className="py-3 pr-4 font-semibold">Proyek</th>
                  <th className="py-3 pr-4 font-semibold">User</th>
                  <th className="py-3 pr-4 font-semibold">Amount</th>
                  <th className="py-3 pr-4 font-semibold">PaymentDate</th>
                  <th className="py-3 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {payments.map((pay) => (
                  <tr key={pay.ID_Payment} className="hover:bg-[#F8F7F4]/70">
                    <td className="py-3 pr-4 font-semibold text-[#1E293B]">
                      {pay.ProjectTitle}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#1E293B]/80">
                      {pay.PayerUsername}
                    </td>
                    <td className="py-3 pr-4 font-bold text-[#1E293B]">
                      {formatRupiah(pay.Amount)}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#1E293B]/75">
                      {new Date(pay.PaymentDate).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 text-right">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          pay.Status === 'paid'
                            ? 'bg-[#1E293B] text-white'
                            : pay.Status === 'withdrawn'
                              ? 'bg-[#FF5A36]/15 text-[#FF5A36]'
                              : 'border border-[#E2E8F0] bg-[#F8F7F4] text-[#1E293B]'
                        }`}
                      >
                        {pay.Status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
