import { useState } from 'react'
import { Check, Pause, Play } from 'lucide-react'
import Sheet from './Sheet'
import { IntensityPicker, TypePicker } from './ActivityPickers'
import { POINTS_PER_MINUTE, calculateActivity, caloriesBurned, formatKm } from '../lib/fitness'
import { MAX_WORKOUT_MS, MIN_WORKOUT_MS, formatClock, useElapsed } from '../lib/workout'

const RADIUS = 104
const LENGTH = 2 * Math.PI * RADIUS

function Setup({ profile, preset, onStart }) {
  const [type, setType] = useState(preset?.type ?? 'Walking')
  const [intensity, setIntensity] = useState(preset?.intensity ?? 'Moderate')
  const points = POINTS_PER_MINUTE[intensity]
  const calories = caloriesBurned({ type, intensity, duration: 1 }, profile)

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        onStart(type, intensity)
      }}
    >
      <TypePicker value={type} onChange={setType} />
      <IntensityPicker value={intensity} onChange={setIntensity} />
      <p className="text-sm text-muted">
        Each minute burns about {Math.round(calories)} kcal and earns{' '}
        {points === 0 ? 'no Heart Points' : `${points} Heart Point${points === 1 ? '' : 's'}`}.
      </p>
      <button type="submit" className="btn-primary w-full">
        <Play size={20} aria-hidden="true" />
        Start
      </button>
    </form>
  )
}

function Live({ workout, profile, onPause, onResume, onFinish, onDiscard }) {
  const elapsed = useElapsed(workout)
  const paused = workout.runningSince === null
  const atLimit = elapsed >= MAX_WORKOUT_MS
  const canSave = elapsed >= MIN_WORKOUT_MS
  const session = { ...workout, duration: elapsed / 60_000 }
  const { heartPoints, distance } = calculateActivity(session, profile)
  const calories = Math.floor(caloriesBurned(session, profile) * 10) / 10

  let hint = 'You can close this; the timer keeps going.'
  if (atLimit) hint = 'The timer stops at 10 hours. Finish to save this workout.'
  else if (!canSave) hint = 'You can save once you reach 1 minute.'
  else if (paused) hint = 'Paused. Resume when you’re ready.'

  return (
    <div className="space-y-5">
      <div className="relative mx-auto w-56">
        {/* The ring completes one lap per minute. */}
        <svg viewBox="0 0 220 220" fill="none" strokeWidth="10" aria-hidden="true">
          <circle cx="110" cy="110" r={RADIUS} stroke="var(--color-move-soft)" />
          <circle
            cx="110"
            cy="110"
            r={RADIUS}
            stroke={paused ? 'var(--color-muted)' : 'var(--color-move)'}
            strokeDasharray={LENGTH}
            strokeDashoffset={LENGTH * (1 - (elapsed % 60_000) / 60_000)}
            transform="rotate(-90 110 110)"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span role="timer" className="text-5xl font-semibold tracking-tight tabular-nums">
            {formatClock(elapsed)}
          </span>
          <span className="mt-1 text-sm text-muted">
            {paused ? 'Paused' : `${workout.intensity} intensity`}
          </span>
        </div>
      </div>

      <dl className="grid grid-cols-3 rounded-xl bg-canvas py-3 text-center">
        {[
          ['Heart Points', heartPoints],
          [
            'Calories',
            calories.toLocaleString(undefined, {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }),
          ],
          ['Distance', distance ? `${formatKm(distance)} km` : '–'],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="text-center text-sm text-muted">{hint}</p>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="btn-outline disabled:opacity-50"
          onClick={paused ? onResume : onPause}
          disabled={atLimit}
        >
          {paused ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button
          type="button"
          className="btn-primary disabled:opacity-50"
          onClick={onFinish}
          disabled={!canSave}
        >
          <Check size={20} aria-hidden="true" />
          Finish
        </button>
      </div>
      <button type="button" className="btn-quiet w-full text-danger" onClick={onDiscard}>
        Discard workout
      </button>
    </div>
  )
}

export default function WorkoutModal({ workout, profile, preset, onStart, onClose, ...actions }) {
  return (
    <Sheet title={workout ? workout.type : 'Start workout'} onClose={onClose}>
      {workout ? (
        <Live workout={workout} profile={profile} {...actions} />
      ) : (
        <Setup profile={profile} preset={preset} onStart={onStart} />
      )}
    </Sheet>
  )
}
