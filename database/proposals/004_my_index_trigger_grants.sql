-- APPLIED to the Afri Index project on 22 December 2026. Requires database/my_index.sql.
-- Trigger functions run with their triggers and never need to be callable through the API.
revoke all on function public.index_grades_rate(),public.index_history_pro(),public.index_sets_limits() from public,anon,authenticated;
