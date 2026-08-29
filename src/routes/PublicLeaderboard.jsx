import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import * as api from '../lib/api'
import LeagueTable from '../components/LeagueTable.jsx'
import BracketView from '../components/BracketView.jsx'

const MEDAL = {
  1: { badge: 'bg-amber-400 text-white', row: 'border-amber-200 bg-amber-50/60', bar: 'bg-amber-400' },
  2: { badge: 'bg-slate-300 text-slate-700', row: 'border-slate-200 bg-slate-50/70', bar: 'bg-slate-400' },
  3: { badge: 'bg-orange-300 text-orange-900', row: 'border-orange-200 bg-orange-50/60', bar: 'bg-orange-300' },
}

export default function PublicLeaderboard() {
  const seasonsQuery = useQuery({ queryKey: ['seasons'], queryFn: api.fetchSeasons })
  const seasons = seasonsQuery.data ?? []
  const [seasonId, setSeasonId] = useState('')
  const activeSeasonId = seasonId || seasons[0]?.id

  const tournamentsQuery = useQuery({
    queryKey: ['tournaments', activeSeasonId],
    queryFn: () => api.fetchTournaments(activeSeasonId),
    enabled: !!activeSeasonId,
  })
  const tournaments = tournamentsQuery.data ?? []

  const [tab, setTab] = useState('overall')
  const activeTournament = tournaments.find((t) => t.id === tab)

  const matchesQuery = useQuery({
    queryKey: ['matches', activeTournament?.id],
    queryFn: () => api.fetchMatches(activeTournament.id),
    enabled: !!activeTournament && activeTournament.format === 'knockout',
  })
  const standingsQuery = useQuery({
    queryKey: ['standings', activeTournament?.id],
    queryFn: () => api.fetchStandings(activeTournament.id),
    enabled: !!activeTournament && activeTournament.format === 'league',
  })

  const resultsQuery = useQuery({
    queryKey: ['season-results', activeSeasonId],
    queryFn: () => api.fetchSeasonResults(activeSeasonId),
    enabled: !!activeSeasonId && tab === 'overall',
  })

  const overallLeaderboard = useMemo(() => {
    const rows = resultsQuery.data ?? []
    const totals = new Map()
    for (const r of rows) {
      const name = r.team?.name ?? 'Unknown'
      totals.set(name, (totals.get(name) || 0) + (r.points_awarded ?? 0))
    }
    const sorted = [...totals.entries()]
      .map(([team_name, points]) => ({ team_name, points }))
      .sort((a, b) => b.points - a.points)

    // Standard competition ranking: tied teams share the first tied position.
    return sorted.map((row) => ({
      ...row,
      rank: sorted.findIndex((r) => r.points === row.points) + 1,
    }))
  }, [resultsQuery.data])

  const maxPoints = overallLeaderboard[0]?.points ?? 0

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-semibold text-gray-900 text-lg">Company Sports Leaderboard</h1>
          <div className="flex items-center gap-3">
            <select
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              value={activeSeasonId ?? ''}
              onChange={(e) => {
                setSeasonId(e.target.value)
                setTab('overall')
              }}
            >
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <Link to="/login" className="text-sm text-indigo-600 hover:underline">
              Staff sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setTab('overall')}
            className={`px-3 py-1.5 rounded-full text-sm font-medium ${
              tab === 'overall' ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600'
            }`}
          >
            Overall
          </button>
          {tournaments.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                tab === t.id ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600'
              }`}
            >
              {t.sport?.name}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          {tab === 'overall' ? (
            <>
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-gray-900">Overall standings</h2>
                  <p className="text-xs text-gray-500">
                    Points across every completed tournament this season
                  </p>
                </div>
                {overallLeaderboard.length > 0 && (
                  <span className="flex-none text-xs text-gray-400">
                    {overallLeaderboard.length} teams
                  </span>
                )}
              </div>

              {resultsQuery.isLoading ? (
                <p className="text-sm text-gray-400">Loading standings...</p>
              ) : overallLeaderboard.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-200 py-10 text-center">
                  <p className="text-sm text-gray-500">No completed tournaments yet.</p>
                  <p className="mt-1 text-xs text-gray-400">
                    Standings appear once a tournament is marked complete.
                  </p>
                </div>
              ) : (
                <ol className="space-y-1.5">
                  {overallLeaderboard.map((row) => {
                    const medal = MEDAL[row.rank]
                    const pct = maxPoints ? Math.max(4, Math.round((row.points / maxPoints) * 100)) : 0
                    return (
                      <li
                        key={row.team_name}
                        className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
                          medal ? medal.row : 'border-gray-200'
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-bold ${
                            medal ? medal.badge : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {row.rank}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`truncate ${
                                row.rank === 1
                                  ? 'font-semibold text-gray-900'
                                  : 'font-medium text-gray-800'
                              }`}
                            >
                              {row.team_name}
                            </span>
                            <span className="flex-none font-mono text-sm font-semibold text-gray-900">
                              {row.points}
                              <span className="ml-1 text-xs font-normal text-gray-400">pts</span>
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className={`h-full rounded-full ${medal ? medal.bar : 'bg-indigo-400'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}
            </>
          ) : activeTournament ? (
            <>
              <h2 className="font-semibold text-gray-900 mb-3">
                {activeTournament.sport?.name} · {activeTournament.format === 'league' ? 'League' : 'Knockout'}
              </h2>
              {activeTournament.status === 'setup' ? (
                <p className="text-gray-400 text-sm">Lots have not been drawn yet.</p>
              ) : activeTournament.format === 'league' ? (
                <LeagueTable standings={standingsQuery.data ?? []} />
              ) : (
                <BracketView matches={matchesQuery.data ?? []} />
              )}
            </>
          ) : null}
        </div>
      </main>
    </div>
  )
}
