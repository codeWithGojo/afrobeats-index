-- APPLIED to the Afri Index project on 22 December 2026. Requires database/my_index.sql.
-- 1. Owners can currently set their own template's "copies" count, which orders the public template list.
-- 2. Signed-out visitors can read the user_id behind a public template.
-- 3. my_index_default_metric has no fixed search_path.
begin;

revoke insert,update on public.index_sets from authenticated;
grant insert(user_id,name,metrics,pool),update(user_id,name,metrics,pool,is_template) on public.index_sets to authenticated;

revoke select on public.index_sets from anon;
grant select(id,name,metrics,pool,copies,is_template) on public.index_sets to anon;

alter function public.my_index_default_metric(text) set search_path='';

commit;

-- Known limit: signed-in users can still read the user_id of a public template, because my-index.js reads
-- its own rows with select('*'). Closing that needs a narrower client query first.
-- Rollback: grant insert,update on public.index_sets to authenticated; grant select on public.index_sets to anon;
--           alter function public.my_index_default_metric(text) reset search_path;
