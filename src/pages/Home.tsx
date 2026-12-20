import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, startWorkout } from '../db'
import { formatDate, formatDuration, toDateInput } from '../util'

const ACTIVITY_PRESETS = ['Padel', 'Ninja']

export default function Home() {
  const navigate = useNavigate()
  const templates = useLiveQuery(() => db.templates.orderBy('name').toArray(), []) ?? []
  const recent = useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().limit(5).toArray(), []) ?? []
  const active = recent.find((w) => w.kind === 'strength' && w.endedAt === undefined)
  const [showActivity, setShowActivity] = useState(false)

  const start = async (templateId?: number) => {
    const id = await startWorkout(templateId)
    navigate(`/workout/${id}`)
  }

  return (
    <div className="page">
      <h1>Training</h1>
      {active ? (
        <button className="primary big" onClick={() => navigate(`/workout/${active.id}`)}>
          Continue workout ({formatDuration(Date.now() - active.startedAt)})
        </button>
      ) : (
        <>
          <button className="primary big" onClick={() => start()}>Start empty workout</button>
          {templates.length > 0 && (
            <>
              <h2>Start from template</h2>
              <div className="chips">
                {templates.map((t) => (
                  <button key={t.id} className="chip" onClick={() => start(t.id)}>{t.name}</button>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <button className="secondary" onClick={() => setShowActivity((v) => !v)}>
        {showActivity ? 'Cancel' : 'Log other sport (Padel, Ninja, …)'}
      </button>
      {showActivity && <ActivityForm onDone={() => setShowActivity(false)} />}

      <h2>Recent</h2>
      {recent.length === 0 && <p className="muted">No workouts yet.</p>}
      <ul className="list">
        {recent.map((w) => (
          <li key={w.id}>
            <Link className="row" to={w.kind === 'activity' ? `/history/${w.id}` : w.endedAt ? `/history/${w.id}` : `/workout/${w.id}`}>
              <span className="row-title">{w.kind === 'activity' ? w.activity : w.name || 'Workout'}</span>
              <span className="row-sub">
                {formatDate(w.startedAt)}
                {w.kind === 'activity' && w.durationMin ? ` · ${w.durationMin} min` : ''}
                {w.kind === 'strength' && w.endedAt ? ` · ${w.entries.length} exercises` : ''}
                {w.kind === 'strength' && !w.endedAt ? ' · running' : ''}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ActivityForm({ onDone }: { onDone: () => void }) {
  const [activity, setActivity] = useState(ACTIVITY_PRESETS[0])
  const [date, setDate] = useState(toDateInput(Date.now()))
  const [duration, setDuration] = useState('60')
  const [note, setNote] = useState('')
  const save = async () => {
    const startedAt = new Date(`${date}T12:00:00`).getTime()
    const durationMin = Number(duration) || undefined
    await db.workouts.add({
      kind: 'activity',
      activity: activity.trim() || 'Activity',
      startedAt,
      endedAt: startedAt + (durationMin ?? 0) * 60000,
      durationMin,
      note: note.trim() || undefined,
      entries: [],
    })
    onDone()
  }
  return (
    <div className="card form">
      <label>
        Sport
        <input list="activity-presets" value={activity} onChange={(e) => setActivity(e.target.value)} />
        <datalist id="activity-presets">
          {ACTIVITY_PRESETS.map((a) => <option key={a} value={a} />)}
        </datalist>
      </label>
      <label>
        Date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label>
        Duration (min)
        <input type="number" inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} />
      </label>
      <label>
        Note
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="optional" />
      </label>
      <button className="primary" onClick={save}>Save</button>
    </div>
  )
}
