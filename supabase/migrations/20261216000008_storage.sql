-- =============================================================================
-- 0008 STORAGE: private buckets, tenant folder = first path segment
-- =============================================================================
-- Object names are "{business_id}/{entity}/{uuid}.{ext}". Policies only allow a
-- member of {business_id} to read/write inside that folder. All buckets are
-- private; the app serves images through short-lived signed URLs.
-- Size and MIME limits are enforced by the bucket config AND server-side.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-images', 'product-images', false, 5242880,  array['image/jpeg','image/png','image/webp']),
  ('receipts',       'receipts',       false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf']),
  ('invoices',       'invoices',       false, 10485760, array['application/pdf','application/xml','text/xml'])
on conflict (id) do nothing;

create or replace function private.storage_business_id(object_name text)
returns uuid language plpgsql immutable as $$
begin
  return split_part(object_name, '/', 1)::uuid;
exception when others then
  return null;
end $$;
grant execute on function private.storage_business_id(text) to authenticated;

create policy tenant_objects_select on storage.objects for select to authenticated
  using (bucket_id in ('product-images','receipts','invoices')
         and private.is_member(private.storage_business_id(name)));
create policy tenant_objects_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('product-images','receipts','invoices')
              and private.is_member(private.storage_business_id(name)));
create policy tenant_objects_update on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and private.is_member(private.storage_business_id(name)))
  with check (bucket_id = 'product-images' and private.is_member(private.storage_business_id(name)));
-- Receipts and invoice files are never overwritten or deleted by clients.
create policy tenant_objects_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and private.has_role(private.storage_business_id(name), '{owner,admin}'));
