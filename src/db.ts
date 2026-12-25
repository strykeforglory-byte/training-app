import Dexie, { type EntityTable } from 'dexie'
import { isSets, type Exercise, type Template, type Workout, type WorkoutEntry, type SetEntry, type Part, type Block } from './types'
import { SEED_EXERCISES, SEED_TEMPLATES } from './seed'

export const db = new Dexie('training-app') as Dexie & {
  exercises: EntityTable<Exercise, 'id'>
  templates: EntityTable<Template, 'id'>
  workouts: EntityTable<Workout, 'id'>
}

db.version(1).stores({
  exercises: '++id, name',
  templates: '++id, name',
  workouts: '++id, startedAt, kind',
})

// v2: add exercises that were added to the seed list after the first release
db.version(2).stores({}).upgrade(async (tx) => {
  const existing = new Set((await tx.table('exercises').toArray()).map((ex: Exercise) => ex.name))
  await tx.table('exercises').bulkAdd(SEED_EXERCISES.filter((ex) => !existing.has(ex.name)))
})

// v3: refresh muscle mappings and notes of built-in exercises (custom ones are left alone)
db.version(3).stores({}).upgrade(async (tx) => {
  const seed = new Map(SEED_EXERCISES.map((ex) => [ex.name, ex]))
  await tx.table('exercises').toCollection().modify((ex: Exercise) => {
    const s = seed.get(ex.name)
    if (!s || ex.custom) return
    ex.primary = s.primary
    ex.secondary = s.secondary
    if (s.note && !ex.note) ex.note = s.note
  })
})

// v4: separate side delts; drop the old "no side-delt shape" notes
db.version(4).stores({}).upgrade(async (tx) => {
  const seed = new Map(SEED_EXERCISES.map((ex) => [ex.name, ex]))
  await tx.table('exercises').toCollection().modify((ex: Exercise) => {
    const s = seed.get(ex.name)
    if (!s || ex.custom) return
    ex.primary = s.primary
    ex.secondary = s.secondary
    if (ex.note?.includes('no separate side-delt shape')) delete ex.note
  })
})

db.on('populate', async (tx) => {
  const ids = (await tx.table('exercises').bulkAdd(SEED_EXERCISES, { allKeys: true })) as number[]
  const byName = new Map(SEED_EXERCISES.map((ex, i) => [ex.name, ids[i]]))
  await tx.table('templates').bulkAdd(
    SEED_TEMPLATES.map((t) => ({
      name: t.name,
      items: t.items.map(({ name, ...rest }) => ({ exerciseId: byName.get(name)!, ...rest })),
    })),
  )
})

/** The currently running strength workout, if any. */
export async function getActiveWorkout(): Promise<Workout | undefined> {
  return db.workouts.filter((w) => w.kind === 'strength' && w.endedAt === undefined).first()
}

/** Sets from the most recent finished workout that contained this exercise. */
export async function lastSetsFor(exerciseId: number, excludeWorkoutId?: number): Promise<SetEntry[] | undefined> {
  const workouts = await db.workouts.orderBy('startedAt').reverse().toArray()
  for (const w of workouts) {
    if (w.id === excludeWorkoutId) continue
    const entry = w.entries.filter(isSets).find((en) => en.exerciseId === exerciseId)
    if (entry && entry.sets.length) return entry.sets
  }
  return undefined
}

export async function buildEntry(exerciseId: number, target?: { sets: number; reps?: number; seconds?: number }, workoutId?: number): Promise<WorkoutEntry> {
  const last = await lastSetsFor(exerciseId, workoutId)
  if (last) {
    const count = target?.sets ?? last.length
    const sets = Array.from({ length: count }, (_, i) => {
      const src = last[Math.min(i, last.length - 1)]
      return { weight: src.weight, reps: target?.reps ?? src.reps, seconds: target?.seconds ?? src.seconds, done: false }
    })
    return { exerciseId, sets }
  }
  const count = target?.sets ?? 3
  return {
    exerciseId,
    sets: Array.from({ length: count }, () => ({ reps: target?.reps, seconds: target?.seconds, done: false })),
  }
}

export async function startWorkout(templateId?: number): Promise<number> {
  const existing = await getActiveWorkout()
  if (existing) return existing.id!
  let entries: Part[] = []
  let name: string | undefined
  if (templateId) {
    const t = await db.templates.get(templateId)
    if (t) {
      name = t.name
      entries = await Promise.all(t.items.map((it) => buildEntry(it.exerciseId, it)))
    }
  }
  return (await db.workouts.add({ kind: 'strength', startedAt: Date.now(), templateId, name, entries })) as number
}

export interface Backup {
  app: 'training-app'
  version: 1
  exportedAt: string
  exercises: Exercise[]
  templates: Template[]
  workouts: Workout[]
}

export async function exportAll(): Promise<Backup> {
  return {
    app: 'training-app',
    version: 1,
    exportedAt: new Date().toISOString(),
    exercises: await db.exercises.toArray(),
    templates: await db.templates.toArray(),
    workouts: await db.workouts.toArray(),
  }
}

/**
 * A file that adds workouts to the existing data instead of replacing it.
 * Exercises are referenced by name; unknown names are created from `exercises`.
 */
export interface MergeFile {
  app: 'training-app'
  merge: true
  description?: string
  exercises?: Omit<Exercise, 'id'>[]
  workouts: (Omit<Workout, 'id' | 'entries'> & {
    entries: ({ exercise: string; sets: SetEntry[] } | { block: Omit<Block, 'items'> & { items: ({ exercise: string } & Omit<Block['items'][number], 'exerciseId'>)[] } })[]
  })[]
}

/** Adds workouts from a merge file. Workouts already present (same start time and name) are skipped. */
export async function importMerge(data: MergeFile): Promise<{ added: number; skipped: number }> {
  let added = 0
  let skipped = 0
  await db.transaction('rw', db.exercises, db.workouts, async () => {
    const byName = new Map((await db.exercises.toArray()).map((ex) => [ex.name.toLowerCase(), ex.id!]))
    for (const ex of data.exercises ?? []) {
      if (!byName.has(ex.name.toLowerCase())) byName.set(ex.name.toLowerCase(), (await db.exercises.add({ ...ex, custom: true })) as number)
    }
    const existing = new Set((await db.workouts.toArray()).map((w) => `${w.startedAt}|${w.kind}|${w.name ?? w.activity ?? ''}`))
    for (const w of data.workouts) {
      const key = `${w.startedAt}|${w.kind}|${w.name ?? w.activity ?? ''}`
      if (existing.has(key)) {
        skipped++
        continue
      }
      const idOf = (name: string) => {
        const id = byName.get(name.toLowerCase())
        if (id === undefined) throw new Error(`Unknown exercise: ${name}`)
        return id
      }
      const entries: Part[] = w.entries.map((en) =>
        'block' in en
          ? { block: { ...en.block, items: en.block.items.map(({ exercise, ...it }) => ({ ...it, exerciseId: idOf(exercise) })) } }
          : { exerciseId: idOf(en.exercise), sets: en.sets },
      )
      await db.workouts.add({ ...w, entries })
      added++
    }
  })
  return { added, skipped }
}

export async function importAll(data: Backup): Promise<void> {
  if (data.app !== 'training-app') throw new Error('This file is not a Training App backup.')
  await db.transaction('rw', db.exercises, db.templates, db.workouts, async () => {
    await Promise.all([db.exercises.clear(), db.templates.clear(), db.workouts.clear()])
    await db.exercises.bulkAdd(data.exercises)
    await db.templates.bulkAdd(data.templates)
    await db.workouts.bulkAdd(data.workouts)
  })
}
