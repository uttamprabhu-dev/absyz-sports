import { useEffect, useState } from 'react'
import Modal, { modalFieldClass } from './Modal.jsx'

export default function MatchEditor({ match, onSave, onClose }) {
  const [status, setStatus] = useState(match.status)
  const [scoreA, setScoreA] = useState(match.score_a ?? '')
  const [scoreB, setScoreB] = useState(match.score_b ?? '')
  const [winnerId, setWinnerId] = useState(match.winner_team_id ?? '')

  useEffect(() => {
    setStatus(match.status)
    setScoreA(match.score_a ?? '')
    setScoreB(match.score_b ?? '')
    setWinnerId(match.winner_team_id ?? '')
  }, [match])

  const canPickWinner = Boolean(match.team_a_id && match.team_b_id)
  const needsWinner = status === 'completed' || status === 'walkover'

  function handleSave() {
    onSave({
      status,
      score_a: scoreA === '' ? null : Number(scoreA),
      score_b: scoreB === '' ? null : Number(scoreB),
      winner_team_id: needsWinner ? winnerId || null : null,
    })
  }

  return (
    <Modal
      title={`${match.round_label} · Match ${match.match_number}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
          <div>
            <label className="mb-1 block truncate text-xs font-medium text-gray-600">
              {match.team_a?.name ?? 'Team A'}
            </label>
            <input
              type="number"
              className={`${modalFieldClass} text-center text-lg`}
              value={scoreA}
              onChange={(e) => setScoreA(e.target.value)}
            />
          </div>
          <span className="pb-2 text-sm font-medium text-gray-400">vs</span>
          <div>
            <label className="mb-1 block truncate text-right text-xs font-medium text-gray-600">
              {match.team_b?.name ?? 'Team B'}
            </label>
            <input
              type="number"
              className={`${modalFieldClass} text-center text-lg`}
              value={scoreB}
              onChange={(e) => setScoreB(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Status</label>
          <select
            className={modalFieldClass}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="scheduled">Scheduled</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="walkover">Walkover</option>
          </select>
        </div>

        {needsWinner && canPickWinner && (
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Winner</label>
            <select
              className={modalFieldClass}
              value={winnerId}
              onChange={(e) => setWinnerId(e.target.value)}
            >
              <option value="">Select winner</option>
              <option value={match.team_a_id}>{match.team_a?.name}</option>
              <option value={match.team_b_id}>{match.team_b?.name}</option>
            </select>
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Save
          </button>
        </div>
      </div>
    </Modal>
  )
}
