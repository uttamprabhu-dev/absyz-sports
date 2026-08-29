import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '../../lib/api'
import Modal, { modalFieldClass } from '../../components/Modal.jsx'
import { StatusPill } from '../../components/pills.jsx'

function IconPencil() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function IconTrash() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  )
}

const iconBtn = 'rounded-lg p-1.5 text-gray-400 disabled:opacity-50'

// ============================================================
// Teams
// ============================================================

function NewTeamModal({ seasonId, onClose }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: () => api.createTeam({ season_id: seasonId, name: name.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['season-teams', seasonId] })
      onClose()
    },
    onError: (e) => setError(e.message || 'Could not add team'),
  })

  return (
    <Modal title="New team" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          setError('')
          mutation.mutate()
        }}
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Team name</label>
          <input
            className={modalFieldClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            required
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={!name.trim() || mutation.isPending}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {mutation.isPending ? 'Adding...' : 'Add team'}
        </button>
      </form>
    </Modal>
  )
}

function TeamMembersModal({ team, seasonId, onClose }) {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState('')

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['season-teams', seasonId] })

  const addMember = useMutation({
    mutationFn: () => api.addTeamMember({ team_id: team.id, name: draft.trim() }),
    onSuccess: () => {
      setDraft('')
      invalidate()
    },
  })

  const removeMember = useMutation({
    mutationFn: (id) => api.removeTeamMember(id),
    onSuccess: invalidate,
  })

  return (
    <Modal title={`${team.name} roster`} onClose={onClose}>
      <ul className="mb-3 space-y-1 text-sm">
        {team.members?.length ? (
          team.members.map((m) => (
            <li
              key={m.id}
              className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-1.5"
            >
              <span className="text-gray-800">
                {m.name}
                {m.is_captain ? ' (C)' : ''}
              </span>
              <button
                onClick={() => removeMember.mutate(m.id)}
                disabled={removeMember.isPending}
                className="text-xs text-red-600 disabled:opacity-50"
              >
                Remove
              </button>
            </li>
          ))
        ) : (
          <li className="text-gray-400">No members yet</li>
        )}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (draft.trim()) addMember.mutate()
        }}
      >
        <input
          className={modalFieldClass}
          placeholder="Member name"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          type="submit"
          disabled={!draft.trim() || addMember.isPending}
          className="rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          Add
        </button>
      </form>
    </Modal>
  )
}

