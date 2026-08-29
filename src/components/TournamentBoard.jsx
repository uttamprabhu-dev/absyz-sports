import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '../lib/api'
import { buildKnockoutMatches, buildLeagueMatches } from '../lib/draw'
import { computeKnockoutPositions, computeLeaguePositions } from '../lib/points'
import { useAuth } from '../lib/auth.jsx'
import LeagueTable from './LeagueTable.jsx'
import BracketView from './BracketView.jsx'
import MatchEditor from './MatchEditor.jsx'
import { StatusPill } from './pills.jsx'

function initials(name) {
  return (name || '?')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export default function TournamentBoard({ tournament, canManageTeams, canEditMatches }) {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [selectedMatch, setSelectedMatch] = useState(null)
  const [error, setError] = useState('')

  const teamsQuery = useQuery({
    queryKey: ['tournament-teams', tournament.id],
    queryFn: () => api.fetchTournamentTeams(tournament.id),
  })
  const seasonTeamsQuery = useQuery({
    queryKey: ['season-teams', tournament.season_id],
    queryFn: () => api.fetchSeasonTeams(tournament.season_id),
    enabled: canManageTeams && tournament.status === 'setup',
  })
  const matchesQuery = useQuery({
    queryKey: ['matches', tournament.id],
    queryFn: () => api.fetchMatches(tournament.id),
    enabled: tournament.status !== 'setup',
  })
  const standingsQuery = useQuery({
    queryKey: ['standings', tournament.id],
    queryFn: () => api.fetchStandings(tournament.id),
    enabled: tournament.format === 'league' && tournament.status !== 'setup',
  })

  const teams = teamsQuery.data ?? []
  const matches = matchesQuery.data ?? []
  const teamsById = Object.fromEntries(teams.map((t) => [t.id, t]))
  const enteredIds = new Set(teams.map((t) => t.id))
  const availableTeams = (seasonTeamsQuery.data ?? []).filter((t) => !enteredIds.has(t.id))

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: ['tournament-teams', tournament.id] })
    queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] })
    queryClient.invalidateQueries({ queryKey: ['standings', tournament.id] })
    queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] })
  }

  const addTeamMutation = useMutation({
    mutationFn: (teamId) => api.addTeamToTournament({ tournament_id: tournament.id, team_id: teamId }),
    onSuccess: invalidateAll,
    onError: (e) => setError(e.message),
  })

  const removeTeamMutation = useMutation({
    mutationFn: (teamId) =>
      api.removeTeamFromTournament({ tournament_id: tournament.id, team_id: teamId }),
    onSuccess: invalidateAll,
    onError: (e) => setError(e.message),
  })

  const drawMutation = useMutation({
    mutationFn: async () => {
      if (teams.length < 2) throw new Error('Add at least 2 teams before drawing lots.')
      const rows = tournament.format === 'league' ? buildLeagueMatches(teams) : buildKnockoutMatches(teams)
      await api.insertMatches(rows.map((r) => ({ ...r, tournament_id: tournament.id })))
      await api.setTournamentDrawn(
        tournament.id,
        profile?.id,
        teams.map((t) => t.id)
      )
    },
    onSuccess: invalidateAll,
    onError: (e) => setError(e.message),
  })

  const updateMatchMutation = useMutation({
    mutationFn: ({ id, patch }) => api.updateMatch(id, patch),
    onSuccess: () => {
      setSelectedMatch(null)
      invalidateAll()
    },
    onError: (e) => setError(e.message),
  })

  const completeMutation = useMutation({
    mutationFn: async () => {
      const configRows = await api.fetchPointsConfig()
      const pointsByPosition = Object.fromEntries(configRows.map((c) => [c.position, c.points]))
      const positions =
        tournament.format === 'league'
          ? computeLeaguePositions(standingsQuery.data ?? [])
          : computeKnockoutPositions(matches)

      const resultRows = positions.map((p) => ({
        tournament_id: tournament.id,
        team_id: p.team_id,
        position: p.position,
        points_awarded: pointsByPosition[p.position] ?? 1,
      }))
      await api.completeTournament(tournament.id, resultRows)
    },
    onSuccess: invalidateAll,
    onError: (e) => setError(e.message),
  })

  const allMatchesDone =
    matches.length > 0 && matches.every((m) => m.status === 'completed' || m.status === 'walkover')
  const doneCount = matches.filter(
    (m) => m.status === 'completed' || m.status === 'walkover'
  ).length
  const progress = matches.length ? Math.round((doneCount / matches.length) * 100) : 0

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <span aria-hidden className="mt-0.5">
            ⚠
          </span>
          <span>{error}</span>
        </div>
      )}

      {canManageTeams && tournament.status === 'setup' && (
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-gray-900">Teams</h2>
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                {teams.length} entered
              </span>
            </div>
            <Link
              to={`/admin/seasons/${tournament.season_id}`}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              Manage season rosters
            </Link>
          </div>

          <div className="p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className="group flex items-start gap-3 rounded-lg border border-gray-200 p-3"
                >
                  <div className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-600">
                    {initials(team.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-gray-900">{team.name}</span>
                      <button
                        onClick={() => removeTeamMutation.mutate(team.id)}
                        disabled={removeTeamMutation.isPending}
                        className="flex-none text-xs text-gray-400 hover:text-red-600 disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-gray-500">
                      {team.members?.length
                        ? team.members
                            .map((m) => `${m.name}${m.is_captain ? ' (C)' : ''}`)
                            .join(', ')
                        : 'No members on this roster yet'}
                    </p>
                  </div>
                </div>
              ))}
              {teams.length === 0 && (
                <p className="text-sm text-gray-400">No teams entered yet.</p>
              )}
            </div>

            <div className="mt-5 border-t border-gray-100 pt-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                Add a season team
              </p>
              {seasonTeamsQuery.isLoading ? (
                <p className="text-sm text-gray-400">Loading season teams...</p>
              ) : availableTeams.length === 0 ? (
                <p className="text-sm text-gray-400">
                  {(seasonTeamsQuery.data ?? []).length === 0
                    ? 'No teams exist for this season yet — create them under "Manage season rosters".'
                    : 'All season teams are already entered.'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {availableTeams.map((team) => (
                    <button
                      key={team.id}
                      onClick={() => addTeamMutation.mutate(team.id)}
                      disabled={addTeamMutation.isPending}
                      className="inline-flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                    >
                      <span className="text-base leading-none">+</span>
                      {team.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-gray-100 bg-gray-50 px-5 py-4">
            {teams.length < 2 && (
              <p className="mb-2 text-xs text-gray-500">Add at least 2 teams to draw lots.</p>
            )}
            <button
              onClick={() => drawMutation.mutate()}
              disabled={teams.length < 2 || drawMutation.isPending}
              className="w-full rounded-lg bg-gray-900 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-40"
            >
              {drawMutation.isPending
                ? 'Drawing lots...'
                : `Draw lots · ${tournament.format === 'league' ? 'round robin' : 'knockout bracket'}`}
            </button>
          </div>
        </section>
      )}

      {tournament.status !== 'setup' && (
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold text-gray-900">
                  {tournament.format === 'league' ? 'League table' : 'Bracket'}
                </h2>
                <StatusPill status={tournament.status} />
              </div>
              {canManageTeams && allMatchesDone && tournament.status !== 'completed' && (
                <button
                  onClick={() => completeMutation.mutate()}
                  disabled={completeMutation.isPending}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Mark tournament complete
                </button>
              )}
            </div>

            {matches.length > 0 && tournament.status !== 'completed' && (
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-xs text-gray-500">
                  <span>Match progress</span>
                  <span>
                    {doneCount}/{matches.length}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="p-5">
            {tournament.format === 'league' ? (
              <LeagueTable standings={standingsQuery.data ?? []} />
            ) : (
              <BracketView
                matches={matches}
                teamsById={teamsById}
                onSelectMatch={canEditMatches ? setSelectedMatch : undefined}
              />
            )}

            {tournament.format === 'league' && canEditMatches && (
              <div className="mt-5 border-t border-gray-100 pt-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                  Fixtures
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {matches.map((m) => {
                    const done = m.status === 'completed' || m.status === 'walkover'
                    return (
                      <button
                        key={m.id}
                        onClick={() => setSelectedMatch(m)}
                        className="rounded-lg border border-gray-200 p-3 text-left text-sm hover:border-indigo-400 hover:bg-indigo-50/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-gray-800">
                            {m.team_a?.name ?? 'TBD'}{' '}
                            <span className="text-gray-400">vs</span>{' '}
                            {m.team_b?.name ?? 'TBD'}
                          </span>
                          {done ? (
                            <span className="flex-none rounded-md bg-gray-900 px-1.5 py-0.5 font-mono text-xs text-white">
                              {m.score_a ?? '-'}:{m.score_b ?? '-'}
                            </span>
                          ) : (
                            <span className="flex-none text-xs text-gray-400">
                              {m.round_label}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              done
                                ? 'bg-emerald-500'
                                : m.status === 'in_progress'
                                  ? 'bg-sky-500'
                                  : 'bg-gray-300'
                            }`}
                          />
                          {m.status.replace('_', ' ')}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {selectedMatch && (
        <MatchEditor
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
          onSave={(patch) => updateMatchMutation.mutate({ id: selectedMatch.id, patch })}
        />
      )}
    </div>
  )
}
