import { ACTIVITIES, INTENSITIES } from '../lib/fitness'

export function TypePicker({ value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-muted">Activity</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {Object.entries(ACTIVITIES).map(([name, { icon: Icon }]) => (
          <label
            key={name}
            className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-line px-1 py-3 text-center text-xs font-medium text-muted has-checked:border-move has-checked:bg-move-soft has-checked:text-move-dark has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-move"
          >
            <input
              type="radio"
              name="type"
              className="sr-only"
              checked={value === name}
              onChange={() => onChange(name)}
            />
            <Icon size={22} aria-hidden="true" />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function IntensityPicker({ value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-muted">Intensity</legend>
      <div className="grid grid-cols-3 rounded-xl bg-canvas p-1">
        {INTENSITIES.map((name) => (
          <label
            key={name}
            className="flex h-10 cursor-pointer items-center justify-center rounded-lg text-sm font-medium text-muted has-checked:bg-white has-checked:text-move-dark has-checked:shadow-card has-focus-visible:outline-2 has-focus-visible:outline-move"
          >
            <input
              type="radio"
              name="intensity"
              className="sr-only"
              checked={value === name}
              onChange={() => onChange(name)}
            />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
