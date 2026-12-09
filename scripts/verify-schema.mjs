import { createClient } from "@supabase/supabase-js";

for (const file of [".env", ".env.local"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // file tidak ada; lanjut
  }
}

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;

if (!url || !key) {
  console.error("FAIL SUPABASE_URL / SUPABASE_SERVICE_KEY belum diset");
  process.exit(1);
}

const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const tables = [
  "kategori_menu",
  "varian_rasa",
  "topping",
  "antrean_counter",
  "transaksi",
  "transaksi_item",
  "transaksi_item_topping",
];

const expected = {
  kategori_menu: 5,
  varian_rasa: 26,
  topping: 12,
};

const counts = {};
let failed = false;

// Jangan pakai head:true — PostgREST membalas 204 untuk tabel yang tidak ada.
for (const table of tables) {
  const { count, error } = await db.from(table).select("*", { count: "exact" }).limit(1);
  if (error) {
    console.error(`FAIL ${table}: ${error.message}`);
    failed = true;
    continue;
  }
  console.log(`OK ${table}`);
  counts[table] = count ?? 0;
}

for (const [table, want] of Object.entries(expected)) {
  const got = counts[table];
  if (got === undefined) continue;
  if (got !== want) {
    console.error(`FAIL ${table}=${got} (harus ${want})`);
    failed = true;
  }
}

if (!failed) {
  console.log(
    `OK kategori=${counts.kategori_menu} varian=${counts.varian_rasa} topping=${counts.topping}`,
  );
}

process.exitCode = failed ? 1 : 0;
