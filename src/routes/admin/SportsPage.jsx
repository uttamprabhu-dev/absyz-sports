import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '../../lib/api'

export default function SportsPage() {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const { data: sports, isLoading } = useQuery({ queryKey: ['sports'], queryFn: api.fetchSports })

  const createMutation = useMutation({
    mutationFn: () => api.createSport({ name: name.trim() }),
    onSuccess: () => {
      setName('')
      queryClient.invalidateQueries({ queryKey: ['sports'] })
    },
  })

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Sports</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex gap-2">
        <input
          className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
          placeholder="e.g. Chess"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          onClick={() => createMutation.mutate()}
          disabled={!name.trim() || createMutation.isPending}
          className="rounded-lg bg-indigo-600 text-white px-4 py-1.5 text-sm disabled:opacity-50"
        >
          Add sport
        </button>
      </div>

      {isLoading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <ul className="grid sm:grid-cols-3 gap-3">
          {(sports ?? []).map((s) => (
            <li key={s.id} className="bg-white rounded-xl border border-gray-200 p-4 font-medium text-gray-900">
              {s.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
