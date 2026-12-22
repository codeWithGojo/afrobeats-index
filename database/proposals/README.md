# Proposed database changes

Nothing in this folder has been applied. Each file needs a review, a run on a Supabase branch or a copy, and then a manual run on the live project.

Order:

1. Existing setup files that the site already expects. Confirm which are missing before running them: `personal_stats.sql`, `my_index.sql`, `user_prefs.sql`, `sponsors.sql`, `usage_events.sql`. Their `create policy` lines fail if run twice.
2. `001_my_index_hardening.sql`, only after `my_index.sql`.
3. `002_revoke_excess_grants.sql`. Run the query at the top first and compare the result with the list.
4. `003_listening_retention.sql`, only after `personal_stats.sql`. The 24-month limit is a product and privacy decision, so agree it first and update the privacy page in the same release.

Also turn on leaked-password protection in Supabase Auth settings.
