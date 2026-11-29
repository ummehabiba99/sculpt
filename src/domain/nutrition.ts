import { isScheduledDay } from './coach';
import { addDays } from './dates';
import type { Goal, Profile } from './types';

export interface NutritionTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Grams of fibre per day. Shown as guidance only, since foods carry no fibre value. */
  fibre: number;
}

/** Latest body markers, used to size the Lean & Toned deficit. */
export interface BodyMarkers {
  bodyFat?: number | null;
  waistCm?: number | null;
}

const CALORIE_SHIFT: Record<Exclude<Goal, 'recomp'>, number> = {
  fat_loss: -400,
  general: 0,
  endurance: 0,
  strength: 150,
  muscle_gain: 250,
};

const PROTEIN_PER_KG: Record<Exclude<Goal, 'recomp'>, number> = {
  fat_loss: 1.8,
  muscle_gain: 1.8,
  strength: 1.8,
  endurance: 1.4,
  general: 1.2,
};

/** Goals where daily protein is the number to watch. */
export const PROTEIN_FOCUS: Goal[] = ['muscle_gain', 'recomp', 'strength', 'fat_loss'];

type FatTier = 'high' | 'moderate' | 'lean_ish' | 'lean';

/** Deficit as a share of maintenance calories. Leaner people lose muscle faster in a big deficit. */
const RECOMP_DEFICIT: Record<FatTier, number> = { high: 0.2, moderate: 0.15, lean_ish: 0.1, lean: 0 };

/**
 * Body-fat band from the best data available: logged body fat, then waist-to-height ratio,
 * then BMI with the WHO Asia-Pacific cut-offs.
 */
function fatTier(p: Profile, markers: BodyMarkers): FatTier {
  const h = p.heightCm / 100;
  const bmi = p.weightKg / (h * h);
  if (markers.bodyFat) {
    const [high, mid, low] = p.gender === 'female' ? [35, 28, 22] : p.gender === 'male' ? [25, 18, 12] : [30, 23, 17];
    if (markers.bodyFat >= high) return 'high';
    if (markers.bodyFat >= mid) return 'moderate';
    return markers.bodyFat >= low ? 'lean_ish' : 'lean';
  }
  if (markers.waistCm) {
    const ratio = markers.waistCm / p.heightCm;
    if (ratio >= 0.6) return 'high';
    if (ratio >= 0.5) return 'moderate';
    return bmi < 18.5 ? 'lean' : 'lean_ish';
  }
  if (bmi >= 27.5) return 'high';
  if (bmi >= 23) return 'moderate';
  return bmi >= 18.5 ? 'lean_ish' : 'lean';
}

function bmrOf(p: Profile): number {
  const sexTerm = p.gender === 'male' ? 5 : p.gender === 'female' ? -161 : -78;
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + sexTerm;
}

const fibreFor = (calories: number) => Math.max(25, Math.round((calories / 1000) * 14));

/**
 * Lean & Toned: a small deficit sized to body fat, high protein to keep and build muscle,
 * at least 25% fat, and carbs for the rest to fuel training.
 */
function recompTargets(p: Profile, markers: BodyMarkers): NutritionTargets {
  const bmr = bmrOf(p);
  const tdee = bmr * (1.3 + p.daysPerWeek * 0.05);
  const tier = fatTier(p, markers);
  let deficit = RECOMP_DEFICIT[tier];
  const gap = p.weightKg - p.targetWeightKg;
  // At or near target weight: recompose at about maintenance.
  if (gap <= 1) deficit = Math.min(deficit, 0.05);
  // Lean and wants to gain: a small surplus.
  if (gap <= -2 && (tier === 'lean' || tier === 'lean_ish')) deficit = -0.05;
  const shift = deficit >= 0 ? -Math.min(tdee * deficit, 600) : Math.min(-tdee * deficit, 200);
  const floor = Math.max(bmr, p.gender === 'female' ? 1200 : p.gender === 'male' ? 1500 : 1350);
  // The two-week reviews nudge calories when real weight change is too fast or has stalled.
  const calories = Math.max(floor, Math.round((tdee + shift + (p.calorieAdjustKcal ?? 0)) / 10) * 10);

  // Protein per kg of current weight, or of a healthy reference weight when overweight.
  const h = p.heightCm / 100;
  const refKg = Math.min(p.weightKg, Math.max(p.targetWeightKg, 25 * h * h));
  const perKg = p.level === 'advanced' && (tier === 'lean' || tier === 'lean_ish') ? 2.2 : 2.0;
  const protein = Math.round(refKg * perKg);
  let fat = Math.round(Math.max((calories * 0.25) / 9, refKg * 0.6));
  let carbs = Math.round((calories - protein * 4 - fat * 9) / 4);
  // Keep at least 100 g carbs for training: take it from fat, down to its floor.
  if (carbs < 100) {
    fat = Math.max(Math.round(refKg * 0.6), fat - Math.ceil(((100 - carbs) * 4) / 9));
    carbs = Math.round((calories - protein * 4 - fat * 9) / 4);
  }
  return { calories, protein, carbs: Math.max(0, carbs), fat, fibre: fibreFor(calories) };
}

