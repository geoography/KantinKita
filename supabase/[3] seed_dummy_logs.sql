-- ============================================================================
-- [3] Seed Data Dummy 16 Hari Sekolah (Barang Masuk & Sisa Stok)
-- Jalankan KETIGA setelah [2] seed_products.sql di Supabase SQL Editor
-- Tujuan: Membuka fitur Prediksi Restock (Fase 2) & mengisi Info Penjualan.
-- ============================================================================

do $$
declare
  v_dates text[] := array[
    '2026-11-13',
    '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20',
    '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27',
    '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'
  ];
  v_prod_ids text[];
  v_buys numeric[];
  v_sells numeric[];
  v_stocks integer[];
  v_count integer;
  v_d integer;
  v_i integer;
  v_opening integer;
  v_incoming integer;
  v_sold integer;
  v_remaining integer;
  v_base_sold integer;
  v_inc_json jsonb;
  v_eod_json jsonb;
begin
  update public.products
  set created_at = '2026-11-01T08:00:00Z'
  where is_active = true;

  delete from public.daily_logs;

  select
    array_agg(id order by name),
    array_agg(buy_price order by name),
    array_agg(sell_price order by name),
    array_agg(initial_stock order by name)
  into v_prod_ids, v_buys, v_sells, v_stocks
  from public.products
  where is_active = true;

  v_count := coalesce(array_length(v_prod_ids, 1), 0);
  if v_count = 0 then
    raise exception 'Belum ada produk aktif di tabel products.';
  end if;

  for v_d in 1..array_length(v_dates, 1) loop
    v_inc_json := '[]'::jsonb;
    v_eod_json := '[]'::jsonb;

    for v_i in 1..v_count loop
      v_opening := v_stocks[v_i];

      v_base_sold := case (v_i - 1) % 4
        when 0 then 12
        when 1 then 8
        when 2 then 6
        else 4
      end;

      v_sold := v_base_sold + ((v_d + v_i) % 3) - 1 + (case when v_d >= 12 then 2 else 0 end);
      if v_sold < 2 then v_sold := 2; end if;

      v_incoming := 0;
      if v_d = 1 then
        if v_opening < 30 then
          v_incoming := 48;
        end if;
      elsif v_d = 16 then
        if ((v_i - 1) % 4) = 3 then
          v_incoming := greatest(0, 75 + v_sold - v_opening);
        elsif ((v_i - 1) % 4) = 2 and (v_opening - v_sold) < 18 then
          v_incoming := 24;
        elsif v_opening < v_sold then
          v_incoming := v_sold - v_opening + 2;
        end if;
      else
        if (v_opening - v_sold) < 10 then
          v_incoming := 40;
        end if;
      end if;

      v_remaining := v_opening + v_incoming - v_sold;
      if v_remaining < 0 then
        v_incoming := v_incoming + abs(v_remaining);
        v_remaining := 0;
      end if;

      if v_d = 16 and ((v_i - 1) % 4) = 0 and v_remaining > 3 then
        v_sold := v_sold + (v_remaining - 2);
        v_remaining := 2;
      end if;

      if v_incoming > 0 then
        v_inc_json := v_inc_json || jsonb_build_array(
          jsonb_build_object(
            'product_id', v_prod_ids[v_i],
            'qty', v_incoming,
            'buy_price', v_buys[v_i],
            'seller_id', null
          )
        );
      end if;

      v_eod_json := v_eod_json || jsonb_build_array(
        jsonb_build_object(
          'product_id', v_prod_ids[v_i],
          'remaining_stock', v_remaining,
          'opening_stock', v_opening,
          'incoming_qty', v_incoming,
          'sold_qty', v_sold,
          'buy_price', v_buys[v_i],
          'sell_price', v_sells[v_i],
          'is_filled', true
        )
      );

      v_stocks[v_i] := v_remaining;
    end loop;

    insert into public.daily_logs (
      date, is_school_day, incoming, end_of_day_stock, created_at, updated_at
    ) values (
      v_dates[v_d], true, v_inc_json, v_eod_json, now(), now()
    );
  end loop;
end;
$$;
