import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { requireSupabaseEnv } from './env';

/**
 * Membuat Supabase client untuk komponen browser ('use client').
 */
export function createSupabaseBrowserClient(): SupabaseClient<Database> {
  const { url, publishableKey } = requireSupabaseEnv();
  return createBrowserClient<Database>(url, publishableKey) as unknown as SupabaseClient<Database>;
}
