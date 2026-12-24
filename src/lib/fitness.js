import { Bike, Dumbbell, Flower2, Footprints, Zap } from 'lucide-react'

export const INTENSITIES = ['Light', 'Moderate', 'Vigorous']

// WHO-style weighting: moderate minutes earn 1 point, vigorous minutes earn 2.
export const POINTS_PER_MINUTE = { Light: 0, Moderate: 1, Vigorous: 2 }

// met: energy cost by intensity. cadence: steps/min. stride: fraction of height.
// speed: km/h, for activities that cover distance without steps.
export const ACTIVITIES = {
  Walking: {
    icon: Footprints,
    met: { Light: 2.8, Moderate: 3.8, Vigorous: 5 },
    cadence: { Light: 90, Moderate: 110, Vigorous: 130 },
    stride: 0.414,
  },
  Running: {
    icon: Zap,
    met: { Light: 7, Moderate: 9.8, Vigorous: 11.8 },
    cadence: { Light: 150, Moderate: 162, Vigorous: 175 },
    stride: 0.6,
  },
  Cycling: {
    icon: Bike,
    met: { Light: 4, Moderate: 7, Vigorous: 10 },
    speed: { Light: 14, Moderate: 20, Vigorous: 27 },
  },
  'Gym Workout': {
    icon: Dumbbell,
    met: { Light: 3, Moderate: 5, Vigorous: 7 },
  },
  Yoga: {
    icon: Flower2,
    met: { Light: 2.3, Moderate: 3.3, Vigorous: 4.5 },
  },
}

const strideKm = (heightCm, fraction) => (heightCm * fraction) / 100_000

export const caloriesBurned = ({ type, intensity, duration }, profile) =>
  (ACTIVITIES[type].met[intensity] * profile.weight * duration) / 60

// duration is in minutes and may be fractional (live workouts).
export function calculateActivity({ type, intensity, duration }, profile) {
  const activity = ACTIVITIES[type]
  const steps = activity.cadence ? Math.round(activity.cadence[intensity] * duration) : 0
  let distance = 0
  if (activity.stride) distance = steps * strideKm(profile.height, activity.stride)
  else if (activity.speed) distance = (activity.speed[intensity] * duration) / 60

  return {
    heartPoints: Math.floor(POINTS_PER_MINUTE[intensity] * duration),
    calories: Math.round(caloriesBurned({ type, intensity, duration }, profile)),
    steps,
    distance: Math.round(distance * 100) / 100,
  }
}

// Everyday steps (outside workouts) plus everything logged that day.
export function dayTotals(state, day) {
  const everyday = state.daily[day]?.steps ?? 0
  const everydayKm = everyday * strideKm(state.profile.height, ACTIVITIES.Walking.stride)
  const totals = {
    steps: everyday,
    distance: everydayKm,
    calories: everydayKm * state.profile.weight * 0.53, // net kcal per kg per km walked
    moveMinutes: 0,
    heartPoints: 0,
  }
  for (const log of state.logs) {
    if (log.date !== day) continue
    totals.steps += log.steps
    totals.distance += log.distance
    totals.calories += log.calories
    totals.moveMinutes += log.duration
    totals.heartPoints += log.heartPoints
  }
  totals.calories = Math.round(totals.calories)
  return totals
}

export const METRICS = {
  steps: { label: 'Steps', unit: 'steps', color: 'var(--color-steps)' },
  moveMinutes: { label: 'Move Minutes', unit: 'min', color: 'var(--color-move)' },
  heartPoints: { label: 'Heart Points', unit: 'pts', color: 'var(--color-heart)' },
  calories: { label: 'Calories', unit: 'kcal', color: 'var(--color-energy)' },
}

export const formatNumber = (n) => Math.round(n).toLocaleString()
export const formatKm = (n) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
