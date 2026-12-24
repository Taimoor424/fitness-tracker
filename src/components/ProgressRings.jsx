import { Check, HeartPulse, Timer } from 'lucide-react'
import { formatNumber } from '../lib/fitness'

function Ring({ radius, fraction, color, track }) {
  const length = 2 * Math.PI * radius
  return (
    <g fill="none" strokeWidth="15">
      <circle cx="110" cy="110" r={radius} stroke={track} />
      <circle
        className="ring-value"
        cx="110"
        cy="110"
        r={radius}
        stroke={color}
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - Math.min(fraction, 1))}
        transform="rotate(-90 110 110)"
        opacity={fraction > 0 ? 1 : 0}
      />
    </g>
  )
}

function Legend({ icon: Icon, label, value, goal, unit, className }) {
  const done = value >= goal
  return (
    <div className="flex items-center gap-3">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-full ${className}`}>
        <Icon size={22} aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="text-muted">
          <span className="text-2xl font-semibold text-ink">{formatNumber(value)}</span> / {goal}{' '}
          {unit}
        </p>
        <p className="flex items-center gap-1 text-sm text-muted">
          {done && <Check size={16} className="text-steps" aria-hidden="true" />}
          {done ? 'Goal reached' : `${formatNumber(goal - value)} ${unit} to go`}
        </p>
      </div>
    </div>
  )
}

export default function ProgressRings({ totals, goals }) {
  const move = totals.moveMinutes / goals.moveMinutes
  const heart = totals.heartPoints / goals.heartPoints

  return (
    <section
      aria-label="Today’s goals"
      className="card flex flex-col items-center justify-center gap-6 p-6 sm:flex-row sm:gap-10 lg:gap-8"
    >
      <div className="relative w-52 shrink-0 lg:w-60">
        <svg
          viewBox="0 0 220 220"
          role="img"
          aria-label={`Move Minutes ${Math.round(move * 100)}% of goal, Heart Points ${Math.round(heart * 100)}% of goal`}
        >
          <Ring
            radius={100}
            fraction={move}
            color="var(--color-move)"
            track="var(--color-move-soft)"
          />
          <Ring
            radius={78}
            fraction={heart}
            color="var(--color-heart)"
            track="var(--color-heart-soft)"
          />
        </svg>
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center leading-tight"
        >
          <span className="text-4xl font-semibold">{formatNumber(totals.moveMinutes)}</span>
          <span className="text-sm text-muted">Move Min</span>
          <span className="mt-1 text-xl font-semibold">{formatNumber(totals.heartPoints)}</span>
          <span className="text-xs text-muted">Heart Pts</span>
        </div>
      </div>
      <div className="flex flex-col gap-6">
        <Legend
          icon={Timer}
          label="Move Minutes"
          value={totals.moveMinutes}
          goal={goals.moveMinutes}
          unit="min"
          className="bg-move-soft text-move"
        />
        <Legend
          icon={HeartPulse}
          label="Heart Points"
          value={totals.heartPoints}
          goal={goals.heartPoints}
          unit="pts"
          className="bg-heart-soft text-heart"
        />
      </div>
    </section>
  )
}
