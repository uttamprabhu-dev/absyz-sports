import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '../../lib/api'
import TournamentBoard from '../../components/TournamentBoard.jsx'
import { StatusPill, FormatPill } from '../../components/pills.jsx'

function RefereeControl({ tournament }) {
  const queryClient = useQueryClient()
  const refereesQuery = useQuery({ queryKey: ['referees'], queryFn: api.fetchReferees })

  const mutation = useMutation({
    mutationFn: (refereeId) =>
      api.updateTournament(tournament.id, { referee_id: refereeId || null }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] }),
    onError: (e) => window.alert(e?.message || 'Could not update the referee.'),
  })

  const referees = refereesQuery.data ?? []
  // Keep the current referee selectable even if they are now inactive/filtered out.
  const options = tournament.referee && !referees.some((r) => r.id === tournament.referee.id)
    ? [tournament.referee, ...referees]
    : referees

  return (
    <div className="text-right">
      <label
        htmlFor="referee-select"
        className="text-xs uppercase tracking-wide text-gray-400"
      >
        Referee
      </label>
      <div className="mt-1 flex items-center justify-end gap-2">
        {mutation.isPending && <span className="text-xs text-gray-400">Saving...</span>}
        <select
          id="referee-select"
          value={tournament.referee_id ?? ''}
          disabled={refereesQuery.isLoading || mutation.isPending}
          onChange={(e) => mutation.mutate(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
        >
          <option value="">Unassigned</option>
          {options.map((r) => (
            <option key={r.id} value={r.id}>
              {r.username}
              {r.is_active === false ? ' (inactive)' : ''}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

export default function TournamentPage() {
  const { tournamentId } = useParams()
  const { data: tournament, isLoading } = useQuery({
    queryKey: ['tournament', tournamentId],
    queryFn: () => api.fetchTournament(tournamentId),
  })

  if (isLoading) return <p className="text-gray-500">Loading...</p>
  if (!tournament) return <p className="text-gray-500">Tournament not found.</p>

  return (
    <div>
      <Link
        to={`/admin/seasons/${tournament.season_id}`}
        className="text-sm text-indigo-600 hover:underline"
      >
        &larr; {tournament.season?.label ?? 'Back to season'}
      </Link>

      <div className="mt-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">{tournament.sport?.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <FormatPill format={tournament.format} />
              <StatusPill status={tournament.status} />
            </div>
          </div>
          <RefereeControl tournament={tournament} />
        </div>
      </div>

      <div className="mt-6">
        <TournamentBoard tournament={tournament} canManageTeams canEditMatches />
      </div>
    </div>
  )
}
