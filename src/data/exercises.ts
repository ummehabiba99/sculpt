import type { Equipment, Exercise, Limitation, Muscle, Pattern } from '@/domain/types';

type Row = [
  id: string,
  pattern: Pattern,
  primary: Muscle[],
  secondary: Muscle[],
  equipment: Equipment[],
  difficulty: 1 | 2 | 3,
  flags: string,
  stress: Limitation[],
  anim: string,
];

// flags: w = weighted, c = compound, s = timed in seconds
const ROWS: Row[] = [
  // Chest
  ['knee_push_up', 'h_push', ['chest'], ['triceps', 'shoulders'], ['bodyweight'], 1, 'c', [], 'kneePushUp'],
  ['push_up', 'h_push', ['chest'], ['triceps', 'shoulders', 'core'], ['bodyweight'], 2, 'c', [], 'pushUp'],
  ['machine_chest_press', 'h_push', ['chest'], ['triceps', 'shoulders'], ['machine'], 1, 'wc', [], 'machinePress'],
  ['db_bench_press', 'h_push', ['chest'], ['triceps', 'shoulders'], ['dumbbells', 'bench'], 2, 'wc', [], 'dbBench'],
  ['bench_press', 'h_push', ['chest'], ['triceps', 'shoulders'], ['barbell', 'bench'], 2, 'wc', ['shoulder'], 'bench'],

  // Back
  ['lat_pulldown', 'v_pull', ['back'], ['biceps', 'forearms'], ['machine'], 1, 'wc', [], 'pulldown'],
  ['pull_up', 'v_pull', ['back'], ['biceps', 'forearms', 'core'], ['pullup_bar'], 3, 'c', ['shoulder'], 'pullUp'],
  ['band_row', 'h_pull', ['back'], ['biceps'], ['bands'], 1, 'c', [], 'bandRow'],
  ['seated_cable_row', 'h_pull', ['back'], ['biceps', 'forearms'], ['machine'], 1, 'wc', [], 'cableRow'],
  ['db_row', 'h_pull', ['back'], ['biceps', 'forearms'], ['dumbbells'], 1, 'wc', [], 'dbRow'],
  ['barbell_row', 'h_pull', ['back'], ['biceps', 'lower_back', 'forearms'], ['barbell'], 2, 'wc', ['back'], 'barRow'],

  // Shoulders
  ['db_shoulder_press', 'v_push', ['shoulders'], ['triceps'], ['dumbbells'], 1, 'wc', [], 'dbPress'],
  ['overhead_press', 'v_push', ['shoulders'], ['triceps', 'core'], ['barbell'], 2, 'wc', ['shoulder', 'back'], 'barPress'],
  ['pike_push_up', 'v_push', ['shoulders'], ['triceps', 'chest'], ['bodyweight'], 2, 'c', ['shoulder'], 'pikePushUp'],
  ['lateral_raise', 'raise', ['shoulders'], [], ['dumbbells'], 1, 'w', [], 'lateralRaise'],

  // Biceps
  ['db_curl', 'curl', ['biceps'], ['forearms'], ['dumbbells'], 1, 'w', [], 'dbCurl'],
  ['hammer_curl', 'curl', ['biceps', 'forearms'], [], ['dumbbells'], 1, 'w', [], 'dbCurl'],
  ['barbell_curl', 'curl', ['biceps'], ['forearms'], ['barbell'], 1, 'w', [], 'barCurl'],
  ['band_curl', 'curl', ['biceps'], ['forearms'], ['bands'], 1, '', [], 'bandCurl'],

  // Triceps
  ['bench_dip', 'triceps', ['triceps'], ['chest', 'shoulders'], ['bench'], 1, 'c', ['shoulder'], 'benchDip'],
  ['tricep_pushdown', 'triceps', ['triceps'], [], ['machine'], 1, 'w', [], 'pushdown'],
  ['overhead_tricep_ext', 'triceps', ['triceps'], [], ['dumbbells'], 1, 'w', [], 'overheadExt'],
  ['chair_dip', 'triceps', ['triceps'], ['chest', 'shoulders'], ['bodyweight'], 1, 'c', ['shoulder'], 'benchDip'],
  ['diamond_push_up', 'triceps', ['triceps'], ['chest', 'shoulders', 'core'], ['bodyweight'], 2, 'c', [], 'pushUp'],

  // Forearms
  ['wrist_curl', 'forearm', ['forearms'], [], ['dumbbells'], 1, 'w', [], 'wristCurl'],
  ['farmer_hold', 'forearm', ['forearms'], ['core', 'shoulders'], ['dumbbells'], 1, 'ws', [], 'farmerHold'],

  // Core
  ['plank', 'core_stability', ['core'], ['shoulders', 'lower_back'], ['bodyweight'], 1, 's', [], 'plank'],
  ['bird_dog', 'core_stability', ['lower_back', 'core'], ['glutes'], ['bodyweight'], 1, '', [], 'birdDog'],
  ['crunch', 'core_flexion', ['core'], [], ['bodyweight'], 1, '', [], 'crunch'],
  ['leg_raise', 'core_flexion', ['core'], [], ['bodyweight'], 2, '', ['back'], 'legRaise'],
  ['russian_twist', 'core_rotation', ['core'], [], ['bodyweight'], 2, '', ['back'], 'russianTwist'],

  // Glutes
  ['glute_bridge', 'glute', ['glutes'], ['hamstrings', 'lower_back'], ['bodyweight'], 1, '', [], 'gluteBridge'],
  ['hip_thrust', 'glute', ['glutes'], ['hamstrings'], ['barbell', 'bench'], 2, 'wc', [], 'hipThrust'],

  // Quadriceps
  ['bodyweight_squat', 'squat', ['quads'], ['glutes', 'hamstrings'], ['bodyweight'], 1, 'c', [], 'squat'],
  ['goblet_squat', 'squat', ['quads'], ['glutes', 'core'], ['dumbbells'], 1, 'wc', [], 'gobletSquat'],
  ['leg_press', 'squat', ['quads'], ['glutes', 'hamstrings'], ['machine'], 1, 'wc', [], 'legPress'],
  ['barbell_squat', 'squat', ['quads'], ['glutes', 'hamstrings', 'lower_back', 'core'], ['barbell'], 3, 'wc', ['knee', 'back'], 'barSquat'],
  ['step_up', 'lunge', ['quads'], ['glutes', 'calves'], ['bench'], 1, 'c', [], 'stepUp'],
  ['lunge', 'lunge', ['quads'], ['glutes', 'hamstrings'], ['bodyweight'], 2, 'c', ['knee'], 'lunge'],
  ['reverse_lunge', 'lunge', ['quads', 'glutes'], ['hamstrings'], ['bodyweight'], 1, 'c', [], 'lunge'],

  // Hamstrings
  ['good_morning', 'hinge', ['hamstrings'], ['lower_back', 'glutes'], ['bodyweight'], 1, 'c', [], 'goodMorning'],
  ['db_rdl', 'hinge', ['hamstrings'], ['glutes', 'lower_back', 'forearms'], ['dumbbells'], 1, 'wc', [], 'dbRdl'],
  ['romanian_deadlift', 'hinge', ['hamstrings'], ['glutes', 'lower_back', 'forearms'], ['barbell'], 2, 'wc', ['back'], 'barRdl'],
  ['deadlift', 'hinge', ['lower_back', 'hamstrings'], ['glutes', 'back', 'forearms', 'quads'], ['barbell'], 3, 'wc', ['back'], 'deadlift'],
  ['leg_curl', 'knee_flexion', ['hamstrings'], ['calves'], ['machine'], 1, 'w', [], 'legCurl'],

  // Calves
  ['calf_raise', 'calf', ['calves'], [], ['bodyweight'], 1, '', [], 'calfRaise'],

  // Lower back
  ['superman', 'back_ext', ['lower_back'], ['glutes', 'back'], ['bodyweight'], 1, '', [], 'superman'],

  // Conditioning
  ['jumping_jack', 'cardio', ['calves'], ['shoulders', 'quads'], ['bodyweight'], 1, 's', ['knee'], 'jumpingJack'],
  ['high_knees', 'cardio', ['quads'], ['core', 'calves'], ['bodyweight'], 1, 's', ['knee'], 'highKnees'],
  ['mountain_climber', 'cardio', ['core'], ['shoulders', 'quads'], ['bodyweight'], 2, 's', [], 'mountainClimber'],
];

