import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let klien: SupabaseClient | null = null;

/** Klien service_role; hanya boleh diimpor dari kode server. */
export function db(): SupabaseClient {
  if (!klien) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_KEY;
    if (!url || !key) {
      throw new Error("SUPABASE_URL atau SUPABASE_SERVICE_KEY belum diset");
    }
    klien = createClient(url, key, { auth: { persistSession: false } });
  }
  return klien;
}
