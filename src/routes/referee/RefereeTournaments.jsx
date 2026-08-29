import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import * as api from '../../lib/api'
import { useAuth } from '../../lib/auth.jsx'

export default function RefereeTournaments() {
  const { profile } = useAuth()
  const { data: tournaments, isLoading } = useQuery({
    queryKey: ['referee-tournaments', profile?.id],
    queryFn: () => api.fetchTournamentsForReferee(profile.id),
    enabled: !!profile,
  })

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">My tournaments</h1>
      {isLoading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {(tournaments ?? []).map((t) => (
            <Link
              key={t.id}
              to={`/referee/tournaments/${t.id}`}
              className="block bg-white rounded-xl border border-gray-200 p-4 hover:border-indigo-400"
            >
              <div className="font-semibold text-gray-900">
                {t.sport?.name} · {t.season?.label}
              </div>
              <div className="text-sm text-gray-500">
                {t.format} · {t.status.replace('_', ' ')}
              </div>
            </Link>
          ))}
          {(tournaments ?? []).length === 0 && (
            <p className="text-gray-400 text-sm">No tournaments assigned yet.</p>
          )}
        </div>
      )}
    </div>
  )
}
