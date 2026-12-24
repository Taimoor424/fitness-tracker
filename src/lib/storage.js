import { addDays, dayKey, parseDay, timeKey } from './dates'
import { ACTIVITIES, INTENSITIES, calculateActivity } from './fitness'
import { findExercise } from './exercises'
import { isPlan } from './plan'

const KEY = 'fitness-tracker:v1'

export const DEFAULT_GOALS = { steps: 8000, moveMinutes: 30, heartPoints: 20 }
export const DEFAULT_PROFILE = { weight: 70, height: 172 }

export const newId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

// [days ago, everyday steps, workouts as [type, intensity, minutes, time]]
const SAMPLE = [
  [6, 4820, [['Walking', 'Moderate', 24, '08:10']]],
  [5, 3960, [['Running', 'Vigorous', 22, '06:45'], ['Yoga', 'Light', 15, '20:30']]],
  [4, 5410, [['Gym Workout', 'Moderate', 45, '18:15']]],
  [3, 6130, [['Walking', 'Light', 18, '13:05']]],
  [2, 3280, [['Cycling', 'Moderate', 40, '17:40']]],
  [1, 4490, [['Running', 'Moderate', 28, '07:00'], ['Walking', 'Light', 12, '19:20']]],
  [0, 3150, [['Walking', 'Moderate', 16, '07:30']]],
]

export function sampleState() {
  const today = dayKey()
  const now = timeKey()
  const daily = {}
  const logs = []
  for (const [ago, steps, workouts] of SAMPLE) {
    const date = addDays(today, -ago)
    daily[date] = { steps }
    for (const [type, intensity, duration, time] of workouts) {
      const entry = { type, intensity, duration }
      logs.push({
        id: newId(),
        ...entry,
        date,
        time: ago === 0 && time > now ? now : time,
        ...calculateActivity(entry, DEFAULT_PROFILE),
      })
    }
  }
  return { goals: DEFAULT_GOALS, profile: DEFAULT_PROFILE, daily, logs, plans: {} }
}

const isNumber = (n) => Number.isFinite(n) && n >= 0
const isDay = (d) =>
  typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && dayKey(parseDay(d)) === d
const isLog = (l) =>
  l &&
  Object.hasOwn(ACTIVITIES, l.type) &&
  INTENSITIES.includes(l.intensity) &&
  typeof l.id === 'string' &&
  isDay(l.date) &&
  /^([01]\d|2[0-3]):[0-5]\d$/.test(l.time) &&
  [l.duration, l.heartPoints, l.calories, l.steps, l.distance].every(isNumber)

// Known keys only, falling back to the default for anything missing or unusable.
const positiveNumbers = (values, defaults) =>
  Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => {
      const n = values?.[key]
      return [key, isNumber(n) && n > 0 ? n : fallback]
    }),
  )

// Turns untrusted JSON into a usable state, or null if it isn't one.
function parseState(raw) {
  if (!raw || !Array.isArray(raw.logs)) return null
  const byId = new Map(raw.logs.filter(isLog).map((log) => [log.id, log]))
  return {
    goals: positiveNumbers(raw.goals, DEFAULT_GOALS),
    profile: positiveNumbers(raw.profile, DEFAULT_PROFILE),
    daily: Object.fromEntries(
      Object.entries(raw.daily ?? {})
        .filter(([day, entry]) => isDay(day) && isNumber(entry?.steps))
        .map(([day, { steps }]) => [day, { steps }]),
    ),
    logs: [...byId.values()],
    // Exercise timers the user has adjusted, by exercise id.
    plans: Object.fromEntries(
      Object.entries(raw.plans ?? {})
        .filter(([id, plan]) => findExercise(id) && isPlan(plan))
        .map(([id, { rounds, work, rest }]) => [id, { rounds, work, rest }]),
    ),
  }
}

export function loadState() {
  try {
    const saved = parseState(JSON.parse(localStorage.getItem(KEY)))
    if (saved) return saved
  } catch {
    // Unreadable or blocked storage: fall through to sample data.
  }
  return sampleState()
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

const APP_ID = 'fitness-tracker'
const BACKUP_VERSION = 1

export function downloadBackup(state) {
  const backup = {
    app: APP_ID,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    ...state,
  }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = `fitness-tracker-${dayKey()}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Resolves to { state, skipped }; rejects with a message fit to show the user.
export async function readBackup(file) {
  let raw
  try {
    raw = JSON.parse(await file.text())
  } catch {
    throw new Error('That file couldn’t be read. Choose a .json file exported from this app.')
  }
  const state = raw?.app === APP_ID ? parseState(raw) : null
  if (!state) throw new Error('That isn’t a Fitness Tracker backup. Nothing was changed.')
  if (raw.version > BACKUP_VERSION) {
    throw new Error('That backup is from a newer version of this app. Nothing was changed.')
  }
  return { state, skipped: raw.logs.length - state.logs.length }
}
