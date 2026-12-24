import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import Sheet from './Sheet'
import { Figure, Stage } from './ExerciseFigure'
import { PlanEditor, TimerPanel } from './ExerciseTimer'
import { poseAt } from '../lib/figure'
import { calculateActivity } from '../lib/fitness'
import { phaseAt } from '../lib/plan'
import { MIN_EXERCISE_MS, creditedMs, useElapsed } from '../lib/workout'

function useClock(playing, speed) {
  const [ms, setMs] = useState(0)
  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let request = requestAnimationFrame(function tick(now) {
      const step = Math.min(100, Math.max(0, now - last)) * speed
      last = now
      setMs((t) => t + step)
      request = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(request)
  }, [playing, speed])
  return ms
}

// `hold` freezes the figure while the timer is paused or resting.
function Demo({ exercise, hold }) {
  // People who prefer reduced motion start paused and can press Play.
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [slow, setSlow] = useState(false)
  const { body, cue } = poseAt(exercise, useClock(playing && !hold, slow ? 0.5 : 1))

  return (
    <div className="overflow-hidden rounded-2xl bg-move-soft">
      <div className="mx-auto aspect-[10/9] max-h-56">
        <Stage label={`Animated figure showing how to do ${exercise.name}`}>
          <Figure body={body} front={exercise.view === 'front'} prop={exercise.prop} />
        </Stage>
      </div>
      <div className="flex items-center gap-2 p-3">
        <button
          type="button"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-move-dark"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? 'Pause animation' : 'Play animation'}
        >
          {playing ? <Pause size={20} /> : <Play size={20} />}
        </button>
        <p className="flex-1 text-center font-semibold">{cue}</p>
        <button
          type="button"
          className="h-11 shrink-0 rounded-full px-3 text-sm font-semibold text-move-dark aria-pressed:bg-white"
          aria-pressed={slow}
          onClick={() => setSlow(!slow)}
        >
          Slow
        </button>
      </div>
    </div>
  )
}

function Session({ exercise, workout, profile, ...actions }) {
  const phase = phaseAt(workout.plan, useElapsed(workout))
  const ms = creditedMs(workout)
  const credited = { ms, ...calculateActivity({ ...workout, duration: ms / 60_000 }, profile) }
  const moving = phase.kind === 'work' || phase.kind === 'ready'
  return (
    <>
      {phase.kind !== 'done' && (
        <Demo exercise={exercise} hold={!moving || workout.runningSince === null} />
      )}
      <TimerPanel
        exercise={exercise}
        workout={workout}
        phase={phase}
        credited={credited}
        canSave={ms >= MIN_EXERCISE_MS}
        {...actions}
      />
    </>
  )
}

export default function ExerciseModal({
  exercise,
  plan,
  workout,
  profile,
  onPlanChange,
  onStart,
  onOpenWorkout,
  onClose,
  ...actions
}) {
  const active = workout?.exercise === exercise.id
  return (
    <Sheet title={exercise.name} onClose={onClose}>
      <div className="space-y-5">
        {active ? (
          <Session exercise={exercise} workout={workout} profile={profile} {...actions} />
        ) : (
          <>
            <Demo exercise={exercise} />
            {workout ? (
              <button type="button" className="btn-primary w-full" onClick={onOpenWorkout}>
                Back to your current workout
              </button>
            ) : (
              <PlanEditor
                exercise={exercise}
                plan={plan}
                onChange={onPlanChange}
                onStart={onStart}
              />
            )}
          </>
        )}

        <dl className="space-y-1.5">
          {[
            ['Aim for', exercise.dose],
            ['Works', exercise.focus],
            ['Level', exercise.level],
          ].map(([term, value]) => (
            <div key={term} className="flex gap-3">
              <dt className="w-16 shrink-0 text-muted">{term}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>

        <div>
          <h3 className="mb-2 font-semibold">How to do it</h3>
          <ol className="list-decimal space-y-1.5 pl-5 marker:text-muted">
            {exercise.steps.map((step) => (
              <li key={step} className="pl-1">
                {step}
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl bg-canvas p-4">
          <p>{exercise.tip}</p>
          <p className="mt-1 text-sm text-muted">Stop if you feel pain or dizziness.</p>
        </div>
      </div>
    </Sheet>
  )
}
