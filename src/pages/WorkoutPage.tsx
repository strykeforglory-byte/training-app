import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, buildEntry } from '../db'
import { BLOCK_LABELS, isBlock, isSets, type Block, type BlockType, type Exercise, type Part, type SetEntry, type Workout, type WorkoutEntry } from '../types'
import ExercisePicker from '../components/ExercisePicker'
import BlockCard from '../components/BlockCard'
import { blockTitle, formatDuration, formatSet } from '../util'

export default function WorkoutPage() {
  const { id } = useParams()
  const workoutId = Number(id)
  const navigate = useNavigate()
  const workout = useLiveQuery(() => db.workouts.get(workoutId), [workoutId])
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? []
  const byId = new Map(exercises.map((e) => [e.id!, e]))
  const [picking, setPicking] = useState(false)
  const [addingBlock, setAddingBlock] = useState(false)
  // Local copy of the entries is the source of truth while editing; every change is
  // written through to IndexedDB. This avoids lost updates from fast consecutive taps.
  const entriesRef = useRef<Part[] | null>(null)
  const [entriesState, setEntriesState] = useState<Part[] | null>(null)
  useEffect(() => {
    if (workout && entriesRef.current === null) {
      entriesRef.current = workout.entries
      setEntriesState(workout.entries)
    }
  }, [workout])

  if (!workout || !entriesState) return <div className="page"><p className="muted">Loading…</p></div>

  const save = (patch: Partial<Workout>) => db.workouts.update(workoutId, patch)
  const mutate = (fn: (entries: Part[]) => void) => {
    const next = structuredClone(entriesRef.current ?? [])
    fn(next)
    entriesRef.current = next
    setEntriesState(next)
    return save({ entries: next })
  }

  const mutateSets = (ei: number, fn: (en: WorkoutEntry) => void) => mutate((entries) => fn(entries[ei] as WorkoutEntry))
  const mutateBlock = (ei: number) => (fn: (b: Block) => void) => mutate((entries) => fn((entries[ei] as { block: Block }).block))
  const updateSet = (ei: number, si: number, patch: Partial<SetEntry>) =>
    mutateSets(ei, (en) => {
      en.sets[si] = { ...en.sets[si], ...patch }
    })
  const addSet = (ei: number) =>
    mutateSets(ei, (en) => {
      const last = en.sets.at(-1)
      en.sets.push({ weight: last?.weight, reps: last?.reps, seconds: last?.seconds, done: false })
    })
  const removeSet = (ei: number, si: number) => mutateSets(ei, (en) => void en.sets.splice(si, 1))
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
  const addBlock = (block: Block) => {
    setAddingBlock(false)
    mutate((entries) => void entries.push({ block }))
  }
  const finish = async () => {
    // Drop sets that were never ticked off, and exercises left empty.
    // Drop empty blocks, and stop any timer that is still running.
    const entries = (entriesRef.current ?? [])
      .map((en): Part => {
        if (isSets(en)) return { ...en, sets: en.sets.filter((s) => s.done) }
        const { timerStartedAt: _unused, ...block } = en.block
        return { block }
      })
      .filter((en) => (isSets(en) ? en.sets.length > 0 : en.block.items.length > 0))
    if (entries.length === 0 && !confirm('Nothing was logged. Discard this workout?')) return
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
  if (addingBlock) return <BlockPicker workoutId={workoutId} onPick={addBlock} onClose={() => setAddingBlock(false)} byId={byId} />

  return (
    <div className="page">
      <div className="page-head">
        <input className="title-input" value={workout.name ?? ''} placeholder="Workout" onChange={(e) => save({ name: e.target.value })} />
        <span className="muted">{formatDuration(Date.now() - workout.startedAt)}</span>
      </div>

      {entriesState.map((entry, ei) => {
        if (isBlock(entry))
          return (
            <BlockCard
              key={ei}
              block={entry.block}
              byId={byId}
              onChange={mutateBlock(ei)}
              onRemove={() => confirm('Remove this block?') && removeEntry(ei)}
              onMove={(dir) => moveEntry(ei, dir)}
            />
          )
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

      <div className="add-row">
        <button className="secondary big" onClick={() => setPicking(true)}>+ Exercise</button>
        <button className="secondary big" onClick={() => setAddingBlock(true)}>+ AMRAP / EMOM</button>
      </div>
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
    return ws.find((w) => w.id !== workoutId && w.endedAt !== undefined && w.entries.some((e) => isSets(e) && e.exerciseId === exercise.id))
  }, [exercise.id, workoutId])
  if (!last) return null
  const sets = last.entries.filter(isSets).find((e) => e.exerciseId === exercise.id)!.sets
  return (
    <p className="muted small">
      Last time: {sets.map((s) => formatSet(s, exercise)).join(', ')}
    </p>
  )
}

const NEW_BLOCKS: Record<BlockType, Block> = {
  amrap: { type: 'amrap', minutes: 20, items: [], result: {} },
  emom: { type: 'emom', minutes: 10, intervalSec: 60, items: [], result: {} },
  fortime: { type: 'fortime', rounds: 5, items: [], result: {} },
}

/** Choose a new empty block, or repeat one from a recent workout (without its result). */
function BlockPicker({ workoutId, byId, onPick, onClose }: { workoutId: number; byId: Map<number, Exercise>; onPick: (b: Block) => void; onClose: () => void }) {
  const recent = useLiveQuery(async () => {
    const ws = await db.workouts.orderBy('startedAt').reverse().limit(60).toArray()
    const seen = new Set<string>()
    const out: { block: Block; date: number }[] = []
    for (const w of ws) {
      if (w.id === workoutId) continue
      for (const p of w.entries) {
        if (!isBlock(p)) continue
        const key = JSON.stringify([p.block.type, p.block.minutes, p.block.intervalSec, p.block.rounds, p.block.items])
        if (seen.has(key)) continue
        seen.add(key)
        out.push({ block: p.block, date: w.startedAt })
      }
    }
    return out.slice(0, 10)
  }, [workoutId]) ?? []
  return (
    <div className="sheet">
      <div className="sheet-head">
        <h2>Add timed block</h2>
        <button className="ghost" onClick={onClose}>Close</button>
      </div>
      <div className="chips">
        {(Object.keys(NEW_BLOCKS) as BlockType[]).map((t) => (
          <button key={t} className="chip" onClick={() => onPick(structuredClone(NEW_BLOCKS[t]))}>New {BLOCK_LABELS[t]}</button>
        ))}
      </div>
      {recent.length > 0 && <h2 className="sub">Repeat a recent one</h2>}
      <ul className="list">
        {recent.map(({ block, date }, i) => (
          <li key={i}>
            <button className="row" onClick={() => onPick({ ...structuredClone(block), result: {}, timerStartedAt: undefined })}>
              <span className="row-title">{blockTitle(block)}</span>
              <span className="row-sub">
                {block.items.map((it) => byId.get(it.exerciseId)?.name ?? '?').join(', ')} · {new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
