import { useEffect, useRef } from 'react'
import { Check, Pause } from 'lucide-react'
import { ACTIVITIES } from '../lib/fitness'
import { findExercise } from '../lib/exercises'
import { phaseAt } from '../lib/plan'
import { beep } from '../lib/sound'
import { formatClock, useElapsed } from '../lib/workout'

const PHASE_LABEL = { ready: 'Get ready', rest: 'Rest', done: 'Done, tap to save' }

// Beeps for the last three seconds of each phase and when the next one starts.
function useBeeps(phase, running) {
  const last = useRef(null)
  const seconds = phase ? Math.ceil(phase.leftMs / 1000) : null
  const step = phase ? `${phase.kind}${phase.round}` : null
  useEffect(() => {
    const before = last.current
    last.current = step
    if (!running || !step) return
    if (before && before !== step) beep(step.startsWith('done') ? 1320 : 990, 0.5)
    else if (seconds <= 3) beep(660, 0.15)
  }, [step, seconds, running])
}

// Phones would otherwise switch the screen off in the middle of a plank.
function useScreenAwake(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return
    let lock = null
    let ended = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (ended) lock.release()
      } catch {
        // Refused, for example on low battery.
      }
    }
    request()
    document.addEventListener('visibilitychange', request)
    return () => {
      ended = true
      document.removeEventListener('visibilitychange', request)
      lock?.release()
    }
  }, [on])
}

// Stays under the header on every page while a workout is in progress.
export default function WorkoutBar({ workout, onOpen }) {
  const elapsed = useElapsed(workout)
  const exercise = workout.exercise && findExercise(workout.exercise)
  const phase = exercise ? phaseAt(workout.plan, elapsed) : null
  const done = phase?.kind === 'done'
  const paused = workout.runningSince === null && !done
  useBeeps(phase, !paused)
  useScreenAwake(Boolean(exercise) && !paused && !done)

  const Icon = done ? Check : paused ? Pause : ACTIVITIES[workout.type].icon
  const status = paused
    ? 'Paused'
    : phase && (PHASE_LABEL[phase.kind] ?? `Round ${phase.round} of ${workout.plan.rounds}`)

  return (
    <div className="mx-auto max-w-6xl px-4 pb-2 sm:px-6">
      <button
        type="button"
        onClick={onOpen}
        className="flex h-12 w-full items-center gap-3 rounded-xl bg-move px-4 text-white hover:bg-move-dark"
      >
        <Icon size={20} className="shrink-0" aria-hidden="true" />
        <span className="truncate font-semibold">{exercise ? exercise.name : workout.type}</span>
        {status && <span className="shrink-0">{status}</span>}
        {!done && (
          <span className="ml-auto text-lg font-semibold tabular-nums">
            {formatClock(phase ? Math.ceil(phase.leftMs / 1000) * 1000 : elapsed)}
          </span>
        )}
        <span className="sr-only">Open workout</span>
      </button>
    </div>
  )
}
