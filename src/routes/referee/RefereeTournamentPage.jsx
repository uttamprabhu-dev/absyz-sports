import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import * as api from '../../lib/api'
import { useAuth } from '../../lib/auth.jsx'
import TournamentBoard from '../../components/TournamentBoard.jsx'

export default function RefereeTournamentPage() {
  const { tournamentId } = useParams()
  const { profile } = useAuth()
  const { data: tournament, isLoading } = useQuery({
    queryKey: ['tournament', tournamentId],
    queryFn: () => api.fetchTournament(tournamentId),
  })

  if (isLoading) return <p className="text-gray-500">Loading...</p>
  if (!tournament) return <p className="text-gray-500">Tournament not found.</p>

  const isMine = tournament.referee_id === profile?.id

  return (
    <div>
      <Link to="/referee" className="text-sm text-indigo-600 hover:underline">
        &larr; My tournaments
      </Link>
      <h1 className="text-2xl font-semibold text-gray-900 mt-2 mb-1">{tournament.sport?.name}</h1>
      <p className="text-sm text-gray-500 mb-6">
        {tournament.format === 'league' ? 'League' : 'Knockout'} · {tournament.status.replace('_', ' ')}
      </p>
      {!isMine && (
        <p className="text-sm text-amber-600 mb-4">
          You are not the assigned referee for this tournament — view only.
        </p>
      )}
      <TournamentBoard tournament={tournament} canManageTeams={false} canEditMatches={isMine} />
    </div>
  )
}
