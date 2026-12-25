import type { Muscle } from './components/bodyData'

export type Equipment = 'barbell' | 'dumbbell' | 'pullup-bar' | 'rings' | 'bodyweight' | 'other'

/** How a set of this exercise is measured. */
export type Tracking = 'weight_reps' | 'reps' | 'time'

export interface Exercise {
  id?: number
  name: string
  primary: Muscle[]
  secondary: Muscle[]
  equipment: Equipment
  tracking: Tracking
  note?: string
  custom?: boolean
}

export interface SetEntry {
  weight?: number // kg (added weight for bodyweight exercises)
  reps?: number
  seconds?: number
  done: boolean
}

export interface WorkoutEntry {
  exerciseId: number
  sets: SetEntry[]
}

export type BlockType = 'amrap' | 'emom' | 'fortime'

export interface BlockItem {
  exerciseId: number
  reps?: number
  seconds?: number
  weight?: number
}

/** A timed block such as "AMRAP 20 min" or "EMOM 10 min". */
export interface Block {
  type: BlockType
  /** AMRAP: time cap. EMOM: total minutes. For time: optional time cap. */
  minutes?: number
  /** EMOM: length of one interval in seconds (default 60). */
  intervalSec?: number
  /** For time: number of rounds to complete. */
  rounds?: number
  /** EMOM: rotate through the exercises (one per interval) instead of doing all each interval. */
  alternate?: boolean
  items: BlockItem[]
  /** Timer start (epoch ms) while running; cleared when stopped. */
  timerStartedAt?: number
  result: {
    rounds?: number // AMRAP: full rounds; EMOM: intervals completed
    extraReps?: number // AMRAP: reps into the next round
    timeSec?: number // For time: finish time
  }
}

export interface BlockEntry {
  block: Block
}

export type Part = WorkoutEntry | BlockEntry

export const isBlock = (p: Part): p is BlockEntry => 'block' in p
export const isSets = (p: Part): p is WorkoutEntry => !('block' in p)

export const BLOCK_LABELS: Record<BlockType, string> = { amrap: 'AMRAP', emom: 'EMOM', fortime: 'For time' }

export interface Workout {
  id?: number
  kind: 'strength' | 'activity'
  startedAt: number // epoch ms
  endedAt?: number // undefined while a strength workout is running
  templateId?: number
  name?: string
  note?: string
  entries: Part[]
  /** For kind === 'activity' (e.g. Padel, Ninja) */
  activity?: string
  durationMin?: number
}

export interface TemplateItem {
  exerciseId: number
  sets: number
  reps?: number
  seconds?: number
}

export interface Template {
  id?: number
  name: string
  items: TemplateItem[]
}

export const MUSCLE_LABELS: Partial<Record<Muscle, string>> = {
  chest: 'Chest',
  'front-deltoids': 'Front delts',
  'side-deltoids': 'Side delts',
  'back-deltoids': 'Rear delts',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearm: 'Forearms',
  trapezius: 'Traps',
  'upper-back': 'Upper back / lats',
  'lower-back': 'Lower back',
  abs: 'Abs',
  obliques: 'Obliques',
  quadriceps: 'Quads',
  hamstring: 'Hamstrings',
  gluteal: 'Glutes',
  adductor: 'Adductors',
  abductors: 'Abductors',
  calves: 'Calves',
}

export const MUSCLES = Object.keys(MUSCLE_LABELS) as Muscle[]

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbells',
  'pullup-bar': 'Pull-up bar',
  rings: 'Rings',
  bodyweight: 'Bodyweight',
  other: 'Other',
}

export const TRACKING_LABELS: Record<Tracking, string> = {
  weight_reps: 'Weight × reps',
  reps: 'Reps (optional added weight)',
  time: 'Time (seconds)',
}
