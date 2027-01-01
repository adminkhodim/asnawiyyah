import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function createAsnawiyyahClient(config: SupabaseConfig): SupabaseClient {
  return createClient(config.url, config.anonKey);
}
