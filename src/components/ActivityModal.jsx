import { useState } from 'react'
import Sheet from './Sheet'
import { IntensityPicker, TypePicker } from './ActivityPickers'
import { calculateActivity, formatKm } from '../lib/fitness'
import { dayKey, timeKey } from '../lib/dates'

const PRESETS = [15, 30, 45, 60]

export default function ActivityModal({ log, profile, onSave, onClose }) {
  const [type, setType] = useState(log?.type ?? 'Walking')
  const [intensity, setIntensity] = useState(log?.intensity ?? 'Moderate')
  const [minutes, setMinutes] = useState(String(log?.duration ?? 30))
  const [date, setDate] = useState(log?.date ?? dayKey())
  const [time, setTime] = useState(log?.time ?? timeKey())
  const [submitted, setSubmitted] = useState(false)

  const duration = Number(minutes)
  const durationOk = Number.isInteger(duration) && duration >= 1 && duration <= 600
  const whenOk = Boolean(date && time) && `${date}T${time}` <= `${dayKey()}T${timeKey()}`
  // Changing only the date or time keeps the numbers recorded for the workout.
  const unchanged =
    log && type === log.type && intensity === log.intensity && duration === log.duration
  const result = unchanged
    ? {
        heartPoints: log.heartPoints,
        calories: log.calories,
        steps: log.steps,
        distance: log.distance,
      }
    : calculateActivity({ type, intensity, duration: durationOk ? duration : 0 }, profile)

  function submit(e) {
    e.preventDefault()
    setSubmitted(true)
    if (!durationOk || !whenOk) return
    onSave({ type, intensity, duration, date, time, ...result })
  }

  return (
    <Sheet title={log ? 'Edit activity' : 'Log activity'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <TypePicker value={type} onChange={setType} />

        <div>
          <label htmlFor="duration" className="mb-2 block text-sm font-medium text-muted">
            Duration (minutes)
          </label>
          <div className="flex gap-2">
            <input
              id="duration"
              type="number"
              inputMode="numeric"
              min="1"
              max="600"
              className="field min-w-0 flex-1"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              aria-invalid={submitted && !durationOk}
              aria-describedby="duration-error"
            />
            {PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} minutes`}
                aria-pressed={duration === n}
                onClick={() => setMinutes(String(n))}
                className="h-12 w-12 shrink-0 rounded-xl border border-line text-sm font-medium text-muted hover:bg-canvas aria-pressed:border-move aria-pressed:bg-move-soft aria-pressed:text-move-dark"
              >
                {n}
              </button>
            ))}
          </div>
          <p id="duration-error" role="alert" className="text-sm text-danger">
            {submitted && !durationOk && 'Enter a whole number from 1 to 600.'}
          </p>
        </div>

        <IntensityPicker value={intensity} onChange={setIntensity} />

        <div>
          <div className="grid grid-cols-2 gap-3">
            <label className="min-w-0 text-sm font-medium text-muted">
              Date
              <input
                type="date"
                max={dayKey()}
                className="field mt-2"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={submitted && !whenOk}
              />
            </label>
            <label className="min-w-0 text-sm font-medium text-muted">
              Start time
              <input
                type="time"
                className="field mt-2"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                aria-invalid={submitted && !whenOk}
              />
            </label>
          </div>
          <p role="alert" className="text-sm text-danger">
            {submitted && !whenOk && 'Choose a date and time that isn’t in the future.'}
          </p>
        </div>

        <dl className="grid grid-cols-3 rounded-xl bg-canvas py-3 text-center" aria-live="polite">
          {[
            ['Heart Points', result.heartPoints],
            ['Calories', result.calories],
            ['Distance', result.distance ? `${formatKm(result.distance)} km` : '–'],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        <button type="submit" className="btn-primary w-full">
          {log ? 'Save changes' : 'Log activity'}
        </button>
      </form>
    </Sheet>
  )
}
