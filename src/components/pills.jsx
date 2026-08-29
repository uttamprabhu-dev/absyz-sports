const STATUS_STYLES = {
  setup: 'bg-gray-100 text-gray-600 ring-gray-200',
  lots_drawn: 'bg-amber-100 text-amber-700 ring-amber-200',
  in_progress: 'bg-sky-100 text-sky-700 ring-sky-200',
  completed: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
}

const pillBase =
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset'

export function StatusPill({ status }) {
  return (
    <span className={`${pillBase} ${STATUS_STYLES[status] ?? STATUS_STYLES.setup}`}>
      {String(status).replace('_', ' ')}
    </span>
  )
}

export function FormatPill({ format }) {
  const isLeague = format === 'league'
  return (
    <span
      className={`${pillBase} ${
        isLeague
          ? 'bg-violet-100 text-violet-700 ring-violet-200'
          : 'bg-indigo-100 text-indigo-700 ring-indigo-200'
      }`}
    >
      {format}
    </span>
  )
}
