-- ---------------------------------------------------------------------------
-- Migrasi: zona waktu operasional WITA (Asia/Makassar, UTC+08:00)
--
-- Nomor antrean harian dan tanggal_antrean harus mengikuti WITA, bukan WIB.
-- Jalankan di Supabase SQL editor setelah migrasi MVP.
-- ---------------------------------------------------------------------------

alter table public.transaksi
  alter column tanggal_antrean
  set default ((now() at time zone 'Asia/Makassar')::date);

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
  v_tanggal     date := (now() at time zone 'Asia/Makassar')::date;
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
