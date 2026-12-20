import Dexie, { type EntityTable } from 'dexie'
import type { Exercise, Template, Workout, WorkoutEntry, SetEntry } from './types'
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
    const entry = w.entries.find((en) => en.exerciseId === exerciseId)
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
  let entries: WorkoutEntry[] = []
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

export async function importAll(data: Backup): Promise<void> {
  if (data.app !== 'training-app') throw new Error('This file is not a Training App backup.')
  await db.transaction('rw', db.exercises, db.templates, db.workouts, async () => {
    await Promise.all([db.exercises.clear(), db.templates.clear(), db.workouts.clear()])
    await db.exercises.bulkAdd(data.exercises)
    await db.templates.bulkAdd(data.templates)
    await db.workouts.bulkAdd(data.workouts)
  })
}
