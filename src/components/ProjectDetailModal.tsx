'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileUp,
  Send,
  X,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import type { PublicUser } from '@/lib/auth/session';
import type { UserRole } from '@/types/database';
import type { ProjectDetailBundle } from '@/types/marketplace';

interface ProjectDetailModalProps {
  projectId: string;
  currentUser: PublicUser | null;
  activeMode: UserRole;
  onClose: () => void;
  onMutated: (message: string) => void;
  onOpenAuth: () => void;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function ProjectDetailModal({
  projectId,
  currentUser,
  activeMode,
  onClose,
  onMutated,
  onOpenAuth,
}: ProjectDetailModalProps) {
  const [detail, setDetail] = useState<ProjectDetailBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Proposal (Freelancer)
  const [bidAmount, setBidAmount] = useState('');
  const [duration, setDuration] = useState('14');

  // Form Submit Work (Freelancer)
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fallbackFile, setFallbackFile] = useState('');

  const fetchDetailData = useCallback(async () => {
    const res = await fetch(`/api/projects/${projectId}/detail`, { cache: 'no-store' });
    const data = (await res.json()) as ProjectDetailBundle & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Gagal memuat detail proyek.');
    }
    return data;
  }, [projectId]);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDetailData();
      setDetail(data);
      if (data.project) {
        setBidAmount((prev) => prev || String(data.project.Budget));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }, [fetchDetailData]);

  useEffect(() => {
    let active = true;
    fetchDetailData()
      .then((data) => {
        if (!active) return;
        setDetail(data);
        if (data.project) {
          setBidAmount((prev) => prev || String(data.project.Budget));
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal terhubung ke server.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchDetailData]);

  const project = detail?.project;
  const proposals = detail?.proposals ?? [];
  const payments = detail?.payments ?? [];
  const deliveries = detail?.deliveries ?? [];

  const isOwner = Boolean(currentUser && project && currentUser.ID_User === project.ID_User);
  const isAdmin = currentUser?.Role === 'admin';
  const canReviewAsClient = Boolean(isOwner || isAdmin);

  const acceptedProposal = proposals.find((p) => p.Status === 'accepted');
  const myProposal = currentUser
    ? proposals.find((p) => p.ID_User === currentUser.ID_User)
    : undefined;
  const paidPayment = payments.find((p) => p.Status === 'paid');

  const isAcceptedFreelancer = Boolean(
    currentUser &&
      ((acceptedProposal && acceptedProposal.ID_User === currentUser.ID_User) || isAdmin)
  );

  async function handleSubmitProposal(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ID_Project: project.ID_Project,
          BidAmount: Number(bidAmount),
          Duration: Number(duration),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Gagal mengirim proposal.');
        return;
      }
      setActionMsg('Proposal berhasil diajukan dengan status pending.');
      await loadDetail();
      onMutated('Proposal baru berhasil dikirim.');
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleProposalDecision(
    proposalId: string,
    decision: 'accepted' | 'rejected'
  ) {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/proposals/${proposalId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Gagal memproses keputusan proposal.');
        return;
      }
      const msg =
        decision === 'accepted'
          ? 'Proposal diterima! Proposal lain otomatis ditolak & proyek menjadi in_progress.'
          : 'Proposal ditolak.';
      setActionMsg(msg);
      await loadDetail();
      onMutated(msg);
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePayEscrow() {
    if (!project) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ID_Project: project.ID_Project }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Gagal melakukan pembayaran escrow.');
        return;
      }
      const msg = 'Pembayaran escrow berhasil dicatat (Status = paid). Freelancer kini dapat Submit Work.';
      setActionMsg(msg);
      await loadDetail();
      onMutated(msg);
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitWork(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('ID_Project', project.ID_Project);
      if (selectedFile) {
        fd.append('file', selectedFile);
      }
      if (fallbackFile.trim()) {
        fd.append('fallbackFile', fallbackFile.trim());
      }

      const res = await fetch('/api/deliveries', {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { error?: string; storageWarning?: string | null };
      if (!res.ok) {
        setError(data.error || 'Gagal mengirim hasil kerja.');
        return;
      }

      const msg = data.storageWarning
        ? `Work delivery tersimpan (submitted). Catatan: ${data.storageWarning}`
        : 'Hasil kerja berhasil dikirim.';
      setActionMsg(msg);
      setSelectedFile(null);
      setFallbackFile('');
      await loadDetail();
      onMutated('Hasil kerja berhasil dikirim (submitted).');
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeliveryDecision(
    deliveryId: string,
    decision: 'approved' | 'revision_requested'
  ) {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/deliveries/${deliveryId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Gagal memproses review hasil kerja.');
        return;
      }
      const msg =
        decision === 'approved'
          ? 'Work Approved! Status WorkDelivery menjadi approved & proyek menjadi completed.'
          : 'Permintaan revisi telah dikirim ke Freelancer.';
      setActionMsg(msg);
      await loadDetail();
      onMutated(msg);
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDownloadDelivery(deliveryId: string) {
    setError(null);
    try {
      const res = await fetch(`/api/deliveries/${deliveryId}/download`);
      const contentType = res.headers.get('content-type') || '';

      if (contentType.includes('application/json')) {
        const data = (await res.json()) as {
          mode?: string;
          url?: string | null;
          fileName?: string;
          note?: string;
          error?: string;
        };

        if (!res.ok) {
          setError(data.error || 'Gagal mengakses file.');
          return;
        }

        if (data.url) {
          window.open(data.url, '_blank', 'noopener,noreferrer');
          return;
        }

        setActionMsg(
          `Referensi File: ${data.fileName}${data.note ? ` (${data.note})` : ''}`
        );
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get('content-disposition') || '';
      const match = disposition.match(/filename="([^"]+)"/);
      const fileName = match?.[1] || 'work-delivery';
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      setError('Gagal mengunduh file delivery.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/60 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-[#F8F7F4] p-6 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <h2 className="text-xl font-bold text-[#1E293B]">
              {project ? project.Title : 'Memuat detail proyek...'}
            </h2>
            {project && (
              <p className="mt-1 text-xs text-[#1E293B]/70">
                Client: <strong>{project.OwnerUsername}</strong> • Budget:{' '}
                <strong>{formatRupiah(project.Budget)}</strong> • Deadline:{' '}
                <strong>{project.Deadline}</strong>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-1.5 text-[#1E293B] hover:border-[#FF5A36]"
            aria-label="Tutup detail proyek"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading && !project ? (
          <div className="py-12 text-center text-sm text-[#1E293B]/65">
            Memuat detail proyek...
          </div>
        ) : project ? (
          <div className="mt-5 space-y-5">
            {/* Feedback Alerts */}
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#FF5A36] bg-[#FF5A36]/10 p-3.5 text-xs text-[#1E293B]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A36]" />
                <span>{error}</span>
              </div>
            )}
            {actionMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-[#1E293B]/25 bg-[#FFFFFF] p-3.5 text-xs font-medium text-[#1E293B]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A36]" />
                <span>{actionMsg}</span>
              </div>
            )}

            {/* Project Description */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-sm leading-relaxed text-[#1E293B]/80">{project.Desc}</p>
            </div>

            {/* SECTION 1: PROPOSAL */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <h3 className="text-sm font-bold text-[#1E293B]">
                  Proposal ({proposals.length})
                </h3>
                <span className="rounded-full border border-[#E2E8F0] bg-[#F8F7F4] px-2.5 py-0.5 text-xs font-semibold text-[#1E293B]">
                  {project.Status}
                </span>
              </div>

              {/* Form Submit Proposal untuk Freelancer */}
              {!currentUser && project.Status === 'open' && (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="rounded-lg bg-[#FF5A36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e84b29]"
                  >
                    Login untuk Ajukan Proposal
                  </button>
                </div>
              )}

              {currentUser &&
                project.Status === 'open' &&
                !isOwner &&
                (activeMode === 'freelancer' || isAdmin) &&
                !myProposal && (
                  <form
                    onSubmit={handleSubmitProposal}
                    className="mt-4 space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8F7F4] p-4"
                  >
                    <p className="text-xs font-bold text-[#1E293B]">
                      Ajukan Proposal (sebagai {currentUser.Username})
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                          BidAmount (IDR) *
                        </label>
                        <input
                          type="number"
                          required
                          min={1}
                          step="any"
                          value={bidAmount}
                          onChange={(e) => setBidAmount(e.target.value)}
                          className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                          Duration (Hari) *
                        </label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={duration}
                          onChange={(e) => setDuration(e.target.value)}
                          className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e84b29] disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {submitting ? 'Mengirim...' : 'Submit Proposal'}
                    </button>
                  </form>
                )}

              {/* Daftar Proposals */}
              <div className="mt-4 space-y-2.5">
                {proposals.length === 0 ? (
                  <p className="text-xs text-[#1E293B]/60">
                    Belum ada proposal masuk pada proyek ini.
                  </p>
                ) : (
                  proposals.map((prop) => {
                    const isMine = currentUser?.ID_User === prop.ID_User;
                    return (
                      <div
                        key={prop.ID_Proposal}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                          prop.Status === 'accepted'
                            ? 'border-[#FF5A36] bg-[#FF5A36]/5'
                            : 'border-[#E2E8F0] bg-[#F8F7F4]/60'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#1E293B]">
                              {prop.FreelancerUsername}
                            </span>
                            {isMine && (
                              <span className="rounded bg-[#1E293B] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                Proposal Anda
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                prop.Status === 'accepted'
                                  ? 'bg-[#FF5A36] text-white'
                                  : prop.Status === 'rejected'
                                    ? 'border border-[#E2E8F0] bg-[#FFFFFF] text-[#1E293B]/55'
                                    : 'bg-[#1E293B] text-white'
                              }`}
                            >
                              {prop.Status}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-3 text-xs text-[#1E293B]/75">
                            <span>
                              Penawaran: <strong>{formatRupiah(prop.BidAmount)}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[#FF5A36]" />
                              {prop.Duration} hari
                            </span>
                          </div>
                        </div>

                        {canReviewAsClient &&
                          project.Status === 'open' &&
                          prop.Status === 'pending' && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() =>
                                  handleProposalDecision(prop.ID_Proposal, 'accepted')
                                }
                                className="inline-flex items-center gap-1 rounded-xl bg-[#FF5A36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e84b29] disabled:opacity-60"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() =>
                                  handleProposalDecision(prop.ID_Proposal, 'rejected')
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#1E293B] hover:border-[#FF5A36]"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </div>
                          )}
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* SECTION 2: PAYMENT */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <h3 className="text-sm font-bold text-[#1E293B]">Payment</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    paidPayment
                      ? 'bg-[#1E293B] text-white'
                      : 'border border-[#E2E8F0] bg-[#F8F7F4] text-[#1E293B]/70'
                  }`}
                >
                  {paidPayment ? 'paid' : 'unpaid'}
                </span>
              </div>

              {!acceptedProposal ? (
                <p className="mt-3 text-xs text-[#1E293B]/60">Belum ada pembayaran.</p>
              ) : !paidPayment ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FF5A36]/40 bg-[#FF5A36]/5 p-4">
                  <div>
                    <p className="text-xs font-semibold text-[#1E293B]/75">
                      {acceptedProposal.FreelancerUsername}
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-[#FF5A36]">
                      {formatRupiah(acceptedProposal.BidAmount)}
                    </p>
                  </div>
                  {canReviewAsClient && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handlePayEscrow}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#e84b29] disabled:opacity-60"
                    >
                      <CreditCard className="h-4 w-4" />
                      {submitting ? 'Memproses...' : 'Bayar Escrow'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  {payments.map((pay) => (
                    <div
                      key={pay.ID_Payment}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8F7F4] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#1E293B]">
                          {formatRupiah(pay.Amount)}
                        </span>{' '}
                        <span className="text-[#1E293B]/70">oleh {pay.PayerUsername}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#1E293B]/65">
                          {new Date(pay.PaymentDate).toLocaleString('id-ID')}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-bold ${
                            pay.Status === 'paid'
                              ? 'bg-[#1E293B] text-white'
                              : 'bg-[#FF5A36]/15 text-[#FF5A36]'
                          }`}
                        >
                          {pay.Status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SECTION 3: WORK DELIVERY */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <h3 className="text-sm font-bold text-[#1E293B]">
                  Work Delivery ({deliveries.length})
                </h3>
              </div>

              {/* Form Submit Work untuk Freelancer */}
              {project.Status === 'in_progress' && paidPayment && isAcceptedFreelancer && (
                <form
                  onSubmit={handleSubmitWork}
                  className="mt-4 space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8F7F4] p-4"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                        File Hasil Kerja
                      </label>
                      <input
                        type="file"
                        onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                        className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1E293B] file:mr-2 file:rounded-lg file:border-0 file:bg-[#1E293B] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                        Link / Nama File (Opsional)
                      </label>
                      <input
                        type="text"
                        value={fallbackFile}
                        onChange={(e) => setFallbackFile(e.target.value)}
                        placeholder="https://... atau final-deliverable.zip"
                        className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e84b29] disabled:opacity-60"
                  >
                    <FileUp className="h-3.5 w-3.5" />
                    {submitting ? 'Mengunggah...' : 'Submit Work'}
                  </button>
                </form>
              )}

              {/* Daftar Work Deliveries */}
              <div className="mt-4 space-y-2.5">
                {deliveries.length === 0 ? (
                  <p className="text-xs text-[#1E293B]/60">
                    Belum ada hasil kerja.
                  </p>
                ) : (
                  deliveries.map((del) => (
                    <div
                      key={del.ID_Delivery}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8F7F4]/70 p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-mono text-xs font-bold text-[#1E293B]">
                            {del.File}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              del.Status === 'approved'
                                ? 'bg-[#1E293B] text-white'
                                : del.Status === 'revision_requested'
                                  ? 'bg-[#FF5A36]/15 text-[#FF5A36]'
                                  : 'bg-[#FF5A36] text-white'
                            }`}
                          >
                            {del.Status}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#1E293B]/70">
                          Dikirim oleh {del.FreelancerUsername} •{' '}
                          {new Date(del.SubmissionDate).toLocaleString('id-ID')}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadDelivery(del.ID_Delivery)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#1E293B] hover:border-[#FF5A36]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Unduh / Tinjau
                        </button>

                        {canReviewAsClient && del.Status === 'submitted' && (
                          <>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() =>
                                handleDeliveryDecision(del.ID_Delivery, 'approved')
                              }
                              className="inline-flex items-center gap-1 rounded-xl bg-[#FF5A36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e84b29] disabled:opacity-60"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve Work
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() =>
                                handleDeliveryDecision(
                                  del.ID_Delivery,
                                  'revision_requested'
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#1E293B] hover:border-[#FF5A36]"
                            >
                              Revisi
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}
