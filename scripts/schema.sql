-- Company Sports Tracker — database schema
--
-- Paste this whole file into the Supabase Dashboard SQL Editor and run it
-- (or `supabase db push` if you prefer the CLI against
-- supabase/migrations/0001_init_schema.sql, which contains the same SQL).

create extension if not exists pgcrypto;

-- ============================================================
-- Tables
-- ============================================================

create table users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  passcode text not null,
  role text not null check (role in ('admin', 'referee')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table sports (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table seasons (
  id uuid primary key default gen_random_uuid(),
  year int not null unique,
  label text not null,
  status text not null default 'draft' check (status in ('draft', 'active', 'completed')),
  created_at timestamptz not null default now()
);

create table tournaments (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references seasons(id) on delete cascade,
  sport_id uuid not null references sports(id) on delete restrict,
  format text not null check (format in ('knockout', 'league')),
  status text not null default 'setup' check (status in ('setup', 'lots_drawn', 'in_progress', 'completed')),
  referee_id uuid references users(id),
  drawn_at timestamptz,
  created_at timestamptz not null default now()
);
create index tournaments_season_idx on tournaments(season_id);
create index tournaments_sport_idx on tournaments(sport_id);
create index tournaments_referee_idx on tournaments(referee_id);

-- Teams belong to a season (the year), not to a single sport. One roster per
-- team per year, entered into whichever tournaments (season x sport) it plays.
create table teams (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references seasons(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (season_id, name)
);
create index teams_season_idx on teams(season_id);

-- Which season teams are entered into a given tournament (many-to-many).
-- seed_position is per tournament since draws differ by sport.
create table tournament_teams (
  tournament_id uuid not null references tournaments(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  seed_position int,
  created_at timestamptz not null default now(),
  primary key (tournament_id, team_id)
);
create index tournament_teams_team_idx on tournament_teams(team_id);

create table team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  name text not null,
  is_captain boolean not null default false,
  created_at timestamptz not null default now()
);
create index team_members_team_idx on team_members(team_id);

create table matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  round int not null,
  round_label text not null,
  match_number int not null,
  team_a_id uuid references teams(id),
  team_b_id uuid references teams(id),
  status text not null default 'scheduled' check (status in ('scheduled', 'in_progress', 'completed', 'walkover')),
  score_a int,
  score_b int,
  winner_team_id uuid references teams(id),
  next_match_id uuid references matches(id),
  next_match_slot text check (next_match_slot in ('a', 'b')),
  scheduled_at timestamptz,
  venue text,
  notes text,
  updated_at timestamptz not null default now()
);
create index matches_tournament_idx on matches(tournament_id);

create table tournament_results (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  position int not null,
  points_awarded int not null default 0,
  created_at timestamptz not null default now(),
  unique (tournament_id, team_id)
);

create table draws (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  drawn_by uuid references users(id),
  drawn_at timestamptz not null default now(),
  team_order jsonb not null
);

create table points_config (
  position int primary key,
  points int not null
);
insert into points_config (position, points) values (1, 10), (2, 7), (3, 5), (4, 3)
  on conflict do nothing;

-- ============================================================
-- Standings view (league tables computed from matches)
-- ============================================================

create view tournament_standings as
select
  tt.tournament_id,
  t.id as team_id,
  t.name as team_name,
  count(m.id) filter (where m.status = 'completed') as played,
  count(m.id) filter (where m.status = 'completed' and m.winner_team_id = t.id) as won,
  count(m.id) filter (
    where m.status = 'completed' and m.winner_team_id is not null
      and m.winner_team_id <> t.id and (m.team_a_id = t.id or m.team_b_id = t.id)
  ) as lost,
  count(m.id) filter (
    where m.status = 'completed' and m.winner_team_id is null
      and m.score_a is not null and m.score_a = m.score_b
      and (m.team_a_id = t.id or m.team_b_id = t.id)
  ) as drawn,
  (count(m.id) filter (where m.status = 'completed' and m.winner_team_id = t.id)) * 3
    + (count(m.id) filter (
        where m.status = 'completed' and m.winner_team_id is null
          and m.score_a is not null and m.score_a = m.score_b
          and (m.team_a_id = t.id or m.team_b_id = t.id)
      )) * 1 as points
from tournament_teams tt
join teams t on t.id = tt.team_id
left join matches m
  on m.tournament_id = tt.tournament_id
  and (m.team_a_id = t.id or m.team_b_id = t.id)
group by tt.tournament_id, t.id, t.name;

-- ============================================================
-- Helper functions
-- ============================================================

-- Auto-advance knockout winners into the next round's slot.
create or replace function advance_winner()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('completed', 'walkover') and new.winner_team_id is not null and new.next_match_id is not null then
    if new.next_match_slot = 'a' then
      update matches set team_a_id = new.winner_team_id where id = new.next_match_id;
    elsif new.next_match_slot = 'b' then
      update matches set team_b_id = new.winner_team_id where id = new.next_match_id;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_advance_winner
after update of status, winner_team_id on matches
for each row execute function advance_winner();

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_matches_updated_at
before update on matches
for each row execute function set_updated_at();

-- ============================================================
-- Grants
--
-- No Supabase Auth and no Row Level Security in this schema. The app talks
-- to Postgres purely as the `anon` role (the public anon API key) — there is
-- no other role in play, since nobody ever holds a Supabase Auth session.
-- "Logging in" is just the frontend checking a username + passcode against
-- the users table directly. Every table is fully readable and writable by
-- anyone holding the anon key; there is no per-row or per-role distinction
-- at the database level at all — that's enforced only in the frontend's UI
-- (which pages/buttons are shown for which role).
-- ============================================================

grant usage on schema public to anon;

grant select, insert, update, delete on
  users, sports, seasons, tournaments, teams, tournament_teams, team_members,
  matches, tournament_results, draws, points_config
to anon;

grant select on tournament_standings to anon;
