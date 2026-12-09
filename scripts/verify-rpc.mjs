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

async function expectError(label, call, needle) {
  const { error } = await call;
  if (!error) {
    console.error(`FAIL ${label}: panggilan tidak error`);
    return false;
  }
  if (!error.message.includes(needle)) {
    console.error(`FAIL ${label}: error "${error.message}" tidak memuat "${needle}"`);
    return false;
  }
  console.log(`OK ${label}`);
  return true;
}

async function kategoriId(nama) {
  const { data, error } = await db
    .from("kategori_menu")
    .select("id")
    .eq("nama", nama)
    .single();
  if (error) throw new Error(`kategori ${nama}: ${error.message}`);
  return data.id;
}

let failed = false;

const risolId = await kategoriId("Risol");
const pisangId = await kategoriId("Pisang Kembung");

const risolVarian = await db
  .from("varian_rasa")
  .select("id")
  .eq("kategori_id", risolId)
  .limit(1)
  .single();
const pisangVarian = await db
  .from("varian_rasa")
  .select("id")
  .eq("kategori_id", pisangId)
  .limit(1)
  .single();
const pisangTopping = await db
  .from("topping")
  .select("id")
  .eq("kategori_id", pisangId)
  .limit(1)
  .single();

if (risolVarian.error || pisangVarian.error || pisangTopping.error) {
  console.error(
    `FAIL data seed: ${risolVarian.error?.message ?? pisangVarian.error?.message ?? pisangTopping.error?.message}`,
  );
  process.exit(1);
}

const dasar = {
  p_sumber: "WALK_IN",
  p_nama_pemesan: null,
  p_status_bayar: "LUNAS",
  p_metode: "TUNAI",
  p_diterima: 50000,
  p_created_by: "kasir",
};

failed =
  !(await expectError(
    "keranjang kosong",
    db.rpc("buat_transaksi", { ...dasar, p_items: [] }),
    "Keranjang kosong",
  )) || failed;

failed =
  !(await expectError(
    "topping lintas kategori",
    db.rpc("buat_transaksi", {
      ...dasar,
      p_items: [
        {
          varian_id: risolVarian.data.id,
          qty: 1,
          toppings: [pisangTopping.data.id],
        },
      ],
    }),
    "Topping tidak valid",
  )) || failed;

failed =
  !(await expectError(
    "walk-in belum bayar",
    db.rpc("buat_transaksi", {
      ...dasar,
      p_status_bayar: "BELUM_BAYAR",
      p_metode: null,
      p_diterima: null,
      p_items: [{ varian_id: pisangVarian.data.id, qty: 1, toppings: [] }],
    }),
    "Hanya Order WA yang boleh belum bayar",
  )) || failed;

process.exitCode = failed ? 1 : 0;
