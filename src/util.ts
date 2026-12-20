import type { Exercise, SetEntry, Workout } from './types'

export function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatDuration(ms: number): string {
  const min = Math.round(ms / 60000)
  if (min < 60) return `${min} min`
  return `${Math.floor(min / 60)} h ${min % 60} min`
}

export function formatSet(set: SetEntry, ex?: Exercise): string {
  if (ex?.tracking === 'time') return `${set.seconds ?? 0} s`
  const reps = `${set.reps ?? 0}`
  if (ex?.tracking === 'reps') return set.weight ? `${reps} × +${set.weight} kg` : `${reps} reps`
  if (set.weight === undefined) return `${reps} reps`
  return `${set.weight} kg × ${reps}`
}

/** Estimated one-rep max (Epley). */
export function e1rm(weight: number, reps: number): number {
  if (reps <= 0) return 0
  if (reps === 1) return weight
  return weight * (1 + reps / 30)
}

/** One simple progress number per set, depending on how the exercise is tracked. */
export function setScore(set: SetEntry, ex: Exercise): number {
  if (ex.tracking === 'time') return set.seconds ?? 0
  if (ex.tracking === 'reps') return set.reps ?? 0
  return e1rm(set.weight ?? 0, set.reps ?? 0)
}

export function scoreLabel(ex: Exercise): string {
  if (ex.tracking === 'time') return 'Longest hold (s)'
  if (ex.tracking === 'reps') return 'Most reps in a set'
  return 'Estimated 1-rep max (kg)'
}

export interface HistoryPoint {
  workout: Workout
  sets: SetEntry[]
  best: number
}

export function historyFor(ex: Exercise, workouts: Workout[]): HistoryPoint[] {
  const out: HistoryPoint[] = []
  for (const w of workouts) {
    if (w.endedAt === undefined) continue
    const entry = w.entries.find((en) => en.exerciseId === ex.id)
    if (!entry) continue
    const sets = entry.sets.filter((s) => s.done)
    if (!sets.length) continue
    out.push({ workout: w, sets, best: Math.max(...sets.map((s) => setScore(s, ex))) })
  }
  return out.sort((a, b) => a.workout.startedAt - b.workout.startedAt)
}

export function toDateInput(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
