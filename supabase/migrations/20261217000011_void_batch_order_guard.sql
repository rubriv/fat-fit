-- =============================================================================
-- 0011 VOID ADVANCE BATCH + ORDER HEADER GUARD
-- =============================================================================

-- Void an advance batch that was recorded by mistake. Only possible while none
-- of its units have left finished-goods stock; ingredients go back (reversal
-- movements) and the batch's production_in is reversed. Nothing is deleted.
create or replace function app.void_batch(p_batch uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare b public.production_batches; remaining numeric; m public.finished_goods_movements;
begin
  select * into b from public.production_batches where id = p_batch for update;
  if b.id is null then raise exception 'Batch not found'; end if;
  perform private.assert_member(b.business_id);
  if b.status = 'voided' then return; end if;                               -- idempotent
  if length(trim(coalesce(p_reason, ''))) = 0 then raise exception 'A reason is required'; end if;
  if b.mode <> 'advance' then
    raise exception 'Order batches are undone by cancelling the order' using errcode = '42501';
  end if;
  perform 1 from public.products where id = b.product_id for update;       -- serialize with take_finished_goods
  select coalesce(sum(quantity), 0) into remaining from public.finished_goods_movements where batch_id = b.id;
  if remaining <> b.produced_qty then
    raise exception 'Units of this batch were already used' using errcode = '42501', hint = 'BATCH_ALREADY_USED';
  end if;

  perform private.reverse_movements(b.business_id, 'production_batch', b.id, 'production_batch',
                                    'Batch #' || b.batch_number || ' voided: ' || p_reason);
  for m in select * from public.finished_goods_movements
           where batch_id = b.id and movement_type = 'production_in'
             and not exists (select 1 from public.finished_goods_movements r where r.reverses_movement_id = finished_goods_movements.id)
  loop
    insert into public.finished_goods_movements (business_id, product_id, batch_id, movement_type, quantity, unit_cost, reason, reverses_movement_id)
    values (b.business_id, b.product_id, b.id, 'reversal', -m.quantity, m.unit_cost, p_reason, m.id);
  end loop;
  update public.production_batches set status = 'voided', voided_at = now(), void_reason = p_reason where id = b.id;
  perform private.audit(b.business_id, 'production_batch', b.id, 'void', jsonb_build_object('reason', p_reason));
end $$;
grant execute on function app.void_batch(uuid, text) to authenticated;

-- Once an order leaves 'pending', clients may only change notes and the
-- delivery date; customer and discount are part of what was produced/charged.
create or replace function private.order_header_guard()
returns trigger language plpgsql as $$
begin
  if private.is_client() and old.status <> 'pending'
     and (new.customer_id is distinct from old.customer_id or new.discount is distinct from old.discount) then
    raise exception 'Order is %; customer and discount can no longer change', old.status using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trg_orders_header_guard before update on public.orders
  for each row execute function private.order_header_guard();
