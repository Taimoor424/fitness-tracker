import { useState } from 'react'
import ActivityItem from './ActivityItem'
import { ACTIVITIES } from '../lib/fitness'
import { dayLabel } from '../lib/dates'

export default function History({ logs, today, onEdit, onDelete, onLog }) {
  const [filter, setFilter] = useState('All')
  const shown = filter === 'All' ? logs : logs.filter((l) => l.type === filter)

  const days = []
  for (const log of shown) {
    if (days.at(-1)?.date !== log.date) days.push({ date: log.date, logs: [] })
    days.at(-1).logs.push(log)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by activity">
        {['All', ...Object.keys(ACTIVITIES)].map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            onClick={() => setFilter(name)}
            className="h-10 rounded-full border border-line bg-white px-4 text-sm font-medium text-muted hover:text-ink aria-pressed:border-move aria-pressed:bg-move-soft aria-pressed:text-move-dark"
          >
            {name}
          </button>
        ))}
      </div>

      {days.map((day) => (
        <section key={day.date}>
          <div className="mb-2 flex justify-between px-1 text-sm">
            <h2 className="font-semibold">{dayLabel(day.date, today)}</h2>
            <p className="text-muted">{day.logs.reduce((n, l) => n + l.duration, 0)} min</p>
          </div>
          <ul className="card divide-y divide-line overflow-hidden">
            {day.logs.map((log) => (
              <ActivityItem key={log.id} log={log} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </ul>
        </section>
      ))}

      {!days.length && (
        <div className="card px-6 py-12 text-center">
          <p className="font-semibold">
            {filter === 'All' ? 'No activities yet' : `No ${filter.toLowerCase()} logged yet`}
          </p>
          <p className="mt-1 mb-5 text-muted">Workouts you log will show up here by day.</p>
          <button type="button" className="btn-primary" onClick={onLog}>
            Log activity
          </button>
        </div>
      )}
    </div>
  )
}