export const EXERCISES: Exercise[] = ROWS.map(
  ([id, pattern, primary, secondary, equipment, difficulty, flags, stress, anim]) => ({
    id,
    pattern,
    primary,
    secondary,
    equipment,
    difficulty,
    unit: flags.includes('s') ? 'seconds' : 'reps',
    weighted: flags.includes('w'),
    compound: flags.includes('c'),
    stress,
    anim,
  })
);

export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(
  EXERCISES.map((e) => [e.id, e])
);

export const MUSCLES: Muscle[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'glutes',
  'quads',
  'hamstrings',
  'calves',
  'lower_back',
];

export const ALL_EQUIPMENT: Equipment[] = [
  'bodyweight',
  'dumbbells',
  'barbell',
  'bench',
  'pullup_bar',
  'bands',
  'machine',
];

export function canDo(ex: Exercise, available: Equipment[]): boolean {
  return ex.equipment.every((e) => e === 'bodyweight' || available.includes(e));
}

/**
 * Exercises that train the same movement pattern, best match first:
 * doable with the user's equipment, kind to their limitations, then closest difficulty.
 */
export function alternativesFor(
  exerciseId: string,
  available: Equipment[],
  limitations: Limitation[] = []
): Exercise[] {
  const base = EXERCISE_BY_ID[exerciseId];
  if (!base) return [];
  const score = (e: Exercise) =>
    (canDo(e, available) ? 0 : 100) +
    (e.stress.some((s) => limitations.includes(s)) ? 20 : 0) +
    Math.abs(e.difficulty - base.difficulty) * 2 +
    e.difficulty;
  return EXERCISES.filter(
    (e) =>
      e.id !== base.id &&
      (e.pattern === base.pattern ||
        (base.pattern !== 'cardio' && e.pattern !== 'cardio' && e.primary[0] === base.primary[0]))
  ).sort((a, b) => score(a) - score(b));
}
