import { useEffect, useRef, useState } from 'react'
import ExercisePicker from './ExercisePicker'
import { BLOCK_LABELS, type Block, type BlockItem, type BlockType, type Exercise } from '../types'
import { blockTitle, emomIntervals, formatClock, parseClock } from '../util'

interface Props {
  block: Block
  byId: Map<number, Exercise>
  onChange: (fn: (b: Block) => void) => void
  onRemove: () => void
  onMove: (dir: -1 | 1) => void
}

const COUNTDOWN_MS = 3000

/** Editor + timer for an AMRAP, EMOM or "for time" block inside a running workout. */
export default function BlockCard({ block, byId, onChange, onRemove, onMove }: Props) {
  const [picking, setPicking] = useState(false)
  const running = block.timerStartedAt !== undefined

  const setItem = (i: number, patch: Partial<BlockItem>) => onChange((b) => void (b.items[i] = { ...b.items[i], ...patch }))
  const addItem = (ex: Exercise) => {
    setPicking(false)
    onChange((b) => void b.items.push(ex.tracking === 'time' ? { exerciseId: ex.id!, seconds: 30 } : { exerciseId: ex.id!, reps: 10 }))
  }
  const setType = (type: BlockType) =>
    onChange((b) => {
      b.type = type
      b.result = {}
      if (type === 'amrap' && !b.minutes) b.minutes = 20
      if (type === 'emom') {
        b.minutes ||= 10
        b.intervalSec ||= 60
      }
      if (type === 'fortime') b.rounds ||= 5
    })

  if (picking) return <ExercisePicker onPick={addItem} onClose={() => setPicking(false)} />

  return (
    <section className="card block-card">
      <div className="card-head">
        <h3>{blockTitle(block)}</h3>
        <div className="icon-buttons">
          <button className="ghost" aria-label="Move up" onClick={() => onMove(-1)}>↑</button>
          <button className="ghost" aria-label="Move down" onClick={() => onMove(1)}>↓</button>
          <button className="ghost" aria-label="Remove block" onClick={onRemove}>✕</button>
        </div>
      </div>

      {!running && (
        <>
          <div className="segmented">
            {(Object.keys(BLOCK_LABELS) as BlockType[]).map((t) => (
              <button key={t} className={block.type === t ? 'on' : ''} onClick={() => setType(t)}>{BLOCK_LABELS[t]}</button>
            ))}
          </div>
          <div className="inline-fields">
            {block.type === 'fortime' && (
              <label>Rounds<NumField value={block.rounds} onChange={(v) => onChange((b) => void (b.rounds = v))} /></label>
            )}
            <label>
              {block.type === 'fortime' ? 'Time cap (min)' : 'Minutes'}
              <NumField value={block.minutes} onChange={(v) => onChange((b) => void (b.minutes = v))} />
            </label>
            {block.type === 'emom' && (
              <label>Every (sec)<NumField value={block.intervalSec} onChange={(v) => onChange((b) => void (b.intervalSec = v))} /></label>
            )}
          </div>
          {block.type === 'emom' && (
            <label className="checkbox">
              <input type="checkbox" checked={!!block.alternate} onChange={(e) => onChange((b) => void (b.alternate = e.target.checked))} />
              Alternate exercises (one per interval)
            </label>
          )}
        </>
      )}

      <div className="block-items">
        {block.items.map((it, i) => {
          const ex = byId.get(it.exerciseId)
          const isTime = ex?.tracking === 'time'
          return (
            <div key={i} className="block-item">
              <span className="block-item-name">{ex?.name ?? 'Deleted exercise'}</span>
              <NumField value={isTime ? it.seconds : it.reps} onChange={(v) => setItem(i, isTime ? { seconds: v } : { reps: v })} />
              <span className="unit">{isTime ? 's' : 'reps'}</span>
              <NumField value={it.weight} step={0.5} placeholder="kg" onChange={(v) => setItem(i, { weight: v })} />
              <button className="ghost small" aria-label="Remove" onClick={() => onChange((b) => void b.items.splice(i, 1))}>✕</button>
            </div>
          )
        })}
      </div>
      {!running && <button className="secondary" onClick={() => setPicking(true)}>+ Add exercise</button>}

      {block.items.length > 0 && <Timer block={block} byId={byId} onChange={onChange} />}
      <ResultFields block={block} onChange={onChange} />
    </section>
  )
}

