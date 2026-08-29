-- Company Sports Tracker — full teardown
--
-- Drops every table, view, and function created by schema.sql. Triggers live
-- on their tables, so dropping a table with CASCADE removes those
-- automatically — only the standalone view and functions need an explicit
-- drop. IF EXISTS + CASCADE make this safe to run in any order, or to re-run
-- after a partial failure. This app has no Supabase Auth users and no Row
-- Level Security to clean up — everything it creates lives in these tables,
-- views, and functions.
--
-- Run this in the Supabase Dashboard SQL Editor, then re-run schema.sql to
-- start fresh.

drop view if exists tournament_standings cascade;

drop table if exists tournament_results cascade;
drop table if exists draws cascade;
drop table if exists matches cascade;
drop table if exists team_members cascade;
drop table if exists tournament_teams cascade;
drop table if exists teams cascade;
drop table if exists tournaments cascade;
drop table if exists seasons cascade;
drop table if exists sports cascade;
drop table if exists points_config cascade;
drop table if exists users cascade;
drop table if exists profiles cascade; -- older schema version, harmless if it never existed

drop function if exists advance_winner() cascade;
drop function if exists set_updated_at() cascade;
drop function if exists needs_setup() cascade; -- older schema version
drop function if exists is_admin() cascade; -- older schema version
drop function if exists is_referee_for_tournament(uuid) cascade; -- older schema version

-- Not dropped by default: the pgcrypto extension (schema.sql only needs it
-- for gen_random_uuid(); leaving it installed is harmless even with no
-- tables using it). Uncomment if you want it gone too:
-- drop extension if exists pgcrypto;
