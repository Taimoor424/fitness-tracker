import { useState } from 'react'
import { Check, Minus, Pause, Play, Plus, SkipForward, Volume2, VolumeX } from 'lucide-react'
import { PLAN_FIELDS, formatSeconds, planSeconds, samePlan } from '../lib/plan'
import { formatClock } from '../lib/workout'
import { isMuted, setMuted } from '../lib/sound'

// Rounds, exercise and rest time, adjustable before starting.
export function PlanEditor({ exercise, plan, onChange, onStart }) {
  return (
    <section aria-label="Timer" className="rounded-2xl border border-line p-4">
      <div className="space-y-2">
        {Object.entries(PLAN_FIELDS).map(([key, { label, min, max, step }]) => {
          const value = plan[key]
          const text = key === 'rounds' ? value : formatSeconds(value)
          const set = (next) => onChange({ ...plan, [key]: Math.min(max, Math.max(min, next)) })
          return (
            <div key={key} className="flex items-center">
              <span className="flex-1 text-muted">{label}</span>
              <button
                type="button"
                className="btn-icon border border-line disabled:opacity-40"
                onClick={() => set(value - step)}
                disabled={value <= min}
                aria-label={`Less: ${label}`}
              >
                <Minus size={18} />
              </button>
              <output className="w-28 text-center font-semibold tabular-nums" aria-label={label}>
                {text}
              </output>
              <button
                type="button"
                className="btn-icon border border-line disabled:opacity-40"
                onClick={() => set(value + step)}
                disabled={value >= max}
                aria-label={`More: ${label}`}
              >
                <Plus size={18} />
              </button>
            </div>
          )
        })}
      </div>
      <button type="button" className="btn-primary mt-4 w-full" onClick={onStart}>
        <Play size={20} aria-hidden="true" />
        Start {formatSeconds(planSeconds(plan))} timer
      </button>
      {!samePlan(plan, exercise.plan) && (
        <button
          type="button"
          className="btn-quiet mt-1 h-11 w-full"
          onClick={() => onChange(exercise.plan)}
        >
          Reset to suggested
        </button>
      )}
    </section>
  )
}

export function TimerPanel({
  exercise,
  workout,
  phase,
  credited,
  canSave,
  onPause,
  onResume,
  onSkip,
  onFinish,
  onDiscard,
}) {
  const [silent, setSilent] = useState(isMuted)
  const { kind, round } = phase
  const { rounds } = workout.plan
  const paused = workout.runningSince === null
  const side = exercise.sides ? (round % 2 ? ', first side' : ', other side') : ''

  if (kind === 'done') {
    return (
      <section aria-label="Timer" className="text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-steps-soft text-steps">
          <Check size={30} aria-hidden="true" />
        </span>
        <p className="mt-3 text-2xl font-semibold">Well done!</p>
        <p className="mt-1 mb-4 text-muted">
          {canSave
            ? `${formatSeconds(Math.round(credited.ms / 1000))} of exercise, ${credited.heartPoints} pts, ${credited.calories} kcal`
            : 'Sessions under 30 seconds of exercise aren’t saved.'}
        </p>
        {canSave && (
          <button type="button" className="btn-primary w-full" onClick={onFinish}>
            Save to my log
          </button>
        )}
        <button type="button" className="btn-quiet mt-1 w-full text-danger" onClick={onDiscard}>
          {canSave ? 'Don’t save' : 'Close'}
        </button>
      </section>
    )
  }

  const heading = {
    ready: 'Get ready',
    work: `Round ${round} of ${rounds}${side}`,
    rest: exercise.sides ? 'Rest and swap sides' : `Rest before round ${round} of ${rounds}`,
  }[kind]

  return (
    <section aria-label="Timer" className="text-center">
      <p className="text-lg font-semibold" aria-live="polite">
        {paused ? `Paused: ${heading}` : heading}
      </p>
      <p role="timer" className="text-7xl font-semibold tracking-tight tabular-nums">
        {formatClock(Math.ceil(phase.leftMs / 1000) * 1000)}
      </p>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: rounds }, (_, i) => {
          const current = kind === 'work' && i === round - 1
          const share = current ? 1 - phase.leftMs / phase.lengthMs : i < round - 1 ? 1 : 0
          return (
            <span key={i} className="h-2 flex-1 overflow-hidden rounded-full bg-move-soft">
              <span className="block h-full bg-move" style={{ width: `${share * 100}%` }} />
            </span>
          )
        })}
      </div>

      <div className="mt-5 flex gap-3">
        <button type="button" className="btn-primary flex-1" onClick={paused ? onResume : onPause}>
          {paused ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button type="button" className="btn-outline flex-1" onClick={onSkip}>
          <SkipForward size={20} aria-hidden="true" />
          Skip
        </button>
        <button
          type="button"
          className="btn-icon size-12 border border-line"
          aria-label="Beeps"
          aria-pressed={!silent}
          onClick={() => {
            setMuted(!silent)
            setSilent(!silent)
          }}
        >
          {silent ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>
      <div className="mt-1 flex">
        {canSave && (
          <button type="button" className="btn-quiet flex-1" onClick={onFinish}>
            Finish early
          </button>
        )}
        <button type="button" className="btn-quiet flex-1 text-danger" onClick={onDiscard}>
          Discard
        </button>
      </div>
    </section>
  )
}