function Timer({ block, byId, onChange }: Pick<Props, 'block' | 'byId' | 'onChange'>) {
  const [now, setNow] = useState(Date.now())
  const audio = useRef<AudioContext | null>(null)
  const lastBeep = useRef<string>('')
  const wakeLock = useRef<WakeLockSentinel | null>(null)
  const start = block.timerStartedAt
  const running = start !== undefined

  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(t)
  }, [running])

  const beep = (freq = 880, ms = 150) => {
    const ctx = audio.current
    if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq
    gain.gain.value = 0.3
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + ms / 1000)
    navigator.vibrate?.(ms)
  }
  const beepOnce = (key: string, freq?: number, ms?: number) => {
    if (lastBeep.current === key) return
    lastBeep.current = key
    beep(freq, ms)
  }

  const stop = (patch?: (b: Block) => void) => {
    wakeLock.current?.release().catch(() => {})
    wakeLock.current = null
    onChange((b) => {
      delete b.timerStartedAt
      patch?.(b)
    })
  }

  const begin = async () => {
    audio.current ??= new AudioContext()
    await audio.current.resume().catch(() => {})
    try {
      wakeLock.current = (await navigator.wakeLock?.request('screen')) ?? null
    } catch {
      /* wake lock is optional */
    }
    lastBeep.current = ''
    setNow(Date.now())
    onChange((b) => {
      b.timerStartedAt = Date.now() + COUNTDOWN_MS
      b.result = {}
    })
  }

  const elapsedMs = running ? now - start : 0
  const elapsed = elapsedMs / 1000
  const capSec = block.minutes ? block.minutes * 60 : undefined
  const interval = block.intervalSec || 60
  const totalIntervals = emomIntervals(block)

  // Countdown beeps and end-of-timer handling
  useEffect(() => {
    if (!running) return
    if (elapsedMs < 0) {
      beepOnce(`cd${Math.ceil(-elapsedMs / 1000)}`, 660)
      return
    }
    if (elapsedMs < 1000) beepOnce('go', 1100, 400)
    if (block.type === 'amrap' && capSec !== undefined) {
      const left = capSec - elapsed
      if (left <= 3 && left > 0) beepOnce(`end${Math.ceil(left)}`, 660)
      if (left <= 0) {
        beep(1100, 800)
        stop()
      }
    } else if (block.type === 'emom') {
      const idx = Math.floor(elapsed / interval)
      const left = interval - (elapsed % interval)
      if (left <= 3 && left > 0 && elapsed > 1) beepOnce(`i${idx}-${Math.ceil(left)}`, 660)
      if (idx > 0) beepOnce(`i${idx}`, 1100, 400)
      if (totalIntervals !== undefined && idx >= totalIntervals) {
        beep(1100, 800)
        stop((b) => void (b.result.rounds = totalIntervals))
      }
    } else if (block.type === 'fortime' && capSec !== undefined && elapsed >= capSec) {
      beep(1100, 800)
      stop((b) => void (b.result.timeSec = capSec))
    }
  })

  if (!running) {
    return (
      <button className="primary big" onClick={begin}>
        ▶ Start {block.type === 'fortime' ? 'stopwatch' : 'timer'}
      </button>
    )
  }

  if (elapsedMs < 0) {
    return (
      <div className="timer">
        <div className="timer-label">Get ready</div>
        <div className="timer-clock">{Math.ceil(-elapsedMs / 1000)}</div>
        <button className="danger" onClick={() => stop()}>Cancel</button>
      </div>
    )
  }

  const rounds = block.result.rounds ?? 0
  const addRound = (d: number) => onChange((b) => void (b.result.rounds = Math.max(0, (b.result.rounds ?? 0) + d)))

  if (block.type === 'emom') {
    const idx = Math.floor(elapsed / interval)
    const current = block.alternate ? block.items[idx % block.items.length] : undefined
    return (
      <div className="timer">
        <div className="timer-label">
          Interval {idx + 1}{totalIntervals ? ` / ${totalIntervals}` : ''}
          {current && ` · ${byId.get(current.exerciseId)?.name ?? ''}`}
        </div>
        <div className="timer-clock">{formatClock(interval - (elapsed % interval))}</div>
        <button className="secondary" onClick={() => stop((b) => void (b.result.rounds = idx))}>Stop</button>
      </div>
    )
  }

  if (block.type === 'amrap') {
    return (
      <div className="timer">
        <div className="timer-label">Time left</div>
        <div className="timer-clock">{formatClock((capSec ?? 0) - elapsed)}</div>
        <div className="round-counter">
          <button className="secondary" onClick={() => addRound(-1)} aria-label="One round less">−</button>
          <button className="primary round-btn" onClick={() => addRound(1)}>
            <span className="round-num">{rounds}</span>
            <span>+1 round</span>
          </button>
        </div>
        <button className="secondary" onClick={() => stop()}>Stop early</button>
      </div>
    )
  }

  return (
    <div className="timer">
      <div className="timer-label">
        Round {Math.min(rounds + 1, block.rounds ?? rounds + 1)}{block.rounds ? ` / ${block.rounds}` : ''}
        {capSec ? ` · cap ${formatClock(capSec)}` : ''}
      </div>
      <div className="timer-clock">{formatClock(elapsed)}</div>
      <div className="round-counter">
        <button className="secondary" onClick={() => addRound(-1)} aria-label="One round less">−</button>
        <button className="primary round-btn" onClick={() => addRound(1)}>
          <span className="round-num">{rounds}</span>
          <span>+1 round</span>
        </button>
      </div>
      <button className="primary" onClick={() => stop((b) => void (b.result.timeSec = Math.round(elapsed)))}>Done – stop clock</button>
    </div>
  )
}

