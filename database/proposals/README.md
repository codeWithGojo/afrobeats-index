# Database changes

Applied to the Afri Index Supabase project on 22 December 2026, in this order:

1. `personal_stats.sql`, `my_index.sql`, `user_prefs.sql`, `sponsors.sql`, `usage_events.sql` (from the parent folder)
2. `001_my_index_hardening.sql`
3. `002_revoke_excess_grants.sql`
4. `004_my_index_trigger_grants.sql`

Do not run them again: their `create policy` lines fail on a second run.

Not applied: `003_listening_retention.sql`. Its function permanently deletes play records older than 24 months. Agree the limit and update the privacy page first.

Rollback record for 002. Before it ran, `anon` and `authenticated` both held every table privilege on: artist_metrics, board_editions, bracket_results, brackets, chart_editions, chart_history, comment_reports, comments, corrections, editorial_events, profiles, push_subscriptions, receipts, refresh_runs, votes. Default privileges for new tables in `public` were also ALL for both roles.

Still to do in the dashboard: turn on leaked-password protection in Auth settings.
