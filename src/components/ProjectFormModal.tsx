'use client';

import { useState } from 'react';
import { Briefcase, Sparkles, X } from 'lucide-react';
import type { ProjectStatus } from '@/types/database';
import type { ProjectWithOwner } from '@/types/marketplace';

interface ProjectFormModalProps {
  editingProject: ProjectWithOwner | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function ProjectFormModal({
  editingProject,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const [title, setTitle] = useState(editingProject?.Title ?? '');
  const [desc, setDesc] = useState(editingProject?.Desc ?? '');
  const [budget, setBudget] = useState(
    editingProject ? String(editingProject.Budget) : '4500000'
  );
  const [deadline, setDeadline] = useState(editingProject?.Deadline ?? '2027-03-15');
  const [status, setStatus] = useState<ProjectStatus>(editingProject?.Status ?? 'open');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function fillDemoProject() {
    setTitle('Pembuatan Dashboard Analitik Penjualan Toko Online');
    setDesc(
      'Membangun dashboard web interaktif dengan filter tanggal, grafik omzet harian, ekspor CSV, dan integrasi API Supabase.'
    );
    setBudget('6500000');
    setDeadline('2027-03-30');
    setStatus('open');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint = editingProject
        ? `/api/projects/${editingProject.ID_Project}`
        : '/api/projects';
      const method = editingProject ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Title: title,
          Desc: desc,
          Budget: Number(budget),
          Deadline: deadline,
          Status: status,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Gagal menyimpan proyek.');
        return;
      }

      onSaved(
        editingProject
          ? `Proyek "${title}" berhasil diperbarui.`
          : `Proyek "${title}" berhasil diposting.`
      );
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
            <Briefcase className="h-5 w-5 text-[#FF5A36]" />
            <h2 className="text-lg font-bold text-[#1E293B]">
              {editingProject ? 'Edit Project' : 'Post Project Baru'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#1E293B] hover:bg-[#F8F7F4]"
            aria-label="Tutup modal proyek"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!editingProject && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={fillDemoProject}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8F7F4] px-3 py-1.5 text-xs font-semibold text-[#1E293B] hover:border-[#FF5A36]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FF5A36]" />
              Isi Contoh Data Proyek
            </button>
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-xl border border-[#FF5A36] bg-[#FF5A36]/10 px-4 py-3 text-sm text-[#1E293B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
              Title *
            </label>
            <input
              type="text"
              required
              minLength={4}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Aplikasi Web Inventory Gudang"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
              Desc (Deskripsi Proyek) *
            </label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Jelaskan kebutuhan fitur, teknologi, dan output yang diharapkan..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                Budget (IDR) *
              </label>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                Deadline *
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E293B]">
                Status *
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1E293B] focus:border-[#FF5A36] focus:outline-none"
              >
                <option value="open">open</option>
                <option value="in_progress">in_progress</option>
                <option value="completed">completed</option>
                <option value="cancelled">cancelled</option>
              </select>
            </div>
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
              {loading
                ? 'Menyimpan...'
                : editingProject
                  ? 'Simpan Perubahan'
                  : 'Posting Proyek'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
