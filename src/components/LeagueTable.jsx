const COLS = [
  { key: 'played', label: 'P', title: 'Played' },
  { key: 'won', label: 'W', title: 'Won' },
  { key: 'lost', label: 'L', title: 'Lost' },
  { key: 'drawn', label: 'D', title: 'Drawn' },
]

export default function LeagueTable({ standings }) {
  const sorted = [...standings].sort((a, b) => b.points - a.points || b.won - a.won)

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
            <th className="px-3 py-2.5 text-center">#</th>
            <th className="px-3 py-2.5">Team</th>
            {COLS.map((c) => (
              <th key={c.key} className="px-3 py-2.5 text-center" title={c.title}>
                {c.label}
              </th>
            ))}
            <th className="px-3 py-2.5 text-center">Pts</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {sorted.map((row, i) => (
            <tr key={row.team_id} className={i === 0 ? 'bg-amber-50/50' : 'hover:bg-gray-50'}>
              <td className="px-3 py-2.5 text-center">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    i === 0 ? 'bg-amber-400 text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {i + 1}
                </span>
              </td>
              <td className="px-3 py-2.5 font-medium text-gray-900">{row.team_name}</td>
              {COLS.map((c) => (
                <td key={c.key} className="px-3 py-2.5 text-center text-gray-600">
                  {row[c.key]}
                </td>
              ))}
              <td className="px-3 py-2.5 text-center font-semibold text-gray-900">{row.points}</td>
            </tr>
          ))}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-8 text-center text-gray-400">
                No standings yet
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
