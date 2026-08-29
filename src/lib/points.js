export function computeLeaguePositions(standings) {
  const sorted = [...standings].sort((a, b) => b.points - a.points || b.won - a.won)
  return sorted.map((s, i) => ({ team_id: s.team_id, position: i + 1 }))
}

// Winner = 1st, runner-up = 2nd, both semifinal losers tie for 3rd.
// No 3rd-place playoff in this MVP.
export function computeKnockoutPositions(matches) {
  const positions = []
  const final = matches.find((m) => m.round_label === 'Final')

  if (final && final.status === 'completed' && final.winner_team_id) {
    const loser = final.team_a_id === final.winner_team_id ? final.team_b_id : final.team_a_id
    positions.push({ team_id: final.winner_team_id, position: 1 })
    if (loser) positions.push({ team_id: loser, position: 2 })
  }

  const maxRound = Math.max(...matches.map((m) => m.round))
  const semiRound = maxRound - 1
  if (semiRound >= 1) {
    const semis = matches.filter((m) => m.round === semiRound && m.status === 'completed')
    const semiLosers = semis
      .map((m) => (m.winner_team_id === m.team_a_id ? m.team_b_id : m.team_a_id))
      .filter((id) => id && !positions.some((p) => p.team_id === id))
    semiLosers.forEach((id) => positions.push({ team_id: id, position: 3 }))
  }

  return positions
}
