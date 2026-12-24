import { addDays, dayKey, timeKey } from './dates'
import { ACTIVITIES, INTENSITIES, calculateActivity } from './fitness'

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
  return { goals: DEFAULT_GOALS, profile: DEFAULT_PROFILE, daily, logs }
}

const isNumber = (n) => Number.isFinite(n) && n >= 0
const isLog = (l) =>
  l &&
  Object.hasOwn(ACTIVITIES, l.type) &&
  INTENSITIES.includes(l.intensity) &&
  typeof l.id === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(l.date) &&
  /^\d\d:\d\d$/.test(l.time) &&
  [l.duration, l.heartPoints, l.calories, l.steps, l.distance].every(isNumber)

export function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved && Array.isArray(saved.logs)) {
      return {
        goals: { ...DEFAULT_GOALS, ...saved.goals },
        profile: { ...DEFAULT_PROFILE, ...saved.profile },
        daily: saved.daily ?? {},
        logs: saved.logs.filter(isLog),
      }
    }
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
