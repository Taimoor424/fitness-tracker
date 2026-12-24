import { useState } from 'react'
import { Play } from 'lucide-react'
import { StillFigure } from './ExerciseFigure'
import { CATEGORIES, inCategory, recommend } from '../lib/exercises'
import { formatSeconds } from '../lib/plan'

const planLabel = ({ rounds, work }) =>
  rounds === 1 ? formatSeconds(work) : `${rounds} × ${formatSeconds(work)}`

function ExerciseCard({ exercise, note, plan, onOpen, onStart }) {
  return (
    <li className="card flex flex-col overflow-hidden transition-shadow hover:shadow-raised">
      <button
        type="button"
        onClick={() => onOpen(exercise)}
        className="flex w-full flex-1 items-center gap-4 rounded-2xl p-3 text-left sm:flex-col sm:items-stretch"
      >
        <span className="block h-24 w-28 shrink-0 rounded-xl bg-move-soft p-1 sm:h-36 sm:w-full">
          <StillFigure exercise={exercise} />
        </span>
        <span className="min-w-0 sm:px-1 sm:pb-1">
          <span className="block font-semibold">{exercise.name}</span>
          <span className="block text-sm text-muted">{exercise.dose}</span>
          <span className="block text-sm text-muted">{note ?? exercise.level}</span>
        </span>
      </button>
      {onStart && (
        <button
          type="button"
          onClick={() => onStart(exercise)}
          className="mx-3 mb-3 flex h-11 items-center justify-center gap-2 rounded-full bg-move-soft font-semibold text-move-dark hover:bg-move hover:text-white"
          aria-label={`Start ${exercise.name}, ${planLabel(plan)}`}
        >
          <Play size={18} aria-hidden="true" />
          {planLabel(plan)}
        </button>
      )}
    </li>
  )
}

// onStart is left out while a workout is already running.
export default function Exercises({ state, today, onOpen, onStart }) {
  const [filter, setFilter] = useState('All')
  const card = (exercise, note) => (
    <ExerciseCard
      key={exercise.id}
      exercise={exercise}
      note={note}
      plan={state.plans[exercise.id] ?? exercise.plan}
      onOpen={onOpen}
      onStart={onStart}
    />
  )
  const shown = filter === 'All' ? Object.keys(CATEGORIES) : [filter]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        {['All', ...Object.keys(CATEGORIES)].map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            onClick={() => setFilter(name)}
            className="h-10 rounded-full border border-line bg-white px-4 text-sm font-medium text-muted hover:text-ink aria-pressed:border-move aria-pressed:bg-move-soft aria-pressed:text-move-dark"
          >
            {name}
          </button>
        ))}
      </div>

      {filter === 'All' && (
        <section aria-labelledby="recommended">
          <h2 id="recommended" className="text-xl font-semibold">
            Recommended today
          </h2>
          <p className="mb-3 text-muted">Based on your goals and recent activity</p>
          <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            {recommend(state, today).map(({ exercise, reason }) => card(exercise, reason))}
          </ul>
        </section>
      )}

      {shown.map((category) => (
        <section key={category} aria-label={category}>
          <h2 className="text-xl font-semibold">{category}</h2>
          <p className="mb-3 text-muted">{CATEGORIES[category].about}</p>
          <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {inCategory(category).map((exercise) => card(exercise))}
          </ul>
        </section>
      ))}
    </div>
  )
}
