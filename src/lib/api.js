import { supabase } from './supabaseClient'

// ---- Sports ----

export async function fetchSports() {
  const { data, error } = await supabase.from('sports').select('*').order('name')
  if (error) throw error
  return data
}

export async function createSport({ name }) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  const { data, error } = await supabase.from('sports').insert({ name: name.trim(), slug }).select().single()
  if (error) throw error
  return data
}

// ---- Seasons ----

export async function fetchSeasons() {
  const { data, error } = await supabase.from('seasons').select('*').order('year', { ascending: false })
  if (error) throw error
  return data
}

export async function createSeason({ year, label }) {
  const { data, error } = await supabase.from('seasons').insert({ year, label }).select().single()
  if (error) throw error
  return data
}

export async function deleteSeason(id) {
  const { error } = await supabase.from('seasons').delete().eq('id', id)
  if (error) throw error
}

// ---- Users ----

export async function fetchUsers() {
  const { data, error } = await supabase.from('users').select('*').order('username')
  if (error) throw error
  return data
}

export async function fetchReferees() {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('role', 'referee')
    .eq('is_active', true)
    .order('username')
  if (error) throw error
  return data
}

// ---- Tournaments ----

export async function fetchTournaments(seasonId) {
  const { data, error } = await supabase
    .from('tournaments')
    .select('*, sport:sports(*), referee:users(*)')
    .eq('season_id', seasonId)
  if (error) throw error
  return data
}

export async function fetchTournament(id) {
  const { data, error } = await supabase
    .from('tournaments')
    .select('*, sport:sports(*), referee:users(*), season:seasons(*)')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export async function fetchTournamentsForReferee(refereeId) {
  const { data, error } = await supabase
    .from('tournaments')
    .select('*, sport:sports(*), season:seasons(*)')
    .eq('referee_id', refereeId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createTournament({ season_id, sport_id, format, referee_id }) {
  const { data, error } = await supabase
    .from('tournaments')
    .insert({ season_id, sport_id, format, referee_id: referee_id || null })
    .select()
    .single()
  if (error) throw error

  // Seed the new tournament with every team already registered for the season.
  const { data: seasonTeams, error: teamsError } = await supabase
    .from('teams')
    .select('id')
    .eq('season_id', season_id)
  if (teamsError) throw teamsError

  if (seasonTeams.length > 0) {
    const { error: linkError } = await supabase
      .from('tournament_teams')
      .insert(seasonTeams.map((t) => ({ tournament_id: data.id, team_id: t.id })))
    if (linkError) throw linkError
  }

  return data
}

export async function updateTournament(id, patch) {
  const { data, error } = await supabase
    .from('tournaments')
    .update(patch)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteTournament(id) {
  const { error } = await supabase.from('tournaments').delete().eq('id', id)
  if (error) throw error
}

// ---- Teams ----
//
// Teams belong to a season (the year). A tournament (season x sport) draws
// from that season's teams via the tournament_teams join table.

export async function fetchSeasonTeams(seasonId) {
  const { data, error } = await supabase
    .from('teams')
    .select('*, members:team_members(*)')
    .eq('season_id', seasonId)
    .order('name')
  if (error) throw error
  return data
}

// Teams entered into a given tournament, flattened to team rows with the
// tournament-specific seed_position merged in.
export async function fetchTournamentTeams(tournamentId) {
  const { data, error } = await supabase
    .from('tournament_teams')
    .select('seed_position, team:teams(*, members:team_members(*))')
    .eq('tournament_id', tournamentId)
  if (error) throw error
  return (data ?? [])
    .filter((row) => row.team)
    .map((row) => ({ ...row.team, seed_position: row.seed_position }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function createTeam({ season_id, name }) {
  const { data, error } = await supabase.from('teams').insert({ season_id, name }).select().single()
  if (error) throw error
  return data
}

export async function deleteTeam(id) {
  const { error } = await supabase.from('teams').delete().eq('id', id)
  if (error) throw error
}

export async function addTeamToTournament({ tournament_id, team_id }) {
  const { error } = await supabase.from('tournament_teams').insert({ tournament_id, team_id })
  if (error) throw error
}

export async function removeTeamFromTournament({ tournament_id, team_id }) {
  const { error } = await supabase
    .from('tournament_teams')
    .delete()
    .eq('tournament_id', tournament_id)
    .eq('team_id', team_id)
  if (error) throw error
}

export async function addTeamMember({ team_id, name, is_captain }) {
  const { data, error } = await supabase
    .from('team_members')
    .insert({ team_id, name, is_captain: !!is_captain })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function removeTeamMember(id) {
  const { error } = await supabase.from('team_members').delete().eq('id', id)
  if (error) throw error
}

// ---- Matches ----

export async function fetchMatches(tournamentId) {
  const { data, error } = await supabase
    .from('matches')
    .select('*, team_a:teams!matches_team_a_id_fkey(*), team_b:teams!matches_team_b_id_fkey(*)')
    .eq('tournament_id', tournamentId)
    .order('round')
    .order('match_number')
  if (error) throw error
  return data
}

export async function insertMatches(rows) {
  const { error } = await supabase.from('matches').insert(rows)
  if (error) throw error
}

export async function updateMatch(id, patch) {
  const { data, error } = await supabase.from('matches').update(patch).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function setTournamentDrawn(tournamentId, drawnBy, teamOrder) {
  const { error: e1 } = await supabase
    .from('tournaments')
    .update({ status: 'lots_drawn', drawn_at: new Date().toISOString() })
    .eq('id', tournamentId)
  if (e1) throw e1

  const { error: e2 } = await supabase
    .from('draws')
    .insert({ tournament_id: tournamentId, drawn_by: drawnBy, team_order: teamOrder })
  if (e2) throw e2
}

export async function completeTournament(tournamentId, resultRows) {
  const { error: e1 } = await supabase.from('tournament_results').insert(resultRows)
  if (e1) throw e1

  const { error: e2 } = await supabase.from('tournaments').update({ status: 'completed' }).eq('id', tournamentId)
  if (e2) throw e2
}

// ---- Standings / results ----

export async function fetchStandings(tournamentId) {
  const { data, error } = await supabase
    .from('tournament_standings')
    .select('*')
    .eq('tournament_id', tournamentId)
  if (error) throw error
  return data
}

export async function fetchPointsConfig() {
  const { data, error } = await supabase.from('points_config').select('*').order('position')
  if (error) throw error
  return data
}

export async function fetchSeasonResults(seasonId) {
  const { data, error } = await supabase
    .from('tournament_results')
    .select('*, team:teams(name), tournament:tournaments!inner(season_id, sport:sports(name))')
    .eq('tournament.season_id', seasonId)
  if (error) throw error
  return data
}
