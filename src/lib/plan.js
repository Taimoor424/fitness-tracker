// An exercise timer: a short lead-in, then rounds of work with rest in between.
// Where you are is worked out from elapsed time alone, so nothing can drift.
export const PLAN_FIELDS = {
  rounds: { label: 'Rounds', min: 1, max: 10, step: 1 },
  work: { label: 'Exercise', min: 10, max: 300, step: 5 },
  rest: { label: 'Rest', min: 0, max: 120, step: 5 },
}

const LEAD_IN = 5

export const isPlan = (plan) =>
  Boolean(plan) &&
  Object.entries(PLAN_FIELDS).every(
    ([key, { min, max }]) =>
      Number.isInteger(plan[key]) && plan[key] >= min && plan[key] <= max,
  )

export const samePlan = (a, b) => Object.keys(PLAN_FIELDS).every((key) => a[key] === b[key])

export const planSeconds = ({ rounds, work, rest }) => rounds * work + (rounds - 1) * rest

// kind: ready | work | rest | done. round: the current round, or the next one while
// resting. workedMs: exercise time so far, without lead-in or rest.
export function phaseAt({ rounds, work, rest }, elapsed) {
  const workMs = work * 1000
  const phase = (kind, round, leftMs, lengthMs, workedMs) => ({
    kind,
    round,
    leftMs,
    lengthMs,
    workedMs,
  })
  let left = elapsed
  if (left < LEAD_IN * 1000) return phase('ready', 1, LEAD_IN * 1000 - left, LEAD_IN * 1000, 0)
  left -= LEAD_IN * 1000
  for (let round = 1; round <= rounds; round++) {
    const before = (round - 1) * workMs
    if (left < workMs) return phase('work', round, workMs - left, workMs, before + left)
    left -= workMs
    if (round === rounds) break
    if (left < rest * 1000) {
      return phase('rest', round + 1, rest * 1000 - left, rest * 1000, before + workMs)
    }
    left -= rest * 1000
  }
  return phase('done', rounds, 0, 1, rounds * workMs)
}

export function formatSeconds(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return [m && `${m} min`, (s || !m) && `${s} sec`].filter(Boolean).join(' ')
}
