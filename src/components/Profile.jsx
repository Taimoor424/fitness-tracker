import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { readBackup } from '../lib/storage'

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

const toText = (goals, profile) =>
  Object.fromEntries(FIELDS.map((f) => [f.key, String({ ...goals, ...profile }[f.key])]))

export default function Profile({
  goals,
  profile,
  onSave,
  onExport,
  onImport,
  onLoadSample,
  onClear,
}) {
  const [values, setValues] = useState(() => toText(goals, profile))
  const [submitted, setSubmitted] = useState(false)
  const [importError, setImportError] = useState('')
  const fileInput = useRef(null)

  // Refill the form when an import (or its undo) replaces the saved values.
  const [shown, setShown] = useState({ goals, profile })
  if (shown.goals !== goals || shown.profile !== profile) {
    setShown({ goals, profile })
    setValues(toText(goals, profile))
    setSubmitted(false)
  }

  async function importFile(e) {
    const file = e.target.files[0]
    e.target.value = '' // so choosing the same file again still fires
    if (!file) return
    setImportError('')
    try {
      onImport(await readBackup(file))
    } catch (error) {
      setImportError(error.message)
    }
  }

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
          Everything is stored in this browser only, so export a backup now and then. Importing
          a backup replaces your current activity, goals and profile.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-outline" onClick={onExport}>
            <Download size={18} aria-hidden="true" />
            Export backup
          </button>
          <button type="button" className="btn-outline" onClick={() => fileInput.current.click()}>
            <Upload size={18} aria-hidden="true" />
            Import backup
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            hidden
            aria-label="Backup file"
            onChange={importFile}
          />
        </div>
        <p role="alert" className="mt-2 text-sm text-danger">
          {importError}
        </p>

        <p className="mt-4 border-t border-line pt-4 text-sm text-muted">
          The app starts with a week of sample activity. Clear it when you’re ready to track your
          own.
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
