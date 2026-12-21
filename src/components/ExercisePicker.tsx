import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Muscle } from '../components/bodyData'
import { db } from '../db'
import { MUSCLES, MUSCLE_LABELS, EQUIPMENT_LABELS, type Exercise } from '../types'

interface Props {
  onPick: (ex: Exercise) => void
  onClose?: () => void
}

export function useExerciseFilter() {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<Muscle | ''>('')
  const exercises = useLiveQuery(() => db.exercises.orderBy('name').toArray(), []) ?? []
  const q = query.trim().toLowerCase()
  const filtered = exercises.filter(
    (ex) =>
      (!q || ex.name.toLowerCase().includes(q)) &&
      (!muscle || ex.primary.includes(muscle) || ex.secondary.includes(muscle)),
  )
  const controls = (
    <div className="filters">
      <input type="search" placeholder="Search exercises" value={query} onChange={(e) => setQuery(e.target.value)} />
      <select value={muscle} onChange={(e) => setMuscle(e.target.value as Muscle | '')}>
        <option value="">All muscles</option>
        {MUSCLES.map((m) => (
          <option key={m} value={m}>{MUSCLE_LABELS[m]}</option>
        ))}
      </select>
    </div>
  )
  return { filtered, controls }
}

export function ExerciseRow({ ex }: { ex: Exercise }) {
  return (
    <>
      <span className="row-title">{ex.name}</span>
      <span className="row-sub">
        {ex.primary.map((m) => MUSCLE_LABELS[m]).join(', ')} · {EQUIPMENT_LABELS[ex.equipment]}
      </span>
    </>
  )
}

/** Full-screen sheet to pick an exercise. */
export default function ExercisePicker({ onPick, onClose }: Props) {
  const { filtered, controls } = useExerciseFilter()
  return (
    <div className="sheet">
      <div className="sheet-head">
        <h2>Add exercise</h2>
        {onClose && <button className="ghost" onClick={onClose}>Close</button>}
      </div>
      {controls}
      <ul className="list">
        {filtered.map((ex) => (
          <li key={ex.id}>
            <button className="row" onClick={() => onPick(ex)}>
              <ExerciseRow ex={ex} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
