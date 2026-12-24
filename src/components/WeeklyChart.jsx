import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { METRICS, dayTotals, formatNumber } from '../lib/fitness'
import { dayLabel, lastDays, parseDay } from '../lib/dates'

const workoutCount = (n) => (n === 0 ? 'No workouts' : `${n} workout${n === 1 ? '' : 's'}`)

function ChartTooltip({ active, payload, metric }) {
  if (!active || !payload?.length) return null
  const { full, value, workouts } = payload[0].payload
  return (
    <div className="rounded-xl bg-white px-3 py-2 text-sm shadow-raised">
      <p className="text-muted">{full}</p>
      <p className="font-semibold">
        {formatNumber(value)} {metric.unit}
      </p>
      <p className="text-muted">{workoutCount(workouts)}</p>
    </div>
  )
}

export default function WeeklyChart({ state, today, inProgress }) {
  const [key, setKey] = useState('moveMinutes') // the one metric every workout adds to
  const metric = METRICS[key]
  const goal = state.goals[key] // calories has no goal

  const data = useMemo(
    () =>
      lastDays(today, 7).map((day) => ({
        day,
        short:
          day === today
            ? 'Today'
            : parseDay(day).toLocaleDateString(undefined, { weekday: 'short' }),
        full: dayLabel(day, today),
        value: dayTotals(state, day)[key],
        workouts: state.logs.filter((l) => l.date === day).length,
      })),
    [state, today, key],
  )
  const average = data.reduce((sum, d) => sum + d.value, 0) / data.length
  const workouts = data.reduce((sum, d) => sum + d.workouts, 0)
  const activeDays = data.filter((d) => d.workouts > 0).length
  const daysMet = goal ? data.filter((d) => d.value >= goal).length : null

  return (
    <section aria-labelledby="week-title" className="card flex min-w-0 flex-col p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div>
          <h2 id="week-title" className="text-lg font-semibold">
            Last 7 days
          </h2>
          <p className="text-sm text-muted">
            {workoutCount(workouts)}
            {workouts > 0 && ` on ${activeDays} of 7 days`}
            {inProgress && ', including the one in progress'}
          </p>
          <p className="text-sm text-muted">
            {formatNumber(average)} {metric.unit} a day on average
          </p>
          {goal && (
            <p className="text-sm text-muted">
              Goal of {formatNumber(goal)} (dashed line) met on {daysMet} of 7 days
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Chart metric">
          {Object.entries(METRICS).map(([k, m]) => (
            <button
              key={k}
              type="button"
              aria-pressed={k === key}
              onClick={() => setKey(k)}
              className="h-9 rounded-full px-3 text-sm font-medium text-muted hover:bg-canvas aria-pressed:bg-move-soft aria-pressed:text-move-dark"
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 h-60" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 0, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis
              dataKey="short"
              axisLine={false}
              tickLine={false}
              interval={0}
              tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={46}
              allowDecimals={false}
              tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
              tickFormatter={formatNumber}
            />
            <Tooltip
              cursor={{ fill: 'var(--color-canvas)' }}
              content={<ChartTooltip metric={metric} />}
            />
            <Bar dataKey="value" fill={metric.color} radius={[4, 4, 0, 0]} maxBarSize={28} />
            {goal && (
              <ReferenceLine
                y={goal}
                ifOverflow="extendDomain"
                stroke="var(--color-muted)"
                strokeDasharray="4 4"
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <table className="sr-only">
        <caption>{metric.label}, last 7 days</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <th scope="row">{d.full}</th>
              <td>
                {formatNumber(d.value)} {metric.unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
