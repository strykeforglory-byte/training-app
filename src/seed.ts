import type { Exercise, Template } from './types'

type Seed = Omit<Exercise, 'id'>

const SIDE_DELT = 'The diagram has no separate side-delt shape, so side delts are shown as front delts.'

const e = (
  name: string,
  equipment: Exercise['equipment'],
  tracking: Exercise['tracking'],
  primary: Exercise['primary'],
  secondary: Exercise['secondary'] = [],
): Seed => ({ name, equipment, tracking, primary, secondary })

export const SEED_EXERCISES: Seed[] = [
  // Barbell
  e('Back Squat', 'barbell', 'weight_reps', ['quadriceps', 'gluteal'], ['hamstring', 'lower-back', 'adductor']),
  e('Front Squat', 'barbell', 'weight_reps', ['quadriceps'], ['gluteal', 'abs', 'upper-back']),
  e('Deadlift', 'barbell', 'weight_reps', ['hamstring', 'gluteal', 'lower-back'], ['quadriceps', 'trapezius', 'forearm']),
  e('Romanian Deadlift', 'barbell', 'weight_reps', ['hamstring', 'gluteal'], ['lower-back', 'forearm']),
  e('Bench Press', 'barbell', 'weight_reps', ['chest'], ['triceps', 'front-deltoids']),
  e('Overhead Press', 'barbell', 'weight_reps', ['front-deltoids'], ['triceps', 'trapezius', 'abs']),
  e('Barbell Row', 'barbell', 'weight_reps', ['upper-back'], ['biceps', 'back-deltoids', 'lower-back']),
  e('Hip Thrust', 'barbell', 'weight_reps', ['gluteal'], ['hamstring']),
  e('Barbell Curl', 'barbell', 'weight_reps', ['biceps'], ['forearm']),
  e('Good Morning', 'barbell', 'weight_reps', ['hamstring', 'lower-back'], ['gluteal']),
  // Dumbbells
  e('Dumbbell Bench Press', 'dumbbell', 'weight_reps', ['chest'], ['triceps', 'front-deltoids']),
  e('Dumbbell Floor Press', 'dumbbell', 'weight_reps', ['chest', 'triceps'], ['front-deltoids']),
  { ...e('Dumbbell Shoulder Press', 'dumbbell', 'weight_reps', ['front-deltoids'], ['triceps', 'trapezius']), note: 'Front and side delts. ' + SIDE_DELT },
  e('Dumbbell Row', 'dumbbell', 'weight_reps', ['upper-back'], ['biceps', 'back-deltoids']),
  e('Dumbbell Curl', 'dumbbell', 'weight_reps', ['biceps'], ['forearm']),
  e('Hammer Curl', 'dumbbell', 'weight_reps', ['biceps', 'forearm']),
  { ...e('Lateral Raise', 'dumbbell', 'weight_reps', ['front-deltoids'], ['trapezius']), note: SIDE_DELT },
  e('Rear Delt Fly', 'dumbbell', 'weight_reps', ['back-deltoids'], ['upper-back', 'trapezius']),
  e('Overhead Triceps Extension', 'dumbbell', 'weight_reps', ['triceps']),
  e('Goblet Squat', 'dumbbell', 'weight_reps', ['quadriceps', 'gluteal'], ['abs', 'adductor']),
  e('Bulgarian Split Squat', 'dumbbell', 'weight_reps', ['quadriceps', 'gluteal'], ['hamstring', 'adductor']),
  e('Dumbbell Lunge', 'dumbbell', 'weight_reps', ['quadriceps', 'gluteal'], ['hamstring', 'calves']),
  e('Dumbbell Romanian Deadlift', 'dumbbell', 'weight_reps', ['hamstring', 'gluteal'], ['lower-back']),
  e('Dumbbell Shrug', 'dumbbell', 'weight_reps', ['trapezius'], ['forearm']),
  e('Dumbbell Calf Raise', 'dumbbell', 'weight_reps', ['calves']),
  // Pull-up bar
  e('Pull-up', 'pullup-bar', 'reps', ['upper-back'], ['biceps', 'forearm', 'back-deltoids']),
  e('Chin-up', 'pullup-bar', 'reps', ['upper-back', 'biceps'], ['forearm']),
  e('Negative Pull-up', 'pullup-bar', 'reps', ['upper-back'], ['biceps', 'forearm']),
  e('Hanging Knee Raise', 'pullup-bar', 'reps', ['abs'], ['obliques', 'forearm']),
  e('Hanging Leg Raise', 'pullup-bar', 'reps', ['abs'], ['obliques', 'forearm']),
  e('Dead Hang', 'pullup-bar', 'time', ['forearm'], ['upper-back']),
  // Rings
  e('Ring Dip', 'rings', 'reps', ['chest', 'triceps'], ['front-deltoids']),
  e('Ring Push-up', 'rings', 'reps', ['chest'], ['triceps', 'front-deltoids', 'abs']),
  e('Ring Row', 'rings', 'reps', ['upper-back'], ['biceps', 'back-deltoids']),
  e('Ring Muscle-up', 'rings', 'reps', ['upper-back', 'chest', 'triceps'], ['biceps', 'forearm']),
  e('Ring Support Hold', 'rings', 'time', ['triceps', 'chest'], ['front-deltoids', 'abs']),
  e('Ring Face Pull', 'rings', 'reps', ['back-deltoids'], ['trapezius', 'upper-back']),
  e('Skin the Cat', 'rings', 'reps', ['upper-back', 'abs'], ['front-deltoids', 'biceps']),
  // Bodyweight
  e('Push-up', 'bodyweight', 'reps', ['chest'], ['triceps', 'front-deltoids', 'abs']),
  e('Diamond Push-up', 'bodyweight', 'reps', ['triceps', 'chest'], ['front-deltoids']),
  e('Pike Push-up', 'bodyweight', 'reps', ['front-deltoids'], ['triceps', 'trapezius']),
  e('Handstand Push-up', 'bodyweight', 'reps', ['front-deltoids', 'triceps'], ['trapezius']),
  e('Bodyweight Squat', 'bodyweight', 'reps', ['quadriceps', 'gluteal']),
  e('Pistol Squat', 'bodyweight', 'reps', ['quadriceps', 'gluteal'], ['abs', 'adductor']),
  e('Nordic Curl', 'bodyweight', 'reps', ['hamstring']),
  e('Glute Bridge', 'bodyweight', 'reps', ['gluteal'], ['hamstring']),
  e('Single-leg Calf Raise', 'bodyweight', 'reps', ['calves']),
  e('Burpee', 'bodyweight', 'reps', ['quadriceps', 'chest'], ['gluteal', 'abs', 'triceps']),
  e('Plank', 'bodyweight', 'time', ['abs'], ['obliques', 'front-deltoids']),
  e('Side Plank', 'bodyweight', 'time', ['obliques'], ['abs', 'abductors']),
  e('Hollow Body Hold', 'bodyweight', 'time', ['abs'], ['obliques']),
  e('L-sit', 'bodyweight', 'time', ['abs'], ['triceps', 'quadriceps']),
  // Added for the Freeletics-style log
  e('Jump Squat', 'bodyweight', 'reps', ['quadriceps', 'gluteal'], ['calves']),
  e('Feet-elevated Push-up', 'bodyweight', 'reps', ['chest', 'front-deltoids'], ['triceps', 'abs']),
  e('Superman Pull', 'bodyweight', 'time', ['lower-back', 'upper-back'], ['gluteal', 'back-deltoids']),
  e('Plank Shoulder Tap', 'bodyweight', 'time', ['abs'], ['obliques', 'front-deltoids']),
  e('Lateral Lunge', 'bodyweight', 'reps', ['quadriceps', 'adductor'], ['gluteal']),
  e('Explosive Pull-up', 'pullup-bar', 'reps', ['upper-back'], ['biceps', 'forearm']),
  e('Banded Muscle-up', 'pullup-bar', 'reps', ['upper-back', 'chest', 'triceps'], ['biceps', 'forearm']),
  e('Fingerboard Dead Hang', 'other', 'time', ['forearm'], ['upper-back']),
  e('Single-arm Dumbbell Snatch', 'dumbbell', 'weight_reps', ['gluteal', 'front-deltoids'], ['hamstring', 'trapezius', 'quadriceps']),
  e('Kettlebell Swing', 'other', 'weight_reps', ['gluteal', 'hamstring'], ['lower-back', 'forearm', 'abs']),
  e('Front-rack Reverse Lunge', 'dumbbell', 'weight_reps', ['quadriceps', 'gluteal'], ['hamstring', 'abs', 'upper-back']),
  { ...e('Arnold Press', 'dumbbell', 'weight_reps', ['front-deltoids'], ['triceps', 'trapezius']), note: 'Front and side delts. ' + SIDE_DELT },
  e('Skull Crusher', 'dumbbell', 'weight_reps', ['triceps']),
]

