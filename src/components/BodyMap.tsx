import { BODY, type Muscle } from './bodyData'

interface Props {
  primary: Muscle[]
  secondary?: Muscle[]
  size?: number
  onMuscleClick?: (m: Muscle) => void
}

const BODY_COLOR = '#5b6470'
const PRIMARY_COLOR = '#e53935'
const SECONDARY_COLOR = '#f59e9e'

/** Front and back body diagram with the worked muscles highlighted. */
export default function BodyMap({ primary, secondary = [], size = 140, onMuscleClick }: Props) {
  const fill = (m: Muscle) => (primary.includes(m) ? PRIMARY_COLOR : secondary.includes(m) ? SECONDARY_COLOR : BODY_COLOR)
  return (
    <div className="bodymap">
      {(['anterior', 'posterior'] as const).map((view) => (
        <svg key={view} viewBox="0 0 100 220" style={{ width: size }} role="img" aria-label={view === 'anterior' ? 'Front' : 'Back'}>
          {BODY[view].flatMap((part) =>
            part.points.map((pts, i) => (
              <polygon
                key={`${part.muscle}-${i}`}
                points={pts}
                fill={fill(part.muscle)}
                stroke="#1b2027"
                strokeWidth={0.5}
                strokeLinejoin="round"
                style={onMuscleClick ? { cursor: 'pointer' } : undefined}
                onClick={onMuscleClick ? () => onMuscleClick(part.muscle) : undefined}
              />
            )),
          )}
        </svg>
      ))}
    </div>
  )
}
