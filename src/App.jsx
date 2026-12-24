import { useEffect, useMemo, useState } from 'react'
import { Activity, Dumbbell, House, Play, Plus, UserRound } from 'lucide-react'
import Dashboard from './components/Dashboard'
import Exercises from './components/Exercises'
import ExerciseModal from './components/ExerciseModal'
import History from './components/History'
import Profile from './components/Profile'
import ActivityModal from './components/ActivityModal'
import StepsModal from './components/StepsModal'
import WorkoutModal from './components/WorkoutModal'
import WorkoutBar from './components/WorkoutBar'
import { downloadBackup, loadState, newId, sampleState, saveState } from './lib/storage'
import { dayKey, parseDay } from './lib/dates'
import { findExercise } from './lib/exercises'
import { samePlan } from './lib/plan'
import { releaseSound, unlockSound } from './lib/sound'
import {
  creditedMs,
  loadWorkout,
  pauseWorkout,
  resumeWorkout,
  saveWorkout,
  skipPhase,
  startExercise,
  startWorkout,
  toLogEntry,
} from './lib/workout'

const TABS = [
  { id: 'home', label: 'Home', title: 'Today', icon: House, wide: true },
  { id: 'exercises', label: 'Exercises', title: 'Exercises', icon: Dumbbell, wide: true },
  { id: 'activity', label: 'Activity', title: 'Activity history', icon: Activity },
  { id: 'profile', label: 'Profile', title: 'Goals and profile', icon: UserRound },
]

const tabFromHash = () => {
  const id = window.location.hash.slice(1)
  return TABS.some((t) => t.id === id) ? id : 'home'
}

