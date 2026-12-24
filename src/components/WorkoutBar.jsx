import { Pause } from 'lucide-react'
import { ACTIVITIES } from '../lib/fitness'
import { formatClock, useElapsed } from '../lib/workout'

// Stays under the header on every page while a workout is in progress.
export default function WorkoutBar({ workout, onOpen }) {
  const elapsed = useElapsed(workout)
  const paused = workout.runningSince === null
  const Icon = paused ? Pause : ACTIVITIES[workout.type].icon
  return (
    <div className="mx-auto max-w-6xl px-4 pb-2 sm:px-6">
      <button
        type="button"
        onClick={onOpen}
        className="flex h-12 w-full items-center gap-3 rounded-xl bg-move px-4 text-white hover:bg-move-dark"
      >
        <Icon size={20} aria-hidden="true" />
        <span className="font-semibold">{workout.type}</span>
        {paused && <span>Paused</span>}
        <span className="ml-auto text-lg font-semibold tabular-nums">{formatClock(elapsed)}</span>
        <span className="sr-only">Open workout</span>
      </button>
    </div>
  )
}
