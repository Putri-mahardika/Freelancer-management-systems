export interface SupabaseEnvConfig {
  url: string;
  publishableKey: string;
  deliveriesBucket: string;
}

function isValidSupabaseUrl(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    (trimmed.startsWith('https://') || trimmed.startsWith('http://')) &&
    !trimmed.includes('your-project-ref')
  );
}

/**
 * Mengambil konfigurasi Supabase dari environment variable.
 * Mengembalikan null jika URL atau Publishable Key belum diisi dengan benar.
 */
export function getSupabaseEnv(): SupabaseEnvConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const deliveriesBucket =
    process.env.NEXT_PUBLIC_SUPABASE_DELIVERIES_BUCKET?.trim() || 'work-deliveries';

  if (!isValidSupabaseUrl(url) || !publishableKey || publishableKey.includes('your_key_here')) {
    return null;
  }

  return {
    url: url.trim(),
    publishableKey,
    deliveriesBucket,
  };
}

/**
 * Mengambil konfigurasi Supabase wajib; melempar error deskriptif jika belum lengkap.
 */
export function requireSupabaseEnv(): SupabaseEnvConfig {
  const config = getSupabaseEnv();
  if (!config) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap. Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY sudah diisi di .env.local.'
    );
  }
  return config;
}
