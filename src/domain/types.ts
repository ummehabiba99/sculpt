export type Lang = 'en' | 'hi' | 'hinglish';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Goal = 'fat_loss' | 'muscle_gain' | 'strength' | 'endurance' | 'general' | 'recomp';
export type Place = 'home' | 'gym';
export type Gender = 'male' | 'female' | 'other';
export type Limitation = 'knee' | 'back' | 'shoulder';
export type Diet = 'veg' | 'egg' | 'nonveg';
/** Why the last two-week review changed daily calories. */
export type CalorieReason = 'fast_loss' | 'stalled';

export type Equipment =
  | 'bodyweight'
  | 'dumbbells'
  | 'barbell'
  | 'bench'
  | 'pullup_bar'
  | 'bands'
  | 'machine';

export type Muscle =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'core'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves'
  | 'lower_back';

/** Movement pattern. Exercises that share a pattern are valid alternatives for each other. */
export type Pattern =
  | 'h_push'
  | 'v_push'
  | 'h_pull'
  | 'v_pull'
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'glute'
  | 'knee_flexion'
  | 'calf'
  | 'curl'
  | 'triceps'
  | 'raise'
  | 'forearm'
  | 'core_flexion'
  | 'core_stability'
  | 'core_rotation'
  | 'back_ext'
  | 'cardio';

export interface Exercise {
  id: string;
  pattern: Pattern;
  primary: Muscle[];
  secondary: Muscle[];
  /** Every item is required. `bodyweight` means no equipment. */
  equipment: Equipment[];
  difficulty: 1 | 2 | 3;
  unit: 'reps' | 'seconds';
  /** True when the user logs an external load. */
  weighted: boolean;
  compound: boolean;
  /** Joints this movement loads heavily. Used to respect physical limitations. */
  stress: Limitation[];
  /** Key into the pose animation table. */
  anim: string;
}

export interface ExerciseText {
  name: string;
  start: string;
  steps: string[];
  form: string;
  mistakes: string[];
}

export interface Profile {
  onboarded: boolean;
  level: Level;
  goal: Goal;
  daysPerWeek: 3 | 4 | 5 | 6;
  sessionMinutes: 30 | 45 | 60 | 90;
  place: Place;
  equipment: Equipment[];
  weeks: 4 | 8 | 12;
  limitations: Limitation[];
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  stepGoal: number;
  waterGoalMl: number;
  /** Drives the sample meal plan. */
  diet: Diet;
  /** Change to daily calories from the two-week weight reviews, between -300 and +300. */
  calorieAdjustKcal: number;
  /** Date of the last calorie review, or null before the first one. */
  calorieReviewedOn: string | null;
  /** What the last review changed, or null when it changed nothing. */
  calorieReason: CalorieReason | null;
  /** More carbs on training days and fewer on rest days, same weekly total. */
  carbCycling: boolean;
  /** Last session id when the user turned down an early deload, so the offer waits for new data. */
  deloadDeclinedAt: number | null;
}

export const DEFAULT_PROFILE: Profile = {
  onboarded: false,
  level: 'beginner',
  goal: 'recomp',
  daysPerWeek: 4,
  sessionMinutes: 45,
  place: 'gym',
  equipment: ['bodyweight'],
  weeks: 8,
  limitations: [],
  gender: 'male',
  age: 25,
  heightCm: 170,
  weightKg: 70,
  targetWeightKg: 70,
  stepGoal: 8000,
  waterGoalMl: 3000,
  diet: 'veg',
  calorieAdjustKcal: 0,
  calorieReviewedOn: null,
  calorieReason: null,
  carbCycling: false,
  deloadDeclinedAt: null,
};

export type DayKind =
  | 'full_a'
  | 'full_b'
  | 'full_c'
  | 'upper'
  | 'lower'
  | 'push'
  | 'pull'
  | 'legs'
  /** Shoulders and arms emphasis, for the toned look. */
  | 'upper_tone'
  | 'glutes_core'
  /** Full-body circuit with conditioning intervals. */
  | 'metcon';
export type WeekKind = 'build' | 'deload' | 'peak';

export interface PlanExercise {
  exerciseId: string;
  sets: number;
  /** Reps, or seconds when the exercise unit is `seconds`. */
  min: number;
  max: number;
  restSec: number;
}

export interface PlanDay {
  kind: DayKind;
  muscles: Muscle[];
  exercises: PlanExercise[];
  estMinutes: number;
  /**
   * Present on circuit days. The player runs one set of each exercise in order, then rests
   * `roundRestSec` and starts the next round. Each exercise's `sets` is the round count.
   */
  circuit?: { rounds: number; roundRestSec: number };
}

export interface PlanWeek {
  week: number;
  phase: number;
  kind: WeekKind;
  days: PlanDay[];
}

export interface Program {
  goal: Goal;
  level: Level;
  /** Missing on programs saved before this field existed. */
  sessionMinutes?: number;
  weeks: PlanWeek[];
}

export interface SetLog {
  exerciseId: string;
  setIndex: number;
  weight: number;
  /** Reps, or seconds when the exercise unit is `seconds`. */
  reps: number;
  skipped: boolean;
}
