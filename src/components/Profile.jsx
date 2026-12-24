import { useState } from 'react'

const GOALS = [
  { key: 'steps', label: 'Steps', unit: 'steps', min: 100, max: 100000 },
  { key: 'moveMinutes', label: 'Move Minutes', unit: 'min', min: 1, max: 600 },
  { key: 'heartPoints', label: 'Heart Points', unit: 'pts', min: 1, max: 600 },
]
const BODY = [
  { key: 'weight', label: 'Weight', unit: 'kg', min: 25, max: 350, decimals: true },
  { key: 'height', label: 'Height', unit: 'cm', min: 90, max: 250, decimals: true },
]
const FIELDS = [...GOALS, ...BODY]

const isValid = (field, text) => {
  const n = Number(text)
  return (
    text !== '' && n >= field.min && n <= field.max && (field.decimals || Number.isInteger(n))
  )
}

export default function Profile({ goals, profile, onSave, onLoadSample, onClear }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map((f) => [f.key, String({ ...goals, ...profile }[f.key])])),
  )
  const [submitted, setSubmitted] = useState(false)

  function submit(e) {
    e.preventDefault()
    setSubmitted(true)
    if (!FIELDS.every((f) => isValid(f, values[f.key]))) return
    const pick = (fields) =>
      Object.fromEntries(fields.map((f) => [f.key, Number(values[f.key])]))
    onSave({ goals: pick(GOALS), profile: pick(BODY) })
  }

  const renderField = (f) => {
    const bad = submitted && !isValid(f, values[f.key])
    return (
      <div key={f.key}>
        <label htmlFor={f.key} className="mb-2 block text-sm font-medium text-muted">
          {f.label}
        </label>
        <div className="relative">
          <input
            id={f.key}
            type="number"
            step={f.decimals ? 'any' : 1}
            inputMode={f.decimals ? 'decimal' : 'numeric'}
            className="field pr-14 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            value={values[f.key]}
            onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
            aria-invalid={bad}
            aria-describedby={`${f.key}-error`}
          />
          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-muted">
            {f.unit}
          </span>
        </div>
        <p id={`${f.key}-error`} role="alert" className="text-sm text-danger">
          {bad &&
            `Enter a ${f.decimals ? '' : 'whole '}number from ${f.min} to ${f.max.toLocaleString()}.`}
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <form onSubmit={submit} noValidate className="space-y-5">
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">Daily goals</h2>
          <div className="grid gap-4 sm:grid-cols-3">{GOALS.map(renderField)}</div>
        </section>
        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">About you</h2>
          <p className="mt-1 mb-4 text-sm text-muted">
            Weight sets your calorie estimates, and height sets your stride length. Workouts you
            already logged keep their original numbers.
          </p>
          <div className="grid grid-cols-2 gap-4">{BODY.map(renderField)}</div>
        </section>
        <button type="submit" className="btn-primary w-full sm:w-auto">
          Save goals and profile
        </button>
      </form>

      <section className="card p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Your data</h2>
        <p className="mt-1 mb-3 text-sm text-muted">
          Everything is stored in this browser only. The app starts with a week of sample
          activity; clear it when you’re ready to track your own.
        </p>
        <div className="-ml-5 flex flex-wrap">
          <button type="button" className="btn-quiet text-danger" onClick={onClear}>
            Clear activity
          </button>
          <button type="button" className="btn-quiet" onClick={onLoadSample}>
            Load sample week
          </button>
        </div>
      </section>
    </div>
  )
}
