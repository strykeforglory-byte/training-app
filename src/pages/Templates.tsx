import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { Exercise, Template, TemplateItem } from '../types'
import ExercisePicker from '../components/ExercisePicker'

export function TemplateList() {
  const templates = useLiveQuery(() => db.templates.orderBy('name').toArray(), []) ?? []
  return (
    <div className="page">
      <div className="page-head">
        <h1>Templates</h1>
        <Link className="button secondary" to="/templates/new">+ New</Link>
      </div>
      <ul className="list">
        {templates.map((t) => (
          <li key={t.id}>
            <Link className="row" to={`/templates/${t.id}`}>
              <span className="row-title">{t.name}</span>
              <span className="row-sub">{t.items.length} exercises</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function TemplateEdit() {
  const { id } = useParams()
  const isNew = id === undefined
  const tId = Number(id)
  const existing = useLiveQuery(() => (isNew ? undefined : db.templates.get(tId)), [tId, isNew])
  if (!isNew && !existing) return <div className="page"><p className="muted">Loading…</p></div>
  return <TemplateForm key={existing?.id ?? 'new'} initial={existing} />
}

function TemplateForm({ initial }: { initial?: Template }) {
  const navigate = useNavigate()
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? []
  const byId = new Map(exercises.map((e) => [e.id!, e]))
  const [name, setName] = useState(initial?.name ?? '')
  const [items, setItems] = useState<TemplateItem[]>(initial?.items ?? [])
  const [picking, setPicking] = useState(false)

  const update = (i: number, patch: Partial<TemplateItem>) => setItems(items.map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= items.length) return
    const next = [...items]
    ;[next[i], next[j]] = [next[j], next[i]]
    setItems(next)
  }
  const add = (ex: Exercise) => {
    setItems([...items, ex.tracking === 'time' ? { exerciseId: ex.id!, sets: 3, seconds: 30 } : { exerciseId: ex.id!, sets: 3, reps: 10 }])
    setPicking(false)
  }
  const save = async () => {
    if (!name.trim()) return alert('Please enter a name.')
    const data = { name: name.trim(), items }
    if (initial?.id) await db.templates.update(initial.id, data)
    else await db.templates.add(data)
    navigate('/templates')
  }
  const remove = async () => {
    if (!initial?.id || !confirm('Delete this template?')) return
    await db.templates.delete(initial.id)
    navigate('/templates')
  }

  if (picking) return <ExercisePicker onPick={add} onClose={() => setPicking(false)} />

  return (
    <div className="page">
      <h1>{initial ? 'Edit template' : 'New template'}</h1>
      <div className="form">
        <label>Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Push" /></label>
      </div>
      {items.map((it, i) => {
        const ex = byId.get(it.exerciseId)
        const isTime = ex?.tracking === 'time'
        return (
          <section key={i} className="card">
            <div className="card-head">
              <h3>{ex?.name ?? 'Deleted exercise'}</h3>
              <div className="icon-buttons">
                <button className="ghost" aria-label="Move up" onClick={() => move(i, -1)}>↑</button>
                <button className="ghost" aria-label="Move down" onClick={() => move(i, 1)}>↓</button>
                <button className="ghost" aria-label="Remove" onClick={() => setItems(items.filter((_, j) => j !== i))}>✕</button>
              </div>
            </div>
            <div className="inline-fields">
              <label>Sets<input type="number" inputMode="numeric" value={it.sets} onChange={(e) => update(i, { sets: Number(e.target.value) || 1 })} /></label>
              {isTime ? (
                <label>Seconds<input type="number" inputMode="numeric" value={it.seconds ?? ''} onChange={(e) => update(i, { seconds: Number(e.target.value) || undefined })} /></label>
              ) : (
                <label>Reps<input type="number" inputMode="numeric" value={it.reps ?? ''} onChange={(e) => update(i, { reps: Number(e.target.value) || undefined })} /></label>
              )}
            </div>
          </section>
        )
      })}
      <button className="secondary big" onClick={() => setPicking(true)}>+ Add exercise</button>
      <button className="primary big" onClick={save}>Save template</button>
      {initial && <button className="danger" onClick={remove}>Delete template</button>}
    </div>
  )
}
