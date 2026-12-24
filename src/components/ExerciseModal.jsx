import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import Sheet from './Sheet'
import { Figure, Stage } from './ExerciseFigure'
import { poseAt } from '../lib/figure'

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

function Demo({ exercise }) {
  // People who prefer reduced motion start paused and can press Play.
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [slow, setSlow] = useState(false)
  const { body, cue } = poseAt(exercise, useClock(playing, slow ? 0.5 : 1))

  return (
    <div className="overflow-hidden rounded-2xl bg-move-soft">
      <div className="mx-auto aspect-[10/9] max-w-72">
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
        <p className="flex-1 text-center font-semibold" data-cue>
          {cue}
        </p>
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

export default function ExerciseModal({ exercise, workoutActive, onStart, onClose }) {
  return (
    <Sheet title={exercise.name} onClose={onClose}>
      <div className="space-y-5">
        <Demo exercise={exercise} />

        <dl className="space-y-1.5">
          {[
            ['Do', exercise.dose],
            ['Works', exercise.focus],
            ['Level', exercise.level],
          ].map(([term, value]) => (
            <div key={term} className="flex gap-3">
              <dt className="w-14 shrink-0 text-muted">{term}</dt>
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

        <button type="button" className="btn-primary w-full" onClick={onStart}>
          <Play size={20} aria-hidden="true" />
          {workoutActive ? 'Back to your workout' : 'Start a timed workout'}
        </button>
      </div>
    </Sheet>
  )
}
