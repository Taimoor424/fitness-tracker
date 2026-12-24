import { useMemo } from 'react'
import { Flame, Footprints, MapPin, Pencil } from 'lucide-react'
import ProgressRings from './ProgressRings'
import WeeklyChart from './WeeklyChart'
import ActivityItem from './ActivityItem'
import { dayTotals, formatKm, formatNumber } from '../lib/fitness'
import { dayLabel, timeLabel } from '../lib/dates'
import { toLogEntry, useWorkoutMinutes } from '../lib/workout'

function SummaryCard({ icon: Icon, label, value, unit, note, className, children }) {
  return (
    <div className="card relative flex items-center gap-4 p-5">
      <span className={`flex size-12 shrink-0 items-center justify-center rounded-full ${className}`}>
        <Icon size={24} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm text-muted">{label}</h3>
        <p>
          <span className="text-2xl font-semibold">{value}</span>{' '}
          <span className="text-muted">{unit}</span>
        </p>
        <p className="text-sm text-muted">{note}</p>
      </div>
      {children}
    </div>
  )
}

export default function Dashboard({
  state: saved,
  workout,
  logs,
  today,
  onEditSteps,
  onSeeAll,
}) {
  // Count the workout in progress, minute by minute, as if it were already logged.
  const minutes = useWorkoutMinutes(workout)
  const state = useMemo(
    () =>
      minutes
        ? { ...saved, logs: [...saved.logs, toLogEntry(workout, minutes, saved.profile)] }
        : saved,
    [saved, workout, minutes],
  )
  const totals = dayTotals(state, today)
  const stepsLeft = state.goals.steps - totals.steps

  return (
    <div className="space-y-4 lg:space-y-5">
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        <ProgressRings totals={totals} goals={state.goals} />
        <WeeklyChart state={state} today={today} inProgress={Boolean(minutes)} />
      </div>

      <section aria-label="Today’s summary" className="grid gap-4 sm:grid-cols-3 lg:gap-5">
        <SummaryCard
          icon={Footprints}
          label="Steps"
          value={formatNumber(totals.steps)}
          note={stepsLeft > 0 ? `${formatNumber(stepsLeft)} to goal` : 'Goal reached'}
          className="bg-steps-soft text-steps"
        >
          <button
            type="button"
            className="btn-icon absolute top-2 right-2"
            onClick={onEditSteps}
            aria-label="Update today’s steps"
          >
            <Pencil size={18} />
          </button>
        </SummaryCard>
        <SummaryCard
          icon={Flame}
          label="Calories burned"
          value={formatNumber(totals.calories)}
          unit="kcal"
          note="From activity"
          className="bg-energy-soft text-energy"
        />
        <SummaryCard
          icon={MapPin}
          label="Distance"
          value={formatKm(totals.distance)}
          unit="km"
          note="On foot and by bike"
          className="bg-move-soft text-move"
        />
      </section>

      <section className="card overflow-hidden" aria-labelledby="recent-title">
        <div className="flex items-center justify-between pt-3 pr-2 pl-5">
          <h2 id="recent-title" className="text-lg font-semibold">
            Recent activity
          </h2>
          <button type="button" className="btn-quiet h-11" onClick={onSeeAll}>
            See all
          </button>
        </div>
        {logs.length ? (
          <ul className="divide-y divide-line">
            {logs.slice(0, 3).map((log) => (
              <ActivityItem
                key={log.id}
                log={log}
                when={`${dayLabel(log.date, today)}, ${timeLabel(log.time)}`}
              />
            ))}
          </ul>
        ) : (
          <p className="px-5 pt-1 pb-6 text-muted">Log your first activity to see it here.</p>
        )}
      </section>
    </div>
  )
}
