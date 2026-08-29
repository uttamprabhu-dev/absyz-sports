# Company Sports Tracker

Track internal company sports tournaments: sports catalog, yearly seasons, knockout/league
tournaments with random draws, team rosters, match results, and a public leaderboard.

- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Supabase (Postgres only — no Supabase Auth, no Edge Functions, no service role key
  anywhere)
- **Auth**: A plain `users` table (`username`, `passcode`, `role`). Logging in is just the
  frontend querying that table for a row matching the username + passcode you typed — there is no
  Supabase Auth session, no JWT, nothing else involved. The passcode is cached in `localStorage`
  so you don't have to re-enter it every visit (the app re-checks it against the table on load).

## Roles

- **Admin** — manages the sports catalog, seasons, tournaments, teams/rosters, draws lots,
  overrides results, creates admin/referee accounts.
- **Referee** — assigned to a tournament, updates match status/scores for it.
- **Everyone else** — the `/leaderboard` route is public, no login required.

> **No database-level access control at all.** This schema has no Supabase Auth and no Row Level
> Security. The app talks to Postgres purely as the public `anon` role, and every table —
> including `users`, with everyone's username, passcode, and role in plain text — is fully
> readable and writable by anyone holding the anon key (which ships inside the frontend bundle,
> so it's effectively public). The admin/referee/public split described above is enforced only by
> the frontend UI (which pages and buttons are shown), not by the database. This is a deliberate
> choice for a small internal tool on a trusted network, not an oversight — don't point this app
> at the open internet without adding real access control back.

## 1. Create a Supabase project

Create a project at [supabase.com](https://supabase.com) and note its **Project URL** and
**anon public key** (Project Settings → API).

## 2. Run the database schema

In the Supabase Dashboard, open **SQL Editor**, paste the contents of `scripts/schema.sql`, and
run it. This creates all tables, the standings view, and the knockout auto-advance trigger.

(If you use the Supabase CLI instead: `supabase link` then `supabase db push` — the identical SQL
also lives at `supabase/migrations/0001_init_schema.sql` for that workflow.)

## 3. Create the first admin

Open the app and go to **Sign in**. Since the `users` table is empty, the login screen
automatically shows a **"Create the admin account"** form instead — pick a username and a
passcode (6+ characters) and submit. This just inserts a row into `users` with `role = 'admin'`
and logs you in with it. No dashboard, SQL, or email settings needed.

The frontend only *shows* that form while `users` is empty — nothing at the database level
actually enforces "only once", since there's no RLS. See the access-control note above.

From there, use the **Users** page in the admin app to create further admins/referees: pick a
username and a role, and the app generates a random passcode, inserts the row, and displays the
passcode once for you to share.

## 4. Configure and run the frontend

```
cp .env.example .env
```

Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then:

```
npm install
npm run dev
```

If `.env` isn't set, the app still loads and shows a banner explaining Supabase isn't configured
yet, instead of crashing.

## Resetting

`scripts/reset.sql` drops every table, view, and function this app creates (tables are dropped
with `CASCADE`, which also removes their triggers). Run it in the SQL Editor, then re-run
`scripts/schema.sql` to start over — this also wipes every user (including the admin), since
accounts are just rows in the `users` table with no separate auth system to preserve them.

`scripts/remove_rls.sql` is a historical script for an earlier schema version that used Supabase
Auth + a `profiles` table + Row Level Security. It doesn't apply to the current `users`-table
design — ignore it unless you're specifically migrating off that old version.

## How tournaments work

1. **Admin** creates a season (a year) and, within it, a tournament per sport (choosing
   **league** or **knockout**), optionally assigning a referee.
2. **Admin** creates the season's teams and rosters once (on the season page — they are shared
   across every sport that year), enters a subset of them into each tournament, then clicks
   **Draw lots**:
   - League → random round-robin schedule.
   - Knockout → random bracket, padded with byes if needed, byes auto-advance immediately.
3. **Referee** (or admin) updates each match's status/score. Completing a knockout match
   automatically advances the winner into the next round (handled by a database trigger, so it
   happens no matter who submits the result).
4. Once every match is done, **admin** clicks **Mark tournament complete**, which records each
   team's final position and awards points (configurable in the `points_config` table — defaults
   are 1st = 10, 2nd = 7, 3rd = 5, 4th = 3).
5. The public **Leaderboard** page aggregates points across all of a season's completed
   tournaments per team name, plus per-sport league tables / brackets.

Note: a team belongs to a season (the year) and plays across every sport that season, so the
overall leaderboard rolls up naturally per team. Sports are a universal catalog; the
league/knockout **format** is chosen per season *and* per sport.