/** Example templates, referencing seed exercises by name. */
export const SEED_TEMPLATES: { name: string; items: { name: string; sets: number; reps?: number; seconds?: number }[] }[] = [
  {
    name: 'Push',
    items: [
      { name: 'Bench Press', sets: 3, reps: 8 },
      { name: 'Dumbbell Shoulder Press', sets: 3, reps: 10 },
      { name: 'Ring Dip', sets: 3, reps: 8 },
      { name: 'Lateral Raise', sets: 3, reps: 12 },
    ],
  },
  {
    name: 'Pull',
    items: [
      { name: 'Pull-up', sets: 4, reps: 6 },
      { name: 'Barbell Row', sets: 3, reps: 8 },
      { name: 'Ring Face Pull', sets: 3, reps: 12 },
      { name: 'Hammer Curl', sets: 3, reps: 10 },
    ],
  },
  {
    name: 'Legs',
    items: [
      { name: 'Back Squat', sets: 3, reps: 6 },
      { name: 'Romanian Deadlift', sets: 3, reps: 8 },
      { name: 'Bulgarian Split Squat', sets: 3, reps: 10 },
      { name: 'Hanging Leg Raise', sets: 3, reps: 10 },
    ],
  },
]

export type SeedTemplate = Omit<Template, 'id'>
