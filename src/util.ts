import { BLOCK_LABELS, isBlock, isSets, type Block, type BlockItem, type Exercise, type Part, type SetEntry, type Workout } from './types'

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
    const entry = w.entries.filter(isSets).find((en) => en.exerciseId === ex.id)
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

export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

export function parseClock(text: string): number | undefined {
  const t = text.trim()
  if (!t) return undefined
  if (t.includes(':')) {
    const [m, s] = t.split(':').map(Number)
    if (Number.isNaN(m) || Number.isNaN(s)) return undefined
    return m * 60 + s
  }
  const n = Number(t)
  return Number.isNaN(n) ? undefined : n * 60
}

/** "AMRAP 20 min", "EMOM 10 min (every 50 s)", "For time, 5 rounds" */
export function blockTitle(b: Block): string {
  if (b.type === 'amrap') return `AMRAP${b.minutes ? ` ${b.minutes} min` : ''}`
  if (b.type === 'emom') {
    const every = b.intervalSec && b.intervalSec !== 60 ? ` (every ${b.intervalSec} s)` : ''
    return `EMOM${b.minutes ? ` ${b.minutes} min` : ''}${every}${b.alternate ? ', alternating' : ''}`
  }
  return `For time${b.rounds ? `, ${b.rounds} rounds` : ''}${b.minutes ? ` (cap ${b.minutes} min)` : ''}`
}

/** "5 rounds + 5 reps", "10 / 10 intervals", "14:40" */
export function blockResult(b: Block): string {
  const r = b.result
  if (b.type === 'amrap') {
    if (r.rounds === undefined && !r.extraReps) return 'No result'
    return `${r.rounds ?? 0} rounds${r.extraReps ? ` + ${r.extraReps} reps` : ''}`
  }
  if (b.type === 'emom') {
    if (r.rounds === undefined) return 'No result'
    const total = emomIntervals(b)
    return total ? `${r.rounds} / ${total} intervals` : `${r.rounds} intervals`
  }
  return r.timeSec !== undefined ? formatClock(r.timeSec) : 'No result'
}

export function emomIntervals(b: Block): number | undefined {
  if (!b.minutes) return undefined
  return Math.floor((b.minutes * 60) / (b.intervalSec || 60))
}

export function formatItem(it: BlockItem, ex?: Exercise): string {
  const amount = ex?.tracking === 'time' ? `${it.seconds ?? 0} s` : `${it.reps ?? 0} ×`
  return `${amount} ${ex?.name ?? 'Deleted exercise'}${it.weight ? ` @${it.weight} kg` : ''}`
}

/** How many times each item was done (rounds), used for total reps. */
export function itemRounds(b: Block): number[] {
  const n = b.items.length
  if (!n) return []
  if (b.type === 'emom') {
    const done = b.result.rounds ?? 0
    if (!b.alternate) return b.items.map(() => done)
    return b.items.map((_, i) => Math.floor(done / n) + (i < done % n ? 1 : 0))
  }
  const rounds = b.type === 'fortime' ? (b.result.timeSec !== undefined ? b.rounds ?? 1 : 0) : b.result.rounds ?? 0
  return b.items.map(() => rounds)
}

/** Total reps (or seconds) per item, including AMRAP extra reps into the next round. */
export function itemTotals(b: Block): number[] {
  const rounds = itemRounds(b)
  const totals = b.items.map((it, i) => rounds[i] * (it.reps ?? it.seconds ?? 0))
  if (b.type === 'amrap' && b.result.extraReps) {
    let left = b.result.extraReps
    for (let i = 0; i < b.items.length && left > 0; i++) {
      const per = b.items[i].reps ?? b.items[i].seconds ?? 0
      const add = Math.min(per, left)
      totals[i] += add
      left -= add
    }
  }
  return totals
}

/** Exercise ids used anywhere in a workout part. */
export function partExerciseIds(p: Part): number[] {
  return isBlock(p) ? p.block.items.map((it) => it.exerciseId) : [p.exerciseId]
}

export interface BlockHistoryPoint {
  workout: Workout
  block: Block
  item: BlockItem
  total: number
}

export function blockHistoryFor(ex: Exercise, workouts: Workout[]): BlockHistoryPoint[] {
  const out: BlockHistoryPoint[] = []
  for (const w of workouts) {
    if (w.endedAt === undefined) continue
    for (const p of w.entries) {
      if (!isBlock(p)) continue
      const totals = itemTotals(p.block)
      p.block.items.forEach((item, i) => {
        if (item.exerciseId === ex.id) out.push({ workout: w, block: p.block, item, total: totals[i] })
      })
    }
  }
  return out.sort((a, b) => b.workout.startedAt - a.workout.startedAt)
}

export { BLOCK_LABELS }
