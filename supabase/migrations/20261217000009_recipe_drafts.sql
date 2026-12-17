-- =============================================================================
-- 0009 RECIPE DRAFTS: discard a draft version (drafts have no history yet)
-- =============================================================================
create or replace function app.delete_recipe_draft(p_version_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v public.recipe_versions;
begin
  select * into v from public.recipe_versions where id = p_version_id for update;
  if v.id is null then raise exception 'Version not found'; end if;
  perform private.assert_member(v.business_id);
  if v.status <> 'draft' then
    raise exception 'Only draft versions can be deleted' using errcode = '42501';
  end if;
  if exists (select 1 from public.production_batches where recipe_version_id = v.id) then
    raise exception 'Version is referenced by production' using errcode = '42501';
  end if;
  delete from public.recipe_items where recipe_version_id = v.id;
  delete from public.recipe_versions where id = v.id;
  perform private.audit(v.business_id, 'recipe_version', v.id, 'delete_draft', jsonb_build_object('version_no', v.version_no));
end $$;
grant execute on function app.delete_recipe_draft(uuid) to authenticated;

-- Only one open draft per recipe keeps the editor simple and avoids confusion.
create unique index one_draft_per_recipe on public.recipe_versions (recipe_id) where status = 'draft';
