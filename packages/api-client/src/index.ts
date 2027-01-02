import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function createAsnawiyyahClient(config: SupabaseConfig): SupabaseClient {
  return createClient(config.url, config.anonKey);
}

export interface ApiRequestOptions extends RequestInit {
  baseUrl?: string;
  token?: string | null;
}

export interface ApiResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiResult<T>> {
  const { baseUrl = '', token, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);

  if (!reqHeaders.has('Content-Type') && !(rest.body instanceof FormData)) {
    reqHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    reqHeaders.set('Authorization', `Bearer ${token}`);
  }

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...rest,
      headers: reqHeaders,
    });
    const json = (await res.json().catch(() => ({}))) as ApiResult<T>;
    if (!res.ok) {
      return {
        success: false,
        error: json.error || json.message || `HTTP ${res.status}`,
      };
    }
    return {
      success: json.success ?? true,
      data: json.data ?? (json as unknown as T),
      message: json.message,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}
