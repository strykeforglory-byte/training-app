import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Muscle } from 'react-body-highlighter'
import { db } from '../db'
import BodyMap from '../components/BodyMap'
import { MUSCLES, MUSCLE_LABELS } from '../types'
import { formatDate, formatDuration, formatSet } from '../util'

export function HistoryList() {
  const workouts = useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().toArray(), []) ?? []
  const done = workouts.filter((w) => w.endedAt !== undefined)
  return (
    <div className="page">
      <h1>History</h1>
      {done.length === 0 && <p className="muted">No finished workouts yet.</p>}
      <ul className="list">
        {done.map((w) => (
          <li key={w.id}>
            <Link className="row" to={`/history/${w.id}`}>
              <span className="row-title">{w.kind === 'activity' ? w.activity : w.name || 'Workout'}</span>
              <span className="row-sub">
                {formatDate(w.startedAt)}
                {w.kind === 'activity'
                  ? w.durationMin ? ` · ${w.durationMin} min` : ''
                  : ` · ${w.entries.length} exercises · ${w.entries.reduce((n, e) => n + e.sets.length, 0)} sets`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function HistoryDetail() {
  const { id } = useParams()
  const workoutId = Number(id)
  const navigate = useNavigate()
  const workout = useLiveQuery(() => db.workouts.get(workoutId), [workoutId])
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? []
  const byId = new Map(exercises.map((e) => [e.id!, e]))
  if (!workout) return <div className="page"><p className="muted">Not found.</p></div>

  const remove = async () => {
    if (!confirm('Delete this entry permanently?')) return
    await db.workouts.delete(workoutId)
    navigate('/history')
  }

  // Muscles trained overall: a muscle counts as main if any exercise has it as a main muscle.
  const primarySet = new Set<Muscle>()
  const secondarySet = new Set<Muscle>()
  for (const en of workout.entries) {
    const ex = byId.get(en.exerciseId)
    ex?.primary.forEach((m) => primarySet.add(m))
    ex?.secondary.forEach((m) => secondarySet.add(m))
  }
  const primary = MUSCLES.filter((m) => primarySet.has(m))
  const secondary = MUSCLES.filter((m) => secondarySet.has(m) && !primarySet.has(m))

  return (
    <div className="page">
      <h1>{workout.kind === 'activity' ? workout.activity : workout.name || 'Workout'}</h1>
      <p className="muted">
        {formatDate(workout.startedAt)}
        {workout.kind === 'activity' && workout.durationMin ? ` · ${workout.durationMin} min` : ''}
        {workout.kind === 'strength' && workout.endedAt && workout.endedAt > workout.startedAt ? ` · ${formatDuration(workout.endedAt - workout.startedAt)}` : ''}
      </p>
      {primary.length > 0 && (
        <>
          <BodyMap primary={primary} secondary={secondary} />
          <p className="legend">
            <span className="swatch primary" /> {primary.map((m) => MUSCLE_LABELS[m]).join(', ')}
            {secondary.length > 0 && (
              <>
                <br />
                <span className="swatch secondary" /> {secondary.map((m) => MUSCLE_LABELS[m]).join(', ')}
              </>
            )}
          </p>
        </>
      )}
      {workout.entries.map((en, i) => {
        const ex = byId.get(en.exerciseId)
        return (
          <section key={i} className="card">
            <h3>{ex ? <Link to={`/exercises/${ex.id}`}>{ex.name}</Link> : 'Deleted exercise'}</h3>
            <ol className="setlist">
              {en.sets.map((s, j) => <li key={j}>{formatSet(s, ex)}</li>)}
            </ol>
          </section>
        )
      })}
      {workout.note && <p className="note">{workout.note}</p>}
      <button className="danger" onClick={remove}>Delete</button>
    </div>
  )
}