function ResultFields({ block, onChange }: Pick<Props, 'block' | 'onChange'>) {
  if (block.timerStartedAt !== undefined && block.type !== 'amrap') return null
  const r = block.result
  return (
    <div className="result">
      <span className="result-label">Result</span>
      <div className="inline-fields">
        {block.type === 'amrap' && (
          <>
            <label>Rounds<NumField value={r.rounds} onChange={(v) => onChange((b) => void (b.result.rounds = v))} /></label>
            <label>+ Reps<NumField value={r.extraReps} onChange={(v) => onChange((b) => void (b.result.extraReps = v))} /></label>
          </>
        )}
        {block.type === 'emom' && (
          <label>
            Intervals done{emomIntervals(block) ? ` (of ${emomIntervals(block)})` : ''}
            <NumField value={r.rounds} onChange={(v) => onChange((b) => void (b.result.rounds = v))} />
          </label>
        )}
        {block.type === 'fortime' && (
          <label>Time (mm:ss)<ClockField value={r.timeSec} onChange={(v) => onChange((b) => void (b.result.timeSec = v))} /></label>
        )}
      </div>
    </div>
  )
}

function NumField({ value, onChange, step = 1, placeholder }: { value?: number; onChange: (v: number | undefined) => void; step?: number; placeholder?: string }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      step={step}
      placeholder={placeholder}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
      onFocus={(e) => e.target.select()}
    />
  )
}

function ClockField({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  const [text, setText] = useState(value !== undefined ? formatClock(value) : '')
  useEffect(() => setText(value !== undefined ? formatClock(value) : ''), [value])
  return (
    <input
      inputMode="numeric"
      placeholder="14:40"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => onChange(parseClock(text))}
    />
  )
}
