function TeamLine({ team, score, winner }) {
  return (
    <div className={`flex justify-between text-sm ${winner ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
      <span>{team ? team.name : 'TBD'}</span>
      {score != null && <span>{score}</span>}
    </div>
  )
}

export default function BracketView({ matches, teamsById, onSelectMatch }) {
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b)

  return (
    <div className="flex gap-6 overflow-x-auto pb-4">
      {rounds.map((r) => {
        const roundMatches = matches.filter((m) => m.round === r).sort((a, b) => a.match_number - b.match_number)
        return (
          <div key={r} className="flex flex-col justify-around gap-4 min-w-[220px]">
            <h3 className="text-xs font-semibold uppercase text-gray-400 text-center">
              {roundMatches[0]?.round_label ?? `Round ${r}`}
            </h3>
            {roundMatches.map((m) => {
              const teamA = m.team_a ?? teamsById?.[m.team_a_id]
              const teamB = m.team_b ?? teamsById?.[m.team_b_id]
              const clickable = Boolean(onSelectMatch)
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={!clickable}
                  onClick={() => onSelectMatch?.(m)}
                  className={`text-left rounded-lg border border-gray-200 bg-white shadow-sm p-3 ${
                    clickable ? 'hover:border-indigo-400 cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <TeamLine team={teamA} score={m.score_a} winner={m.winner_team_id === m.team_a_id} />
                  <div className="h-px bg-gray-100 my-1" />
                  <TeamLine team={teamB} score={m.score_b} winner={m.winner_team_id === m.team_b_id} />
                  <div className="mt-1 text-[10px] uppercase tracking-wide text-gray-400">
                    {m.status.replace('_', ' ')}
                  </div>
                </button>
              )
            })}
          </div>
        )
      })}
      {rounds.length === 0 && <p className="text-gray-400 text-sm">No bracket yet.</p>}
    </div>
  )
}
