export interface FormattedDbError {
  message: string;
  isPermissionError: boolean;
  status: number;
}

export function formatSupabaseError(
  error: { message?: string; code?: string } | null | undefined,
  fallback = 'Terjadi kesalahan saat mengakses database.'
): FormattedDbError {
  const raw = error?.message || fallback;
  const lower = raw.toLowerCase();

  if (
    lower.includes('permission denied') ||
    lower.includes('row-level security') ||
    error?.code === '42501'
  ) {
    return {
      message:
        'Akses tabel/storage ditolak oleh Supabase (RLS / permission denied). Pastikan skrip supabase/04_phase2_permissions.sql dan supabase/05_phase3_permissions.sql sudah dijalankan di Supabase SQL Editor.',
      isPermissionError: true,
      status: 403,
    };
  }

  if (lower.includes('duplicate key') || error?.code === '23505') {
    return {
      message: 'Data duplikat terdeteksi (Username atau Email sudah terdaftar).',
      isPermissionError: false,
      status: 409,
    };
  }

  return {
    message: raw,
    isPermissionError: false,
    status: 400,
  };
}
