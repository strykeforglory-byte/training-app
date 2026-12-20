import type { HistoryPoint } from '../util'

/** Small dependency-free line chart of the best value per workout. */
export default function ProgressChart({ points, label }: { points: HistoryPoint[]; label: string }) {
  if (points.length < 2) return <p className="muted">Log this exercise at least twice to see a progress chart.</p>
  const W = 320
  const H = 160
  const pad = { l: 36, r: 10, t: 10, b: 22 }
  const xs = points.map((p) => p.workout.startedAt)
  const ys = points.map((p) => p.best)
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  let y0 = Math.min(...ys)
  let y1 = Math.max(...ys)
  if (y0 === y1) {
    y0 -= 1
    y1 += 1
  }
  const sx = (x: number) => pad.l + ((x - x0) / (x1 - x0 || 1)) * (W - pad.l - pad.r)
  const sy = (y: number) => pad.t + (1 - (y - y0) / (y1 - y0)) * (H - pad.t - pad.b)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.workout.startedAt).toFixed(1)},${sy(p.best).toFixed(1)}`).join(' ')
  const fmt = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1).replace(/\.0$/, ''))
  const dateFmt = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  return (
    <figure className="chart">
      <figcaption>{label}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} className="axis" />
        <text x={pad.l - 4} y={sy(y1) + 4} textAnchor="end" className="tick">{fmt(y1)}</text>
        <text x={pad.l - 4} y={sy(y0) + 4} textAnchor="end" className="tick">{fmt(y0)}</text>
        <text x={pad.l} y={H - 6} className="tick">{dateFmt(x0)}</text>
        <text x={W - pad.r} y={H - 6} textAnchor="end" className="tick">{dateFmt(x1)}</text>
        <path d={d} className="line" />
        {points.map((p) => (
          <circle key={p.workout.id} cx={sx(p.workout.startedAt)} cy={sy(p.best)} r={3.5} className="dot">
            <title>{`${dateFmt(p.workout.startedAt)}: ${fmt(p.best)}`}</title>
          </circle>
        ))}
      </svg>
    </figure>
  )
}
