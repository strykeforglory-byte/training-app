import Model from 'react-body-highlighter'
import type { Muscle } from 'react-body-highlighter'

interface Props {
  primary: Muscle[]
  secondary?: Muscle[]
  size?: number
  onMuscleClick?: (m: Muscle) => void
}

const COLORS = ['#f59e9e', '#e53935'] // secondary, primary

/** Front and back body diagram with the worked muscles highlighted. */
export default function BodyMap({ primary, secondary = [], size = 140, onMuscleClick }: Props) {
  const sec = secondary.filter((m) => !primary.includes(m))
  const data = [
    ...(sec.length ? [{ name: 'secondary', muscles: sec, frequency: 1 }] : []),
    ...(primary.length ? [{ name: 'primary', muscles: primary, frequency: 2 }] : []),
  ]
  const onClick = onMuscleClick ? ({ muscle }: { muscle: Muscle }) => onMuscleClick(muscle) : undefined
  const style = { width: size }
  return (
    <div className="bodymap">
      <Model type="anterior" data={data} highlightedColors={COLORS} bodyColor="#5b6470" style={style} onClick={onClick} />
      <Model type="posterior" data={data} highlightedColors={COLORS} bodyColor="#5b6470" style={style} onClick={onClick} />
    </div>
  )
}
