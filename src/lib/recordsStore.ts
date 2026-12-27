import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

export interface SaveResult {
  savedTo: 'supabase' | 'demo-session';
  message: string;
}

/**
 * Persists a single record to the specified Supabase table when configured.
 * If Supabase is not configured (or if a table/permission error occurs),
 * returns an explicit status so the UI never pretends data was persisted.
 */
export async function saveOperationalRecord(
  table: string,
  row: Record<string, unknown>,
): Promise<SaveResult> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    return {
      savedTo: 'demo-session',
      message: 'Saved in current demo session only (Supabase not connected).',
    };
  }

  try {
    const { error } = await supabase.from(table).insert([row]);
    if (error) {
      return {
        savedTo: 'demo-session',
        message: `Kept in demo session only (Supabase insert failed: ${error.message}).`,
      };
    }
    return {
      savedTo: 'supabase',
      message: 'Record saved to Supabase database.',
    };
  } catch {
    return {
      savedTo: 'demo-session',
      message: 'Kept in demo session only (network error reaching Supabase).',
    };
  }
}

export async function fetchOperationalRecords<T>(
  table: string,
  orderColumn = 'created_at',
  limit = 100,
): Promise<{ rows: T[] | null; fromSupabase: boolean }> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    return { rows: null, fromSupabase: false };
  }
  try {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(orderColumn, { ascending: false })
      .limit(limit);
    if (error || !Array.isArray(data) || data.length === 0) {
      return { rows: null, fromSupabase: false };
    }
    return { rows: data as T[], fromSupabase: true };
  } catch {
    return { rows: null, fromSupabase: false };
  }
}

export const REQUIRED_SUPABASE_TABLES = [
  'profiles',
  'fuel_loss_logs',
  'inventory_readings',
  'daily_sales_history',
  'shift_records',
  'cash_reconciliations',
  'queue_observations',
  'maintenance_records',
  'fuel_quality_reports',
  'safety_inspections',
  'fire_extinguishers',
  'emergency_contacts',
] as const;

export async function verifySupabaseTables(): Promise<{
  configured: boolean;
  results: { table: string; ok: boolean; error?: string }[];
}> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    return {
      configured: false,
      results: REQUIRED_SUPABASE_TABLES.map((table) => ({
        table,
        ok: false,
        error: 'Supabase environment variables not configured.',
      })),
    };
  }

  const results = await Promise.all(
    REQUIRED_SUPABASE_TABLES.map(async (table) => {
      try {
        const { error } = await supabase.from(table).select('*', { head: true, count: 'exact' });
        if (error) {
          return { table, ok: false, error: error.message };
        }
        return { table, ok: true };
      } catch {
        return { table, ok: false, error: 'Network error querying table.' };
      }
    }),
  );

  return { configured: true, results };
}

export type SupabaseConnectionState =
  | 'unconfigured'
  | 'connected'
  | 'invalid-key'
  | 'missing-schema'
  | 'error';

export async function checkSupabaseConnection(): Promise<{
  state: SupabaseConnectionState;
  detail: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    return {
      state: 'unconfigured',
      detail: 'Demo Session Only',
    };
  }
  try {
    const { error } = await supabase
      .from('profiles')
      .select('id')
      .limit(1);
    if (!error) {
      return { state: 'connected', detail: 'Supabase Connected' };
    }
    const msg = (error.message ?? '').toLowerCase();
    const code = (error.code ?? '').toUpperCase();
    if (msg.includes('invalid api key') || msg.includes('no api key')) {
      return { state: 'invalid-key', detail: 'Invalid API Key' };
    }
    if (
      code === 'PGRST205' ||
      code === '42P01' ||
      msg.includes('does not exist') ||
      msg.includes('could not find the table')
    ) {
      return { state: 'missing-schema', detail: 'Run schema.sql' };
    }
    if (code === '42501' || msg.includes('permission denied')) {
      return { state: 'connected', detail: 'Supabase Connected (RLS)' };
    }
    return { state: 'error', detail: 'Connection Issue' };
  } catch {
    return { state: 'error', detail: 'Network Error' };
  }
}

export interface AiAnalysisResponse {
  analysis: string;
  model: string;
  analyzedAt: string;
  dataSource: string;
}

export async function fetchAiStatus(): Promise<{
  geminiConfigured: boolean;
  model: string;
}> {
  try {
    const response = await fetch('/api/ai/status');
    if (!response.ok) {
      return { geminiConfigured: false, model: 'gemini-helium' };
    }
    const json = (await response.json()) as {
      geminiConfigured?: boolean;
      model?: string;
    };
    return {
      geminiConfigured: Boolean(json.geminiConfigured),
      model: json.model ?? 'gemini-helium',
    };
  } catch {
    return { geminiConfigured: false, model: 'gemini-helium' };
  }
}

export async function requestAiAnalysis(params: {
  moduleId: string;
  question?: string;
  data: unknown;
  isDemoData: boolean;
}): Promise<{ ok: true; result: AiAnalysisResponse } | { ok: false; error: string }> {
  try {
    const response = await fetch('/api/ai/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const body = (await response.json()) as Partial<AiAnalysisResponse> & {
      error?: string;
    };
    if (!response.ok) {
      return {
        ok: false,
        error: body.error ?? 'Unable to run Gemini analysis right now.',
      };
    }
    if (!body.analysis) {
      return { ok: false, error: 'Gemini returned no analysis text.' };
    }
    return {
      ok: true,
      result: {
        analysis: body.analysis,
        model: body.model ?? 'gemini-helium',
        analyzedAt: body.analyzedAt ?? new Date().toISOString(),
        dataSource: body.dataSource ?? 'Sample demo data',
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Network error while contacting the AI analysis server.',
    };
  }
}
