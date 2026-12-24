import { Pencil, Trash2 } from 'lucide-react'
import { ACTIVITIES, formatKm } from '../lib/fitness'
import { findExercise } from '../lib/exercises'
import { timeLabel } from '../lib/dates'

export default function ActivityItem({ log, when, onEdit, onDelete }) {
  const Icon = ACTIVITIES[log.type].icon
  const title = findExercise(log.exercise)?.name ?? log.type
  const name = `${title}, ${when ?? timeLabel(log.time)}`
  return (
    <li className="flex items-center gap-3 py-3 pr-2 pl-4 sm:gap-4 sm:pl-5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-move-soft text-move">
        <Icon size={22} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">
          {when ?? timeLabel(log.time)} · {log.intensity}
        </p>
        <p className="flex flex-wrap gap-x-3 text-sm text-muted">
          <span>{log.duration} min</span>
          <span>{log.heartPoints} pts</span>
          <span>{log.calories} kcal</span>
          {log.distance > 0 && <span>{formatKm(log.distance)} km</span>}
        </p>
      </div>
      {onEdit && (
        <div className="flex">
          <button
            type="button"
            className="btn-icon"
            onClick={() => onEdit(log)}
            aria-label={`Edit ${name}`}
          >
            <Pencil size={18} />
          </button>
          <button
            type="button"
            className="btn-icon hover:text-danger"
            onClick={() => onDelete(log)}
            aria-label={`Delete ${name}`}
          >
            <Trash2 size={18} />
          </button>
        </div>
      )}
    </li>
  )
}
