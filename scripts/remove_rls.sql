-- HISTORICAL: only applies to the old Supabase-Auth-backed schema version,
-- which had a `profiles` table (id = auth.users.id) and RLS policies. The
-- current schema.sql uses a plain `users` table, no Supabase Auth, and never
-- creates RLS or these policies/functions in the first place — so if you're
-- setting up a brand new database, ignore this file entirely and just run
-- schema.sql.
--
-- This is kept only for anyone who deployed that older version and wants to
-- drop its RLS policies/functions in place without touching table data.
-- Migrating all the way to the current `users`-table design additionally
-- requires renaming `profiles` to `users` and adding a `passcode` column
-- yourself; this script does not do that.
--
-- Removes Row Level Security from a database that already has it deployed.
-- This does NOT touch any table data — safe to run on a live database with
-- real rows in it.
--
-- After this: only the GRANT statements control access — anon can read the
-- public tables, and any authenticated user (admin or referee, or literally
-- anyone who has signed up) can read and write everything, including other
-- people's profiles. There is no more per-row restriction (admin-only
-- writes, referees limited to their own tournament, etc.) — that logic now
-- lives only in the frontend UI.

drop policy if exists profiles_select on profiles;
drop policy if exists profiles_admin_write on profiles;
drop policy if exists profiles_bootstrap_insert on profiles;
drop policy if exists sports_public_read on sports;
drop policy if exists sports_admin_write on sports;
drop policy if exists seasons_public_read on seasons;
drop policy if exists seasons_admin_write on seasons;
drop policy if exists tournaments_public_read on tournaments;
drop policy if exists tournaments_admin_write on tournaments;
drop policy if exists tournaments_referee_update on tournaments;
drop policy if exists teams_public_read on teams;
drop policy if exists teams_admin_write on teams;
drop policy if exists team_members_public_read on team_members;
drop policy if exists team_members_admin_write on team_members;
drop policy if exists matches_public_read on matches;
drop policy if exists matches_admin_write on matches;
drop policy if exists matches_referee_update on matches;
drop policy if exists results_public_read on tournament_results;
drop policy if exists results_admin_write on tournament_results;
drop policy if exists results_referee_insert on tournament_results;
drop policy if exists results_referee_update on tournament_results;
drop policy if exists draws_staff_read on draws;
drop policy if exists draws_admin_write on draws;
drop policy if exists points_config_public_read on points_config;
drop policy if exists points_config_admin_write on points_config;

alter table profiles disable row level security;
alter table sports disable row level security;
alter table seasons disable row level security;
alter table tournaments disable row level security;
alter table teams disable row level security;
alter table team_members disable row level security;
alter table matches disable row level security;
alter table tournament_results disable row level security;
alter table draws disable row level security;
alter table points_config disable row level security;

-- These existed only to support the policies dropped above.
drop function if exists is_admin() cascade;
drop function if exists is_referee_for_tournament(uuid) cascade;