/** Daily targets from the Mifflin-St Jeor equation, training frequency and goal. */
export function nutritionTargets(p: Profile, markers: BodyMarkers = {}): NutritionTargets {
  if (p.goal === 'recomp') return recompTargets(p, markers);
  const activity = 1.3 + p.daysPerWeek * 0.05;
  const calories = Math.max(1200, Math.round((bmrOf(p) * activity + CALORIE_SHIFT[p.goal]) / 10) * 10);
  const protein = Math.round(p.weightKg * PROTEIN_PER_KG[p.goal]);
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { calories, protein, carbs, fat, fibre: fibreFor(calories) };
}

/** Spread between training and rest days, in kcal. */
const CYCLE_KCAL = 200;

/**
 * Training days get 200 × (7 − D) / 7 kcal more and rest days 200 × D / 7 less, where D is training
 * days per week, so the weekly total stays the same.
 */
export function cycleShift(daysPerWeek: number): { up: number; down: number } {
  return {
    up: Math.round((CYCLE_KCAL * (7 - daysPerWeek)) / 7 / 10) * 10,
    down: Math.round((CYCLE_KCAL * daysPerWeek) / 7 / 10) * 10,
  };
}

/** Training-day or rest-day version of the daily targets. The difference comes from carbs. */
export function dayTargets(t: NutritionTargets, daysPerWeek: number, trainingDay: boolean): NutritionTargets {
  const { up, down } = cycleShift(daysPerWeek);
  const shift = trainingDay ? up : -down;
  return { ...t, calories: t.calories + shift, carbs: Math.max(0, t.carbs + Math.round(shift / 4)) };
}

/**
 * Today's targets from the latest logged weight, body fat and waist, shifted for a training or
 * rest day when carb cycling is on. A workout done today makes it a training day.
 */
export function todaysTargets(
  p: Profile,
  body: { date: string; weight: number | null; body_fat: number | null; waist: number | null }[],
  today: string,
  workedOutToday: boolean
): { targets: NutritionTargets; trainingDay: boolean } {
  const weightKg = [...body].reverse().find((b) => b.weight !== null)?.weight ?? p.weightKg;
  const markers = bodyMarkers(body, addDays(today, -30));
  const base = nutritionTargets({ ...p, weightKg }, markers);
  const trainingDay = workedOutToday || isScheduledDay(p.daysPerWeek, today);
  return { targets: p.carbCycling ? dayTargets(base, p.daysPerWeek, trainingDay) : base, trainingDay };
}

/** Latest body fat and waist logged on or after `since`. Logs must be in date order. */
export function bodyMarkers(
  logs: { date: string; body_fat: number | null; waist: number | null }[],
  since: string
): BodyMarkers {
  const recent = logs.filter((l) => l.date >= since).reverse();
  return {
    bodyFat: recent.find((l) => l.body_fat !== null)?.body_fat ?? null,
    waistCm: recent.find((l) => l.waist !== null)?.waist ?? null,
  };
}

export function defaultWaterGoalMl(weightKg: number): number {
  return Math.round((weightKg * 35) / 250) * 250;
}

/** Rough energy cost of resistance training at about 5 MET. */
export function workoutCalories(weightKg: number, durationSec: number): number {
  return Math.round(5 * weightKg * (durationSec / 3600));
}

export function stepDistanceKm(steps: number, heightCm: number): number {
  return (steps * heightCm * 0.415) / 100_000;
}

export function stepCalories(steps: number, weightKg: number): number {
  return Math.round(steps * 0.04 * (weightKg / 70));
}
