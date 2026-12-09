-- =============================================================================
-- Jajanan Fooddd — Skema MVP v0.1
-- Dibuat: 10 Desember 2026
-- Target : project Supabase yang sedang dipakai (cpppaextrhvjhrugnbua)
-- Jalankan: Supabase Dashboard → SQL Editor → New query → paste → Run
--
-- Catatan:
-- 1. Tabel lama (produk, transaksi, transaksi_item) TIDAK dihapus. Skrip ini
--    memindahkannya ke schema `legacy` supaya data demo tetap bisa dilihat.
-- 2. Skrip ini aman dijalankan sekali. Kalau dijalankan ulang, pembuatan tabel
--    dan seed dilewati; pemindahan tabel lama juga dilewati karena IF EXISTS.
-- 3. Aplikasi lama akan berhenti membaca tabel lama setelah skrip ini jalan.
--    Jalankan saat siap memasang kode MVP.
-- =============================================================================

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Arsipkan tabel lama ke schema `legacy`
-- ---------------------------------------------------------------------------
create schema if not exists legacy;

alter table if exists public.transaksi_item set schema legacy;
alter table if exists public.transaksi      set schema legacy;
alter table if exists public.produk         set schema legacy;

-- ---------------------------------------------------------------------------
-- 2. Katalog 3 lapis
-- ---------------------------------------------------------------------------
create table if not exists public.kategori_menu (
  id          uuid primary key default gen_random_uuid(),
  nama        text not null check (char_length(btrim(nama)) between 1 and 100),
  urutan      integer not null default 0,
  aktif       boolean not null default true,
  created_at  timestamptz not null default now(),
  constraint kategori_menu_nama_unik unique (nama)
);

create table if not exists public.varian_rasa (
  id          uuid primary key default gen_random_uuid(),
  kategori_id uuid not null references public.kategori_menu(id) on delete restrict,
  nama        text not null check (char_length(btrim(nama)) between 1 and 100),
  harga       numeric(12,0) not null check (harga >= 0 and harga <= 999999),
  aktif       boolean not null default true,
  created_at  timestamptz not null default now(),
  constraint varian_rasa_nama_unik unique (kategori_id, nama)
);

create table if not exists public.topping (
  id          uuid primary key default gen_random_uuid(),
  kategori_id uuid not null references public.kategori_menu(id) on delete restrict,
  nama        text not null check (char_length(btrim(nama)) between 1 and 100),
  harga       numeric(12,0) not null check (harga >= 0 and harga <= 999999),
  aktif       boolean not null default true,
  created_at  timestamptz not null default now(),
  constraint topping_nama_unik unique (kategori_id, nama)
);

-- ---------------------------------------------------------------------------
-- 3. Penomoran antrean harian (atomik)
-- ---------------------------------------------------------------------------
create table if not exists public.antrean_counter (
  tanggal date primary key,
  nomor   integer not null default 0 check (nomor >= 0)
);

-- ---------------------------------------------------------------------------
-- 4. Transaksi
-- ---------------------------------------------------------------------------
create table if not exists public.transaksi (
  id               uuid primary key default gen_random_uuid(),
  nomor_antrean    integer not null check (nomor_antrean > 0),
  tanggal_antrean  date not null default ((now() at time zone 'Asia/Jakarta')::date),
  sumber           text not null check (sumber in ('WALK_IN', 'ORDER_WA')),
  nama_pemesan     text check (nama_pemesan is null or char_length(nama_pemesan) between 1 and 50),
  status_bayar     text not null check (status_bayar in ('LUNAS', 'BELUM_BAYAR', 'DIBATALKAN')),
  metode_bayar     text check (metode_bayar in ('TUNAI', 'QRIS')),
  total            numeric(12,0) not null default 0 check (total >= 0),
  diterima         numeric(12,0) check (diterima is null or diterima >= 0),
  kembalian        numeric(12,0) check (kembalian is null or kembalian >= 0),
  status_dapur     text not null default 'DIPROSES' check (status_dapur in ('DIPROSES', 'SELESAI')),
  created_at       timestamptz not null default now(),
  paid_at          timestamptz,
  selesai_at       timestamptz,
  created_by       text not null default 'kasir' check (created_by in ('admin', 'kasir')),
  shift_dibuat_id  uuid,
  shift_dibayar_id uuid,
  voided_by        text check (voided_by in ('admin', 'kasir')),
  voided_at        timestamptz,
  void_reason      text check (void_reason is null or char_length(void_reason) <= 250),
  constraint transaksi_antrean_unik unique (tanggal_antrean, nomor_antrean),
  constraint transaksi_lunas_lengkap check (
    status_bayar <> 'LUNAS' or (metode_bayar is not null and paid_at is not null)
  ),
  constraint transaksi_belum_bayar_tanpa_paid_at check (
    status_bayar <> 'BELUM_BAYAR' or paid_at is null
  )
);

