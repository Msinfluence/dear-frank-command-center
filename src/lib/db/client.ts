// Supabase client factory
// Uses service role on server, anon key on client
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function requireEnv(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing env var: ${name}`);
  return value;
}

let _server: SupabaseClient | null = null;
let _browser: SupabaseClient | null = null;

/** Server-side client with service role. Use in API routes, cron, server actions. */
export function getServerClient(): SupabaseClient {
  if (_server) return _server;
  _server = createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL", url),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY", serviceKey),
    { auth: { persistSession: false } }
  );
  return _server;
}

/** Browser client with anon key. Use in client components. */
export function getBrowserClient(): SupabaseClient {
  if (_browser) return _browser;
  _browser = createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL", url),
    requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", anonKey)
  );
  return _browser;
}
