-- APPLIED to the Afri Index project on 22 December 2026. Row-level security does not cover TRUNCATE, and the site never needs these privileges.
-- Run this first and keep the output as the rollback record:
--   select table_name,grantee,string_agg(privilege_type,',' order by privilege_type)
--   from information_schema.role_table_grants
--   where table_schema='public' and grantee in ('anon','authenticated') group by 1,2 order by 1,2;
begin;

revoke truncate,references,trigger on all tables in schema public from anon,authenticated;

-- No signed-out page writes to a table directly: public forms go through /api with the service role.
-- Confirm that against the query above and the client code before running this line.
revoke insert,update,delete on all tables in schema public from anon;

-- Stop new tables created by this role from receiving the same defaults.
alter default privileges in schema public revoke truncate,references,trigger on tables from anon,authenticated;
alter default privileges in schema public revoke insert,update,delete on tables from anon;

commit;
