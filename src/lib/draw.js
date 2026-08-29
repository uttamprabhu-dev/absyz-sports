export function shuffle(array) {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// Round-robin schedule via the circle method. Odd team counts get a bye
// (a null slot) rotated in like any other team.
export function buildLeagueMatches(teams) {
  const ids = shuffle(teams.map((t) => t.id))
  const rotation = ids.length % 2 !== 0 ? [...ids, null] : [...ids]
  const n = rotation.length
  const half = n / 2
  const matches = []
  let matchNumber = 1
  const arr = [...rotation]

  for (let round = 0; round < n - 1; round++) {
    for (let i = 0; i < half; i++) {
      const a = arr[i]
      const b = arr[n - 1 - i]
      if (a && b) {
        matches.push({
          id: crypto.randomUUID(),
          round: round + 1,
          round_label: `Round ${round + 1}`,
          match_number: matchNumber++,
          team_a_id: a,
          team_b_id: b,
          status: 'scheduled',
        })
      }
    }
    const fixed = arr[0]
    const rest = arr.slice(1)
    rest.unshift(rest.pop())
    arr.splice(0, arr.length, fixed, ...rest)
  }

  return matches
}

function nextPowerOfTwo(n) {
  let p = 1
  while (p < n) p *= 2
  return p
}

function roundLabel(round, totalRounds) {
  if (round === totalRounds) return 'Final'
  if (round === totalRounds - 1) return 'Semifinal'
  if (round === totalRounds - 2) return 'Quarterfinal'
  return `Round ${round}`
}

// Single-elimination bracket. Teams are shuffled, padded to the next power
// of two with byes, and every future round's empty matches are pre-created
// and linked via next_match_id/next_match_slot so completing a match can
// auto-advance the winner. Byes are resolved immediately since the whole
// bracket is built in memory before insert.
export function buildKnockoutMatches(teams) {
  const shuffled = shuffle(teams.map((t) => t.id))
  const size = nextPowerOfTwo(shuffled.length)
  const slots = [...shuffled]
  while (slots.length < size) slots.push(null)

  const totalRounds = Math.log2(size)
  let matchNumber = 1
  const rounds = []

  for (let r = 1; r <= totalRounds; r++) {
    const count = size / Math.pow(2, r)
    const roundMatches = []
    for (let i = 0; i < count; i++) {
      roundMatches.push({
        id: crypto.randomUUID(),
        round: r,
        round_label: roundLabel(r, totalRounds),
        match_number: matchNumber++,
        team_a_id: null,
        team_b_id: null,
        status: 'scheduled',
        winner_team_id: null,
        next_match_id: null,
        next_match_slot: null,
      })
    }
    rounds.push(roundMatches)
  }

  rounds[0].forEach((m, i) => {
    m.team_a_id = slots[i * 2]
    m.team_b_id = slots[i * 2 + 1]
  })

  for (let r = 0; r < rounds.length - 1; r++) {
    rounds[r].forEach((m, i) => {
      const next = rounds[r + 1][Math.floor(i / 2)]
      m.next_match_id = next.id
      m.next_match_slot = i % 2 === 0 ? 'a' : 'b'
    })
  }

  for (let r = 0; r < rounds.length; r++) {
    rounds[r].forEach((m) => {
      const a = m.team_a_id
      const b = m.team_b_id
      if ((a === null) !== (b === null)) {
        const winner = a ?? b
        m.status = 'completed'
        m.winner_team_id = winner
        if (m.next_match_id) {
          const next = rounds.flat().find((x) => x.id === m.next_match_id)
          if (next) {
            if (m.next_match_slot === 'a') next.team_a_id = winner
            else next.team_b_id = winner
          }
        }
      }
    })
  }

  return rounds.flat()
}