function useHashTab() {
  const [tab, setTab] = useState(tabFromHash)
  useEffect(() => {
    const sync = () => {
      setTab(tabFromHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  return tab
}

// Keeps "today" correct when the app stays open past midnight.
function useToday() {
  const [today, setToday] = useState(() => dayKey())
  useEffect(() => {
    const tick = () => setToday(dayKey())
    const timer = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return today
}

function NavLinks({ tab, className }) {
  return TABS.map(({ id, label, icon: Icon }) => (
    <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined} className={className}>
      <Icon size={20} aria-hidden="true" />
      {label}
    </a>
  ))
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [modal, setModal] = useState(null) // { kind: 'activity', log? } | { kind: 'steps' } |
  // { kind: 'workout' } | { kind: 'exercise', exercise }
  const [workout, setWorkout] = useState(loadWorkout) // the live workout, if any
  const [toast, setToast] = useState(null) // { message, undo? }
  const [saveFailed, setSaveFailed] = useState(false)
  const tab = useHashTab()
  const page = TABS.find((t) => t.id === tab)
  const today = useToday()

  useEffect(() => setSaveFailed(!saveState(state)), [state])
  useEffect(() => saveWorkout(workout), [workout])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.undo ? 8000 : 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const logs = useMemo(
    () =>
      [...state.logs].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)),
    [state.logs],
  )

  // An edited exercise keeps its name unless it becomes another type of activity.
  const keepExercise = (log, entry) =>
    log.exercise && log.type === entry.type ? { exercise: log.exercise } : {}

  function saveActivity(entry) {
    const editing = modal.log
    setState((s) => ({
      ...s,
      logs: editing
        ? s.logs.map((l) => (l.id === editing.id ? { ...entry, id: l.id, ...keepExercise(l, entry) } : l))
        : [...s.logs, { ...entry, id: newId() }],
    }))
    setModal(null)
    setToast({ message: editing ? 'Activity updated' : `${entry.type} logged` })
  }

  function deleteActivity(log) {
    setState((s) => ({ ...s, logs: s.logs.filter((l) => l.id !== log.id) }))
    setToast({
      message: `${log.type} deleted`,
      undo: () => setState((s) => ({ ...s, logs: [...s.logs, log] })),
    })
  }

  // Every other change replaces the toast, so undo can safely restore the whole state.
  function replaceData(next, message) {
    setState({ ...state, ...next })
    setToast({ message, undo: () => setState(state) })
  }

  function importBackup({ state: imported, skipped }) {
    const count = imported.logs.length
    const summary = `Imported ${count} ${count === 1 ? 'activity' : 'activities'}`
    replaceData(imported, skipped ? `${summary}, skipped ${skipped} unreadable` : summary)
  }

  function saveSteps(steps) {
    setState((s) => ({ ...s, daily: { ...s.daily, [today]: { steps } } }))
    setModal(null)
    setToast({ message: 'Steps updated' })
  }

  function finishWorkout() {
    const entry = {
      id: newId(),
      ...toLogEntry(workout, creditedMs(workout) / 60_000, state.profile),
    }
    setState((s) => ({ ...s, logs: [...s.logs, entry] }))
    setWorkout(null)
    releaseSound()
    setModal(null)
    setToast({
      message: `${findExercise(entry.exercise)?.name ?? entry.type} saved: ${entry.duration} min, ${entry.heartPoints} pts, ${entry.calories} kcal`,
    })
  }

  function discardWorkout() {
    setWorkout(null)
    releaseSound()
    setModal(null)
    setToast({ message: 'Workout discarded', undo: () => setWorkout(workout) })
  }

  const planFor = (exercise) => state.plans[exercise.id] ?? exercise.plan

  function changePlan(exercise, plan) {
    setState((s) => {
      const { [exercise.id]: _, ...others } = s.plans
      return {
        ...s,
        plans: samePlan(plan, exercise.plan) ? others : { ...others, [exercise.id]: plan },
      }
    })
    setToast(null)
  }

  const openExercise = (exercise) => setModal({ kind: 'exercise', exercise })

  function beginExercise(exercise) {
    unlockSound()
    setWorkout(startExercise(exercise, planFor(exercise)))
    openExercise(exercise)
  }

  function resume() {
    unlockSound()
    setWorkout(resumeWorkout(workout))
  }

  const openWorkout = () =>
    workout?.exercise
      ? openExercise(findExercise(workout.exercise))
      : setModal({ kind: 'workout' })
  const openLogger = () => setModal({ kind: 'activity' })

  return (
    <>
      <header className="sticky top-0 z-10 bg-canvas/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#home" className="flex items-center gap-2.5 text-lg font-semibold">
            <img src="/favicon.svg" alt="" className="size-7" />
            Fitness Tracker
          </a>
          <nav aria-label="Main" className="hidden gap-1 md:flex">
            <NavLinks
              tab={tab}
              className="flex h-11 items-center gap-2 rounded-full px-3 font-medium text-muted hover:text-ink lg:px-4 max-lg:[&>svg]:hidden aria-[current=page]:bg-move-soft aria-[current=page]:text-move-dark"
            />
          </nav>
          <button type="button" className="btn-primary h-11 max-md:hidden" onClick={openLogger}>
            <Plus size={20} aria-hidden="true" />
            Log Activity
          </button>
        </div>
        {workout && <WorkoutBar workout={workout} onOpen={openWorkout} />}
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-3 pb-44 sm:px-6 md:pb-20">
        {saveFailed && (
          <p role="alert" className="card mb-4 p-4 text-danger">
            Your browser is blocking storage, so changes will be lost when you close this page.
          </p>
        )}
        <div
          className={`mb-5 flex flex-wrap items-center justify-between gap-3 ${page.wide ? '' : 'mx-auto max-w-2xl'}`}
        >
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {page.title}
            </h1>
            {tab === 'home' && (
              <p className="text-muted">
                {parseDay(today).toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            )}
          </div>
          {!workout && tab !== 'profile' && (
            <button type="button" className="btn-outline h-11 bg-white" onClick={openWorkout}>
              <Play size={18} aria-hidden="true" />
              Start workout
            </button>
          )}
        </div>

        {tab === 'home' && (
          <Dashboard
            state={state}
            workout={workout}
            logs={logs}
            today={today}
            onEditSteps={() => setModal({ kind: 'steps' })}
            onSeeAll={() => (window.location.hash = 'activity')}
          />
        )}
        {tab === 'exercises' && (
          <Exercises
            state={state}
            today={today}
            onOpen={openExercise}
            onStart={workout ? undefined : beginExercise}
          />
        )}
        {tab === 'activity' && (
          <History
            logs={logs}
            today={today}
            onEdit={(log) => setModal({ kind: 'activity', log })}
            onDelete={deleteActivity}
            onLog={openLogger}
          />
        )}
        {tab === 'profile' && (
          <Profile
            goals={state.goals}
            profile={state.profile}
            onSave={(next) => {
              setState((s) => ({ ...s, ...next }))
              setToast({ message: 'Goals and profile saved' })
            }}
            onExport={() => {
              downloadBackup(state)
              setToast({ message: 'Backup exported' })
            }}
            onImport={importBackup}
            onClear={() => replaceData({ logs: [], daily: {} }, 'Activity cleared')}
            onLoadSample={() => {
              const { logs, daily } = sampleState()
              replaceData({ logs, daily }, 'Sample week loaded')
            }}
          />
        )}
      </main>

      <button
        type="button"
        onClick={openLogger}
        className="btn-primary fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 h-14 shadow-raised md:hidden"
      >
        <Plus size={22} aria-hidden="true" />
        Log Activity
      </button>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <NavLinks
          tab={tab}
          className="flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted aria-[current=page]:text-move-dark"
        />
      </nav>

      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-20 flex justify-center md:bottom-6"
      >
        {toast && (
          <div className="pointer-events-auto flex min-h-12 items-center gap-2 rounded-xl bg-ink pr-2 pl-4 text-white shadow-raised">
            <span className="py-2 pr-2">{toast.message}</span>
            {toast.undo && (
              <button
                type="button"
                className="h-11 rounded-lg px-3 font-semibold text-[#8ab4f8] hover:bg-white/10"
                onClick={() => {
                  toast.undo()
                  setToast(null)
                }}
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>

      {modal?.kind === 'activity' && (
        <ActivityModal
          log={modal.log}
          profile={state.profile}
          onSave={saveActivity}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'exercise' && (
        <ExerciseModal
          exercise={modal.exercise}
          plan={planFor(modal.exercise)}
          workout={workout}
          profile={state.profile}
          onPlanChange={(plan) => changePlan(modal.exercise, plan)}
          onStart={() => beginExercise(modal.exercise)}
          onOpenWorkout={openWorkout}
          onPause={() => setWorkout(pauseWorkout(workout))}
          onResume={resume}
          onSkip={() => setWorkout(skipPhase(workout))}
          onFinish={finishWorkout}
          onDiscard={discardWorkout}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'workout' && (
        <WorkoutModal
          workout={workout}
          profile={state.profile}
          onStart={(type, intensity) => setWorkout(startWorkout(type, intensity))}
          onPause={() => setWorkout(pauseWorkout(workout))}
          onResume={() => setWorkout(resumeWorkout(workout))}
          onFinish={finishWorkout}
          onDiscard={discardWorkout}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'steps' && (
        <StepsModal
          steps={state.daily[today]?.steps ?? 0}
          onSave={saveSteps}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}
