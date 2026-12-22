-- PROPOSED, NOT APPLIED. Requires database/personal_stats.sql and a decision on the retention period.
-- Deletes play-by-play listening records older than 24 months. Profiles and lifetime totals are kept.
begin;

create index if not exists personal_plays_played_at on public.personal_plays(played_at);

create or replace function public.purge_old_plays() returns integer
language plpgsql security definer set search_path='' as $$
declare removed integer;
begin
  delete from public.personal_plays where played_at<now()-interval '24 months';
  get diagnostics removed=row_count;
  return removed;
end $$;
revoke all on function public.purge_old_plays() from public,anon,authenticated;
grant execute on function public.purge_old_plays() to service_role;

commit;

-- Call purge_old_plays() and flag_outlier_graders() from the existing weekly data job, using the service role.
-- No new scheduled job is needed. Rollback: drop function public.purge_old_plays(); drop index public.personal_plays_played_at;
