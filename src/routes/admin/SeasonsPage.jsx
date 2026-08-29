import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '../../lib/api'

export default function SeasonsPage() {
  const queryClient = useQueryClient()
  const year = new Date().getFullYear()
  const [label, setLabel] = useState('')

  const { data: seasons, isLoading } = useQuery({ queryKey: ['seasons'], queryFn: api.fetchSeasons })

  const createMutation = useMutation({
    mutationFn: () => api.createSeason({ year: Number(year), label: label.trim() || `${year} Season` }),
    onSuccess: () => {
      setLabel('')
      queryClient.invalidateQueries({ queryKey: ['seasons'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.deleteSeason(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['seasons'] }),
    onError: (err) =>
      window.alert(err?.message || 'Could not delete the season. It may still have tournaments.'),
  })

  function handleDelete(season) {
    if (window.confirm(`Delete "${season.label}"? This cannot be undone.`)) {
      deleteMutation.mutate(season.id)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Seasons</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex flex-wrap gap-2 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Year</label>
          <input
            type="number"
            className="rounded-lg border border-gray-300 bg-gray-50 text-gray-900 px-3 py-1.5 text-sm w-28"
            value={year}
            readOnly
          />
        </div>
        <div className="flex-1 min-w-[160px]">
          <label className="block text-xs text-gray-500 mb-1">Label</label>
          <input
            className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
            placeholder={`${year} Season`}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
        <button
          onClick={() => createMutation.mutate()}
          disabled={createMutation.isPending}
          className="rounded-lg bg-indigo-600 text-white px-4 py-1.5 text-sm disabled:opacity-50"
        >
          Create season
        </button>
      </div>

      {isLoading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {(seasons ?? []).map((season) => (
            <div
              key={season.id}
              className="relative bg-white rounded-xl border border-gray-200 hover:border-indigo-400"
            >
              <Link to={`/admin/seasons/${season.id}`} className="block p-4 pr-12">
                <div className="font-semibold text-gray-900">{season.label}</div>
                <div className="text-sm text-gray-500">
                  {season.year} · {season.status}
                </div>
              </Link>
              <button
                type="button"
                onClick={() => handleDelete(season)}
                disabled={deleteMutation.isPending}
                aria-label={`Delete ${season.label}`}
                title="Delete season"
                className="absolute top-3 right-3 rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              >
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
              </button>
            </div>
          ))}
          {(seasons ?? []).length === 0 && <p className="text-gray-400 text-sm">No seasons yet.</p>}
        </div>
      )}
    </div>
  )
}
