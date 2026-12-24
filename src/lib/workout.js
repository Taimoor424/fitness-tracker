import { useEffect, useState } from 'react'
import { ACTIVITIES, INTENSITIES, calculateActivity } from './fitness'
import { dayKey, timeKey } from './dates'

const KEY = 'fitness-tracker:workout'
const MINUTE = 60_000

export const MIN_WORKOUT_MS = MINUTE
export const MAX_WORKOUT_MS = 600 * MINUTE // same limit as a manually logged activity

// A workout stores timestamps, not ticks, so it stays accurate through reloads,
// sleeping tabs and throttled timers. runningSince is null while paused.
export const startWorkout = (type, intensity, now = Date.now()) => ({
  type,
  intensity,
  startedAt: now,
  bankedMs: 0,
  runningSince: now,
})

export function elapsedMs(workout, now = Date.now()) {
  const current = workout.runningSince === null ? 0 : Math.max(0, now - workout.runningSince)
  return Math.min(workout.bankedMs + current, MAX_WORKOUT_MS)
}

export const pauseWorkout = (workout, now = Date.now()) => ({
  ...workout,
  bankedMs: elapsedMs(workout, now),
  runningSince: null,
})

export const resumeWorkout = (workout, now = Date.now()) => ({ ...workout, runningSince: now })

export function useElapsed(workout) {
  const [now, setNow] = useState(() => Date.now())
  const running = workout.runningSince !== null
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(timer)
  }, [running])
  return elapsedMs(workout, now)
}

// Whole minutes so far, or null without a workout. Re-renders once a minute.
export function useWorkoutMinutes(workout) {
  const read = () => (workout ? Math.floor(elapsedMs(workout) / MINUTE) : null)
  const [, refresh] = useState(null)
  useEffect(() => {
    if (!workout) return
    const timer = setInterval(
      () => refresh(Math.floor(elapsedMs(workout) / MINUTE)),
      1000,
    )
    return () => clearInterval(timer)
  }, [workout])
  return read()
}

// The log entry for a workout. Totals use the exact minutes given; the entry's
// duration is the completed minutes.
export function toLogEntry({ type, intensity, startedAt }, minutes, profile) {
  const started = new Date(startedAt)
  return {
    type,
    intensity,
    duration: Math.floor(minutes),
    date: dayKey(started),
    time: timeKey(started),
    ...calculateActivity({ type, intensity, duration: minutes }, profile),
  }
}

export function formatClock(ms) {
  const total = Math.floor(ms / 1000)
  const pad = (n) => String(n).padStart(2, '0')
  const hours = Math.floor(total / 3600)
  const rest = `${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`
  return hours ? `${hours}:${rest}` : rest
}

export function loadWorkout() {
  try {
    const w = JSON.parse(localStorage.getItem(KEY))
    const valid =
      w &&
      Object.hasOwn(ACTIVITIES, w.type) &&
      INTENSITIES.includes(w.intensity) &&
      Number.isFinite(w.startedAt) &&
      Number.isFinite(w.bankedMs) &&
      w.bankedMs >= 0 &&
      (w.runningSince === null || Number.isFinite(w.runningSince))
    return valid ? w : null
  } catch {
    return null
  }
}

export function saveWorkout(workout) {
  try {
    if (workout) localStorage.setItem(KEY, JSON.stringify(workout))
    else localStorage.removeItem(KEY)
  } catch {
    // App already warns when storage is blocked.
  }
}
