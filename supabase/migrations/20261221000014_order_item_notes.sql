-- A short note per order line (e.g. "sin nuez", "con moño rojo").
-- Additive: existing lines keep notes = null.

alter table public.order_items add column notes text;
alter table public.order_items add constraint order_items_notes_len
  check (notes is null or char_length(notes) between 1 and 300);

-- Clients write only whitelisted columns (see 0006); notes joins the list.
grant insert (notes) on public.order_items to authenticated;
grant update (notes) on public.order_items to authenticated;
