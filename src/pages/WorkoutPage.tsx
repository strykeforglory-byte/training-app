import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, buildEntry } from '../db'
import type { Exercise, SetEntry, Workout, WorkoutEntry } from '../types'
import ExercisePicker from '../components/ExercisePicker'
import { formatDuration, formatSet } from '../util'

export default function WorkoutPage() {
  const { id } = useParams()
  const workoutId = Number(id)
  const navigate = useNavigate()
  const workout = useLiveQuery(() => db.workouts.get(workoutId), [workoutId])
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? []
  const byId = new Map(exercises.map((e) => [e.id!, e]))
  const [picking, setPicking] = useState(false)
  // Local copy of the entries is the source of truth while editing; every change is
  // written through to IndexedDB. This avoids lost updates from fast consecutive taps.
  const entriesRef = useRef<WorkoutEntry[] | null>(null)
  const [entriesState, setEntriesState] = useState<WorkoutEntry[] | null>(null)
  useEffect(() => {
    if (workout && entriesRef.current === null) {
      entriesRef.current = workout.entries
      setEntriesState(workout.entries)
    }
  }, [workout])

  if (!workout || !entriesState) return <div className="page"><p className="muted">Loading…</p></div>

  const save = (patch: Partial<Workout>) => db.workouts.update(workoutId, patch)
  const mutate = (fn: (entries: WorkoutEntry[]) => void) => {
    const next = structuredClone(entriesRef.current ?? [])
    fn(next)
    entriesRef.current = next
    setEntriesState(next)
    return save({ entries: next })
  }

  const updateSet = (ei: number, si: number, patch: Partial<SetEntry>) =>
    mutate((entries) => {
      entries[ei].sets[si] = { ...entries[ei].sets[si], ...patch }
    })
  const addSet = (ei: number) =>
    mutate((entries) => {
      const last = entries[ei].sets.at(-1)
      entries[ei].sets.push({ weight: last?.weight, reps: last?.reps, seconds: last?.seconds, done: false })
    })
  const removeSet = (ei: number, si: number) => mutate((entries) => void entries[ei].sets.splice(si, 1))
  const removeEntry = (ei: number) => mutate((entries) => void entries.splice(ei, 1))
  const moveEntry = (ei: number, dir: -1 | 1) =>
    mutate((entries) => {
      const j = ei + dir
      if (j < 0 || j >= entries.length) return
      ;[entries[ei], entries[j]] = [entries[j], entries[ei]]
    })
  const addExercise = async (ex: Exercise) => {
    setPicking(false)
    const entry = await buildEntry(ex.id!, undefined, workoutId)
    await mutate((entries) => void entries.push(entry))
  }
  const finish = async () => {
    // Drop sets that were never ticked off, and exercises left empty.
    const entries = (entriesRef.current ?? [])
      .map((en) => ({ ...en, sets: en.sets.filter((s) => s.done) }))
      .filter((en) => en.sets.length > 0)
    if (entries.length === 0 && !confirm('No sets were ticked off. Discard this workout?')) return
    if (entries.length === 0) {
      await db.workouts.delete(workoutId)
      navigate('/')
      return
    }
    await save({ entries, endedAt: Date.now() })
    navigate(`/history/${workoutId}`)
  }
  const discard = async () => {
    if (!confirm('Discard this workout? Nothing will be saved.')) return
    await db.workouts.delete(workoutId)
    navigate('/')
  }

  if (workout.endedAt !== undefined) return <Navigate to={`/history/${workoutId}`} replace />

  if (picking) return <ExercisePicker onPick={addExercise} onClose={() => setPicking(false)} />

  return (
    <div className="page">
      <div className="page-head">
        <input className="title-input" value={workout.name ?? ''} placeholder="Workout" onChange={(e) => save({ name: e.target.value })} />
        <span className="muted">{formatDuration(Date.now() - workout.startedAt)}</span>
      </div>

      {entriesState.map((entry, ei) => {
        const ex = byId.get(entry.exerciseId)
        if (!ex) return null
        return (
          <section key={ei} className="card">
            <div className="card-head">
              <h3>{ex.name}</h3>
              <div className="icon-buttons">
                <button className="ghost" aria-label="Move up" onClick={() => moveEntry(ei, -1)}>↑</button>
                <button className="ghost" aria-label="Move down" onClick={() => moveEntry(ei, 1)}>↓</button>
                <button className="ghost" aria-label="Remove exercise" onClick={() => removeEntry(ei)}>✕</button>
              </div>
            </div>
            <LastTime exercise={ex} workoutId={workoutId} />
            <div className={`sets sets-${ex.tracking}`}>
              <div className="set-row set-head">
                <span>#</span>
                {ex.tracking !== 'time' && <span>{ex.tracking === 'reps' ? '+kg' : 'kg'}</span>}
                <span>{ex.tracking === 'time' ? 'sec' : 'reps'}</span>
                <span>✓</span>
                <span />
              </div>
              {entry.sets.map((set, si) => (
                <div key={si} className={`set-row ${set.done ? 'done' : ''}`}>
                  <span>{si + 1}</span>
                  {ex.tracking !== 'time' && (
                    <NumInput value={set.weight} step={0.5} onChange={(v) => updateSet(ei, si, { weight: v })} />
                  )}
                  {ex.tracking === 'time' ? (
                    <NumInput value={set.seconds} onChange={(v) => updateSet(ei, si, { seconds: v })} />
                  ) : (
                    <NumInput value={set.reps} onChange={(v) => updateSet(ei, si, { reps: v })} />
                  )}
                  <button className={`check ${set.done ? 'on' : ''}`} aria-label="Set done" onClick={() => updateSet(ei, si, { done: !set.done })}>✓</button>
                  <button className="ghost small" aria-label="Remove set" onClick={() => removeSet(ei, si)}>✕</button>
                </div>
              ))}
            </div>
            <button className="secondary" onClick={() => addSet(ei)}>+ Add set</button>
          </section>
        )
      })}

      <button className="secondary big" onClick={() => setPicking(true)}>+ Add exercise</button>
      <textarea placeholder="Notes" value={workout.note ?? ''} onChange={(e) => save({ note: e.target.value })} />
      <button className="primary big" onClick={finish}>Finish workout</button>
      <button className="danger" onClick={discard}>Discard workout</button>
    </div>
  )
}

function NumInput({ value, onChange, step = 1 }: { value?: number; onChange: (v: number | undefined) => void; step?: number }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      step={step}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
      onFocus={(e) => e.target.select()}
    />
  )
}

function LastTime({ exercise, workoutId }: { exercise: Exercise; workoutId: number }) {
  const last = useLiveQuery(async () => {
    const ws = await db.workouts.orderBy('startedAt').reverse().toArray()
    return ws.find((w) => w.id !== workoutId && w.endedAt !== undefined && w.entries.some((e) => e.exerciseId === exercise.id))
  }, [exercise.id, workoutId])
  if (!last) return null
  const sets = last.entries.find((e) => e.exerciseId === exercise.id)!.sets
  return (
    <p className="muted small">
      Last time: {sets.map((s) => formatSet(s, exercise)).join(', ')}
    </p>
  )
}