function TeamsSection({ seasonId }) {
  const queryClient = useQueryClient()
  const [showNew, setShowNew] = useState(false)
  const [manageId, setManageId] = useState(null)

  const teamsQuery = useQuery({
    queryKey: ['season-teams', seasonId],
    queryFn: () => api.fetchSeasonTeams(seasonId),
  })

  const removeTeam = useMutation({
    mutationFn: (id) => api.deleteTeam(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['season-teams', seasonId] }),
    onError: (e) =>
      window.alert(
        e?.message || 'Could not delete this team. It may already be entered in a tournament.'
      ),
  })

  const teams = teamsQuery.data ?? []
  const manageTeam = teams.find((t) => t.id === manageId)

  function handleDelete(team) {
    if (window.confirm(`Delete team "${team.name}"? This cannot be undone.`)) {
      removeTeam.mutate(team.id)
    }
  }

  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Season teams</h2>
          <p className="text-xs text-gray-500">
            Rosters are shared across every sport this year.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew(true)}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          New team
        </button>
      </div>

      {teamsQuery.isLoading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Members</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {teams.map((team) => (
                <tr key={team.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{team.name}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {team.members?.length ? (
                      <>
                        <span className="mr-2 inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                          {team.members.length}
                        </span>
                        {team.members
                          .map((m) => `${m.name}${m.is_captain ? ' (C)' : ''}`)
                          .join(', ')}
                      </>
                    ) : (
                      <span className="text-gray-400">No members yet</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setManageId(team.id)}
                        aria-label={`Manage ${team.name} roster`}
                        title="Manage roster"
                        className={`${iconBtn} hover:bg-indigo-50 hover:text-indigo-600`}
                      >
                        <IconPencil />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(team)}
                        disabled={removeTeam.isPending}
                        aria-label={`Delete ${team.name}`}
                        title="Delete team"
                        className={`${iconBtn} hover:bg-red-50 hover:text-red-600`}
                      >
                        <IconTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {teams.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-sm text-gray-400">
                    No teams yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showNew && <NewTeamModal seasonId={seasonId} onClose={() => setShowNew(false)} />}
      {manageTeam && (
        <TeamMembersModal
          team={manageTeam}
          seasonId={seasonId}
          onClose={() => setManageId(null)}
        />
      )}
    </section>
  )
}

// ============================================================
// Tournaments
// ============================================================

function NewTournamentModal({ seasonId, sports, referees, onClose }) {
  const queryClient = useQueryClient()
  const [sportId, setSportId] = useState('')
  const [format, setFormat] = useState('league')
  const [refereeId, setRefereeId] = useState('')
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: () =>
      api.createTournament({
        season_id: seasonId,
        sport_id: sportId,
        format,
        referee_id: refereeId || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments', seasonId] })
      onClose()
    },
    onError: (e) => setError(e.message || 'Could not create tournament'),
  })

  return (
    <Modal title="New tournament" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          setError('')
          mutation.mutate()
        }}
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Sport</label>
          <select
            className={modalFieldClass}
            value={sportId}
            onChange={(e) => setSportId(e.target.value)}
            required
          >
            <option value="">Select sport</option>
            {sports.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Format</label>
          <select
            className={modalFieldClass}
            value={format}
            onChange={(e) => setFormat(e.target.value)}
          >
            <option value="league">League</option>
            <option value="knockout">Knockout</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Referee</label>
          <select
            className={modalFieldClass}
            value={refereeId}
            onChange={(e) => setRefereeId(e.target.value)}
          >
            <option value="">Unassigned</option>
            {referees.map((r) => (
              <option key={r.id} value={r.id}>
                {r.username}
              </option>
            ))}
          </select>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={!sportId || mutation.isPending}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {mutation.isPending ? 'Creating...' : 'Create tournament'}
        </button>
        <Link to="/admin/sports" className="block text-center text-xs text-gray-500 hover:underline">
          Manage sports catalog
        </Link>
      </form>
    </Modal>
  )
}

function TournamentsSection({ seasonId }) {
  const queryClient = useQueryClient()
  const [showNew, setShowNew] = useState(false)

  const sportsQuery = useQuery({ queryKey: ['sports'], queryFn: api.fetchSports })
  const refereesQuery = useQuery({ queryKey: ['referees'], queryFn: api.fetchReferees })
  const tournamentsQuery = useQuery({
    queryKey: ['tournaments', seasonId],
    queryFn: () => api.fetchTournaments(seasonId),
  })

  const removeTournament = useMutation({
    mutationFn: (id) => api.deleteTournament(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tournaments', seasonId] }),
    onError: (e) => window.alert(e?.message || 'Could not delete this tournament.'),
  })

  const tournaments = tournamentsQuery.data ?? []

  function handleDelete(t) {
    if (
      window.confirm(
        `Delete the ${t.sport?.name ?? ''} tournament? Its teams, draws, matches and results will be removed.`
      )
    ) {
      removeTournament.mutate(t.id)
    }
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Tournaments</h2>
        <button
          type="button"
          onClick={() => setShowNew(true)}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          New tournament
        </button>
      </div>

      {tournamentsQuery.isLoading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Sport</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Referee</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tournaments.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">
                    <Link
                      to={`/admin/tournaments/${t.id}`}
                      className="text-indigo-600 hover:underline"
                    >
                      {t.sport?.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 capitalize text-gray-600">{t.format}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={t.status} />
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {t.referee ? t.referee.username : <span className="text-gray-400">Unassigned</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(t)}
                        disabled={removeTournament.isPending}
                        aria-label={`Delete ${t.sport?.name ?? 'tournament'}`}
                        title="Delete tournament"
                        className={`${iconBtn} hover:bg-red-50 hover:text-red-600`}
                      >
                        <IconTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {tournaments.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-400">
                    No tournaments yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showNew && (
        <NewTournamentModal
          seasonId={seasonId}
          sports={sportsQuery.data ?? []}
          referees={refereesQuery.data ?? []}
          onClose={() => setShowNew(false)}
        />
      )}
    </section>
  )
}

// ============================================================

export default function SeasonDetailPage() {
  const { seasonId } = useParams()
  const seasonsQuery = useQuery({ queryKey: ['seasons'], queryFn: api.fetchSeasons })
  const season = seasonsQuery.data?.find((s) => s.id === seasonId)

  return (
    <div>
      <Link to="/admin" className="text-sm text-indigo-600 hover:underline">
        &larr; Seasons
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-semibold text-gray-900">{season?.label ?? 'Season'}</h1>

      <TeamsSection seasonId={seasonId} />
      <TournamentsSection seasonId={seasonId} />
    </div>
  )
}
