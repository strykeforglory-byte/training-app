import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Muscle } from '../components/bodyData'
import { db } from '../db'
import BodyMap from '../components/BodyMap'
import ProgressChart from '../components/ProgressChart'
import { ExerciseRow, useExerciseFilter } from '../components/ExercisePicker'
import { EQUIPMENT_LABELS, MUSCLES, MUSCLE_LABELS, TRACKING_LABELS, type Equipment, type Exercise, type Tracking } from '../types'
import { blockHistoryFor, blockResult, blockTitle, formatDate, formatItem, formatSet, historyFor, partExerciseIds, scoreLabel } from '../util'

export function ExerciseList() {
  const { filtered, controls } = useExerciseFilter()
  return (
    <div className="page">
      <div className="page-head">
        <h1>Exercises</h1>
        <Link className="button secondary" to="/exercises/new">+ New</Link>
      </div>
      {controls}
      <ul className="list">
        {filtered.map((ex) => (
          <li key={ex.id}>
            <Link className="row" to={`/exercises/${ex.id}`}>
              <ExerciseRow ex={ex} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ExerciseDetail() {
  const { id } = useParams()
  const exId = Number(id)
  const ex = useLiveQuery(() => db.exercises.get(exId), [exId])
  const workouts = useLiveQuery(() => db.workouts.toArray(), []) ?? []
  if (!ex) return <div className="page"><p className="muted">Loading…</p></div>
  const history = historyFor(ex, workouts)
  const blockHistory = blockHistoryFor(ex, workouts)
  return (
    <div className="page">
      <div className="page-head">
        <h1>{ex.name}</h1>
        <Link className="button secondary" to={`/exercises/${ex.id}/edit`}>Edit</Link>
      </div>
      <BodyMap primary={ex.primary} secondary={ex.secondary} />
      <p className="legend">
        <span className="swatch primary" /> {ex.primary.map((m) => MUSCLE_LABELS[m]).join(', ')}
        {ex.secondary.length > 0 && (
          <>
            <br />
            <span className="swatch secondary" /> {ex.secondary.map((m) => MUSCLE_LABELS[m]).join(', ')}
          </>
        )}
      </p>
      <p className="muted">{EQUIPMENT_LABELS[ex.equipment]} · {TRACKING_LABELS[ex.tracking]}</p>
      {ex.note && <p className="note">{ex.note}</p>}
      <h2>Progress</h2>
      <ProgressChart points={history} label={scoreLabel(ex)} />
      <h2>History</h2>
      {history.length === 0 && blockHistory.length === 0 && <p className="muted">Not logged yet.</p>}
      <ul className="list">
        {[...history].reverse().map((h) => (
          <li key={h.workout.id}>
            <Link className="row" to={`/history/${h.workout.id}`}>
              <span className="row-title">{formatDate(h.workout.startedAt)}</span>
              <span className="row-sub">{h.sets.map((s) => formatSet(s, ex)).join(', ')}</span>
            </Link>
          </li>
        ))}
      </ul>
      {blockHistory.length > 0 && (
        <>
          <h2>In AMRAP / EMOM / For time</h2>
          <ul className="list">
            {blockHistory.map((h, i) => (
              <li key={i}>
                <Link className="row" to={`/history/${h.workout.id}`}>
                  <span className="row-title">{formatDate(h.workout.startedAt)} · {blockTitle(h.block)}</span>
                  <span className="row-sub">
                    {formatItem(h.item, ex)} · {blockResult(h.block)}
                    {h.total > 0 ? ` · ${h.total}${ex.tracking === 'time' ? ' s' : ' reps'} total` : ''}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

export function ExerciseEdit() {
  const { id } = useParams()
  const isNew = id === undefined
  const exId = Number(id)
  const navigate = useNavigate()
  const existing = useLiveQuery(() => (isNew ? undefined : db.exercises.get(exId)), [exId, isNew])
  if (!isNew && !existing) return <div className="page"><p className="muted">Loading…</p></div>
  return <ExerciseForm key={existing?.id ?? 'new'} initial={existing} onSaved={(newId) => navigate(`/exercises/${newId}`, { replace: true })} />
}

function ExerciseForm({ initial, onSaved }: { initial?: Exercise; onSaved: (id: number) => void }) {
  const navigate = useNavigate()
  const [name, setName] = useState(initial?.name ?? '')
  const [equipment, setEquipment] = useState<Equipment>(initial?.equipment ?? 'bodyweight')
  const [tracking, setTracking] = useState<Tracking>(initial?.tracking ?? 'reps')
  const [primary, setPrimary] = useState<Muscle[]>(initial?.primary ?? [])
  const [secondary, setSecondary] = useState<Muscle[]>(initial?.secondary ?? [])
  const [note, setNote] = useState(initial?.note ?? '')

  // Tapping a muscle cycles: none → primary → secondary → none
  const cycle = (m: Muscle) => {
    if (!MUSCLES.includes(m)) return
    if (primary.includes(m)) {
      setPrimary(primary.filter((x) => x !== m))
      setSecondary([...secondary, m])
    } else if (secondary.includes(m)) {
      setSecondary(secondary.filter((x) => x !== m))
    } else {
      setPrimary([...primary, m])
    }
  }

  const save = async () => {
    if (!name.trim()) return alert('Please enter a name.')
    const data: Exercise = { name: name.trim(), equipment, tracking, primary, secondary, note: note.trim() || undefined, custom: initial?.custom ?? true }
    if (initial?.id) {
      await db.exercises.put({ ...data, id: initial.id })
      onSaved(initial.id)
    } else {
      onSaved((await db.exercises.add(data)) as number)
    }
  }
  const remove = async () => {
    if (!initial?.id) return
    const used = await db.workouts.filter((w) => w.entries.some((e) => partExerciseIds(e).includes(initial.id!))).count()
    if (used > 0) return alert(`This exercise is used in ${used} workout(s) and can't be deleted.`)
    if (!confirm('Delete this exercise?')) return
    await db.exercises.delete(initial.id)
    navigate('/exercises', { replace: true })
  }

  return (
    <div className="page">
      <h1>{initial ? 'Edit exercise' : 'New exercise'}</h1>
      <div className="form">
        <label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>
          Equipment
          <select value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment)}>
            {Object.entries(EQUIPMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>
          Tracking
          <select value={tracking} onChange={(e) => setTracking(e.target.value as Tracking)}>
            {Object.entries(TRACKING_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <p className="muted small">Tap muscles: once = main muscle (dark red), twice = secondary (light red), three times = off.</p>
        <BodyMap primary={primary} secondary={secondary} size={150} onMuscleClick={cycle} />
        <label>Note<textarea value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <button className="primary big" onClick={save}>Save</button>
        {initial && <button className="danger" onClick={remove}>Delete exercise</button>}
      </div>
    </div>
  )
}
