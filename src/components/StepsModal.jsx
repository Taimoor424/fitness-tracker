import { useState } from 'react'
import Sheet from './Sheet'

export default function StepsModal({ steps, onSave, onClose }) {
  const [value, setValue] = useState(String(steps))
  const [submitted, setSubmitted] = useState(false)
  const n = Number(value)
  const ok = value !== '' && Number.isInteger(n) && n >= 0 && n <= 100000

  return (
    <Sheet title="Today’s everyday steps" onClose={onClose}>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          setSubmitted(true)
          if (ok) onSave(n)
        }}
      >
        <div>
          <label htmlFor="steps" className="mb-2 block text-sm text-muted">
            Steps outside logged workouts. Walks and runs you log are added on top.
          </label>
          <input
            id="steps"
            type="number"
            inputMode="numeric"
            className="field"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={submitted && !ok}
            aria-describedby="steps-error"
          />
          <p id="steps-error" role="alert" className="text-sm text-danger">
            {submitted && !ok && 'Enter a whole number from 0 to 100,000.'}
          </p>
        </div>
        <button type="submit" className="btn-primary w-full">
          Save steps
        </button>
      </form>
    </Sheet>
  )
}