create index if not exists idx_trx_created     on public.transaksi (created_at desc);
create index if not exists idx_trx_paid        on public.transaksi (paid_at);
create index if not exists idx_trx_dapur       on public.transaksi (status_dapur) where status_bayar <> 'DIBATALKAN';
create index if not exists idx_trx_tanggal     on public.transaksi (tanggal_antrean, nomor_antrean);

-- ---------------------------------------------------------------------------
-- 5. Item & topping (snapshot nama/harga)
-- ---------------------------------------------------------------------------
create table if not exists public.transaksi_item (
  id             uuid primary key default gen_random_uuid(),
  transaksi_id   uuid not null references public.transaksi(id) on delete cascade,
  varian_id      uuid references public.varian_rasa(id) on delete set null,
  nama_kategori  text not null,
  nama_varian    text not null,
  harga_varian   numeric(12,0) not null check (harga_varian >= 0),
  qty            integer not null check (qty > 0),
  catatan        text check (catatan is null or char_length(catatan) <= 100),
  subtotal       numeric(12,0) not null check (subtotal >= 0)
);

create index if not exists idx_item_transaksi on public.transaksi_item (transaksi_id);

create table if not exists public.transaksi_item_topping (
  id           uuid primary key default gen_random_uuid(),
  item_id      uuid not null references public.transaksi_item(id) on delete cascade,
  topping_id   uuid references public.topping(id) on delete set null,
  nama_topping text not null,
  harga        numeric(12,0) not null check (harga >= 0)
);

create index if not exists idx_item_topping_item on public.transaksi_item_topping (item_id);

-- ---------------------------------------------------------------------------
-- 6. RLS: hanya service_role (server) yang boleh akses, tanpa policy
-- ---------------------------------------------------------------------------
alter table public.kategori_menu         enable row level security;
alter table public.varian_rasa           enable row level security;
alter table public.topping               enable row level security;
alter table public.antrean_counter       enable row level security;
alter table public.transaksi             enable row level security;
alter table public.transaksi_item        enable row level security;
alter table public.transaksi_item_topping enable row level security;

