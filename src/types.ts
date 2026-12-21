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

export interface Workout {
  id?: number
  kind: 'strength' | 'activity'
  startedAt: number // epoch ms
  endedAt?: number // undefined while a strength workout is running
  templateId?: number
  name?: string
  note?: string
  entries: WorkoutEntry[]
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