-- ---------------------------------------------------------------------------
-- 7. RPC: buat transaksi (validasi + harga + nomor antrean, atomik)
--
-- p_items contoh:
-- [{"varian_id":"...","qty":2,"catatan":"tanpa oreo","toppings":["...","..."]}]
-- ---------------------------------------------------------------------------
create or replace function public.buat_transaksi(
  p_items        jsonb,
  p_sumber       text,
  p_nama_pemesan text,
  p_status_bayar text,
  p_metode       text,
  p_diterima     numeric,
  p_created_by   text
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_id          uuid;
  v_item_id     uuid;
  v_item        jsonb;
  v_top         text;
  v_varian      varian_rasa%rowtype;
  v_qty         integer;
  v_catatan     text;
  v_total       numeric := 0;
  v_subtotal    numeric;
  v_harga_top   numeric;
  v_jml_top     integer;
  v_top_valid   integer;
  v_nomor       integer;
  v_tanggal     date := (now() at time zone 'Asia/Jakarta')::date;
  v_nama        text := nullif(btrim(coalesce(p_nama_pemesan, '')), '');
  v_kembalian   numeric;
  v_paid_at     timestamptz;
begin
  if p_sumber not in ('WALK_IN', 'ORDER_WA') then
    raise exception 'Sumber pesanan tidak valid';
  end if;
  if p_status_bayar not in ('LUNAS', 'BELUM_BAYAR') then
    raise exception 'Status bayar tidak valid';
  end if;
  if p_status_bayar = 'BELUM_BAYAR' and p_sumber <> 'ORDER_WA' then
    raise exception 'Hanya Order WA yang boleh belum bayar';
  end if;
  if p_status_bayar = 'LUNAS' and p_metode not in ('TUNAI', 'QRIS') then
    raise exception 'Metode bayar tidak valid';
  end if;
  if p_sumber = 'ORDER_WA' and v_nama is null then
    raise exception 'Nama pemesan wajib diisi untuk Order WA';
  end if;
  if v_nama is not null and char_length(v_nama) > 50 then
    raise exception 'Nama pemesan maksimal 50 karakter';
  end if;
  if p_created_by not in ('admin', 'kasir') then
    raise exception 'Pembuat transaksi tidak valid';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang kosong';
  end if;

  -- Nomor antrean harian, aman untuk request bersamaan.
  insert into antrean_counter (tanggal, nomor)
  values (v_tanggal, 1)
  on conflict (tanggal) do update set nomor = antrean_counter.nomor + 1
  returning nomor into v_nomor;

  v_paid_at := case when p_status_bayar = 'LUNAS' then now() else null end;

  insert into transaksi (
    nomor_antrean, tanggal_antrean, sumber, nama_pemesan, status_bayar,
    metode_bayar, status_dapur, paid_at, created_by
  ) values (
    v_nomor, v_tanggal, p_sumber, v_nama, p_status_bayar,
    case when p_status_bayar = 'LUNAS' then p_metode else null end,
    'DIPROSES', v_paid_at, p_created_by
  ) returning id into v_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := coalesce((v_item->>'qty')::integer, 0);
    if v_qty < 1 then
      raise exception 'Jumlah item tidak valid';
    end if;

    v_catatan := nullif(btrim(coalesce(v_item->>'catatan', '')), '');
    if v_catatan is not null and char_length(v_catatan) > 100 then
      raise exception 'Catatan item maksimal 100 karakter';
    end if;

    select * into v_varian
    from varian_rasa
    where id = (v_item->>'varian_id')::uuid and aktif;

    if not found then
      raise exception 'Varian tidak ditemukan atau sedang habis';
    end if;

    v_subtotal := v_varian.harga * v_qty;

    if v_item ? 'toppings' and jsonb_typeof(v_item->'toppings') = 'array' then
      select count(*) into v_jml_top
      from jsonb_array_elements_text(v_item->'toppings');

      select count(distinct t.id) into v_top_valid
      from jsonb_array_elements_text(v_item->'toppings') as x(tid)
      join topping t
        on t.id = x.tid::uuid
       and t.kategori_id = v_varian.kategori_id
       and t.aktif;

      if v_top_valid <> v_jml_top then
        raise exception 'Topping tidak valid untuk kategori ini';
      end if;
    else
      v_jml_top := 0;
    end if;

    insert into transaksi_item (
      transaksi_id, varian_id, nama_kategori, nama_varian,
      harga_varian, qty, catatan, subtotal
    )
    select v_id, v_varian.id, k.nama, v_varian.nama,
           v_varian.harga, v_qty, v_catatan, v_subtotal
    from kategori_menu k
    where k.id = v_varian.kategori_id
    returning id into v_item_id;

    if v_jml_top > 0 then
      for v_top in
        select tid from jsonb_array_elements_text(v_item->'toppings') as x(tid)
      loop
        select harga into v_harga_top
        from topping
        where id = v_top::uuid;

        insert into transaksi_item_topping (item_id, topping_id, nama_topping, harga)
        select v_item_id, t.id, t.nama, t.harga
        from topping t
        where t.id = v_top::uuid;

        v_subtotal := v_subtotal + (v_harga_top * v_qty);
      end loop;

      update transaksi_item set subtotal = v_subtotal where id = v_item_id;
    end if;

    v_total := v_total + v_subtotal;
  end loop;

  if v_total <= 0 then
    raise exception 'Total transaksi tidak valid';
  end if;

  if p_status_bayar = 'LUNAS' and p_metode = 'TUNAI' then
    if p_diterima is null or p_diterima < v_total then
      raise exception 'Uang diterima kurang dari total';
    end if;
    v_kembalian := p_diterima - v_total;
  else
    v_kembalian := null;
  end if;

  update transaksi
  set total = v_total,
      diterima = case
        when p_status_bayar = 'LUNAS' and p_metode = 'TUNAI' then p_diterima
        else null
      end,
      kembalian = v_kembalian
  where id = v_id;

  return jsonb_build_object(
    'id', v_id,
    'nomor_antrean', v_nomor,
    'total', v_total,
    'kembalian', v_kembalian,
    'status_bayar', p_status_bayar,
    'paid_at', v_paid_at
  );
end;
$$;

revoke execute on function public.buat_transaksi(jsonb, text, text, text, text, numeric, text)
  from public, anon, authenticated;
grant execute on function public.buat_transaksi(jsonb, text, text, text, text, numeric, text)
  to service_role;

-- ---------------------------------------------------------------------------
-- 8. RPC: bayar open bill (idempotent)
-- ---------------------------------------------------------------------------
create or replace function public.bayar_transaksi(
  p_id       uuid,
  p_metode   text,
  p_diterima numeric
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_trx       transaksi%rowtype;
  v_kembalian numeric;
  v_paid_at   timestamptz := now();
begin
  if p_metode not in ('TUNAI', 'QRIS') then
    raise exception 'Metode bayar tidak valid';
  end if;

  select * into v_trx from transaksi where id = p_id for update;

  if not found then
    raise exception 'Transaksi tidak ditemukan';
  end if;

  if v_trx.status_bayar = 'LUNAS' then
    return jsonb_build_object(
      'id', v_trx.id,
      'total', v_trx.total,
      'kembalian', v_trx.kembalian,
      'status_bayar', v_trx.status_bayar,
      'paid_at', v_trx.paid_at
    );
  end if;

  if v_trx.status_bayar <> 'BELUM_BAYAR' then
    raise exception 'Transaksi tidak dapat dibayar';
  end if;

  if p_metode = 'TUNAI' then
    if p_diterima is null or p_diterima < v_trx.total then
      raise exception 'Uang diterima kurang dari total';
    end if;
    v_kembalian := p_diterima - v_trx.total;
  else
    v_kembalian := null;
  end if;

  update transaksi
  set status_bayar = 'LUNAS',
      metode_bayar = p_metode,
      paid_at = v_paid_at,
      diterima = case when p_metode = 'TUNAI' then p_diterima else null end,
      kembalian = v_kembalian
  where id = p_id;

  return jsonb_build_object(
    'id', p_id,
    'total', v_trx.total,
    'kembalian', v_kembalian,
    'status_bayar', 'LUNAS',
    'paid_at', v_paid_at
  );
end;
$$;

revoke execute on function public.bayar_transaksi(uuid, text, numeric)
  from public, anon, authenticated;
grant execute on function public.bayar_transaksi(uuid, text, numeric)
  to service_role;

-- ---------------------------------------------------------------------------
-- 9. RPC: batalkan order BELUM_BAYAR
-- ---------------------------------------------------------------------------
create or replace function public.batalkan_transaksi(
  p_id     uuid,
  p_alasan text
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_trx    transaksi%rowtype;
  v_alasan text := nullif(btrim(coalesce(p_alasan, '')), '');
begin
  if v_alasan is not null and char_length(v_alasan) > 250 then
    raise exception 'Alasan maksimal 250 karakter';
  end if;

  select * into v_trx from transaksi where id = p_id for update;

  if not found then
    raise exception 'Transaksi tidak ditemukan';
  end if;
  if v_trx.status_bayar <> 'BELUM_BAYAR' then
    raise exception 'Hanya transaksi belum bayar yang dapat dibatalkan';
  end if;

  update transaksi
  set status_bayar = 'DIBATALKAN',
      voided_at = now(),
      void_reason = v_alasan
  where id = p_id;

  return jsonb_build_object('id', p_id, 'status_bayar', 'DIBATALKAN');
end;
$$;

revoke execute on function public.batalkan_transaksi(uuid, text)
  from public, anon, authenticated;
grant execute on function public.batalkan_transaksi(uuid, text)
  to service_role;

-- ---------------------------------------------------------------------------
-- 10. RPC: tandai pesanan selesai
-- ---------------------------------------------------------------------------
create or replace function public.selesaikan_transaksi(p_id uuid)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_trx transaksi%rowtype;
begin
  select * into v_trx from transaksi where id = p_id for update;

  if not found then
    raise exception 'Transaksi tidak ditemukan';
  end if;
  if v_trx.status_bayar = 'DIBATALKAN' then
    raise exception 'Transaksi yang dibatalkan tidak dapat diselesaikan';
  end if;

  if v_trx.status_dapur = 'DIPROSES' then
    update transaksi
    set status_dapur = 'SELESAI', selesai_at = now()
    where id = p_id;
  end if;

  return jsonb_build_object('id', p_id, 'status_dapur', 'SELESAI');
end;
$$;

revoke execute on function public.selesaikan_transaksi(uuid)
  from public, anon, authenticated;
grant execute on function public.selesaikan_transaksi(uuid)
  to service_role;

-- ---------------------------------------------------------------------------
-- 11. Seed menu
-- ---------------------------------------------------------------------------
insert into public.kategori_menu (nama, urutan) values
  ('Pisang Kembung', 1),
  ('Piscok Lumer',   2),
  ('Pisang Pasir',   3),
  ('Risol',          4),
  ('Es Teh',         5)
on conflict (nama) do nothing;

-- Pisang Kembung
insert into public.varian_rasa (kategori_id, nama, harga)
select k.id, v.nama, v.harga
from public.kategori_menu k,
     (values
       ('Original', 10000),
       ('Cokelat + Keju', 10000),
       ('Tiramisu', 10000),
       ('Kappucino', 10000),
       ('Strawberry', 10000),
       ('Taro', 10000),
       ('Greentie', 10000),
       ('Double Layer Cokelat + Keju', 15000)
     ) as v(nama, harga)
where k.nama = 'Pisang Kembung'
on conflict (kategori_id, nama) do nothing;

insert into public.topping (kategori_id, nama, harga)
select k.id, t.nama, t.harga
from public.kategori_menu k,
     (values
       ('Keju', 0),
       ('Oreo', 2000),
       ('Palm Sugar', 2000),
       ('Cokelat Batang Parut', 5000)
     ) as t(nama, harga)
where k.nama = 'Pisang Kembung'
on conflict (kategori_id, nama) do nothing;

-- Piscok Lumer
insert into public.varian_rasa (kategori_id, nama, harga)
select k.id, v.nama, v.harga
from public.kategori_menu k,
     (values
       ('Cokelat', 10000),
       ('Tiramisu', 10000),
       ('Kappucino', 10000),
       ('Strawberry', 10000),
       ('Taro', 10000),
       ('Greentie', 10000)
     ) as v(nama, harga)
where k.nama = 'Piscok Lumer'
on conflict (kategori_id, nama) do nothing;

insert into public.topping (kategori_id, nama, harga)
select k.id, t.nama, t.harga
from public.kategori_menu k,
     (values
       ('Keju', 2000),
       ('Oreo', 2000),
       ('Palm Sugar', 2000),
       ('Cokelat Batang Parut', 5000)
     ) as t(nama, harga)
where k.nama = 'Piscok Lumer'
on conflict (kategori_id, nama) do nothing;

-- Pisang Pasir
insert into public.varian_rasa (kategori_id, nama, harga)
select k.id, v.nama, v.harga
from public.kategori_menu k,
     (values
       ('Tiramisu', 10000),
       ('Kappucino', 10000),
       ('Strawberry', 10000),
       ('Taro', 10000),
       ('Greentie', 12000),
       ('Cokelat + Keju', 15000)
     ) as v(nama, harga)
where k.nama = 'Pisang Pasir'
on conflict (kategori_id, nama) do nothing;

insert into public.topping (kategori_id, nama, harga)
select k.id, t.nama, t.harga
from public.kategori_menu k,
     (values
       ('Meses', 2000),
       ('Oreo', 2000),
       ('Palm Sugar', 2000),
       ('Cokelat Batang Parut', 5000)
     ) as t(nama, harga)
where k.nama = 'Pisang Pasir'
on conflict (kategori_id, nama) do nothing;

-- Risol (tanpa topping)
insert into public.varian_rasa (kategori_id, nama, harga)
select k.id, v.nama, v.harga
from public.kategori_menu k,
     (values
       ('Mayo', 5000),
       ('Spicy', 5000),
       ('Ayam Suwir', 5000),
       ('Cokelat', 5000),
       ('Matcha', 5000)
     ) as v(nama, harga)
where k.nama = 'Risol'
on conflict (kategori_id, nama) do nothing;

-- Es Teh (tanpa topping)
insert into public.varian_rasa (kategori_id, nama, harga)
select k.id, 'Es Teh', 5000
from public.kategori_menu k
where k.nama = 'Es Teh'
on conflict (kategori_id, nama) do nothing;

commit;

-- =============================================================================
-- Verifikasi setelah run:
--   select nama, urutan from public.kategori_menu order by urutan;
--   select k.nama, count(v.id) from public.kategori_menu k
--     left join public.varian_rasa v on v.kategori_id = k.id group by k.nama;
--   select public.buat_transaksi(...) -- uji dari aplikasi, bukan SQL Editor.
-- =============================================================================
