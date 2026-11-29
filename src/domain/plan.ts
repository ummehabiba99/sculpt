import { ALL_EQUIPMENT, canDo, EXERCISE_BY_ID, EXERCISES } from '@/data/exercises';

import type {
  DayKind,
  Equipment,
  Exercise,
  Goal,
  Level,
  Muscle,
  Pattern,
  PlanDay,
  PlanExercise,
  PlanWeek,
  Profile,
  Program,
  WeekKind,
} from './types';

/** Each slot lists acceptable movement patterns, best first. */
type Slot = Pattern[];

const PULL_H: Slot = ['h_pull', 'v_pull', 'back_ext'];
const PULL_V: Slot = ['v_pull', 'h_pull', 'back_ext'];

/** The first `CORE_SLOTS` entries are the main lifts. The rest rotate in as accessories. */
const TEMPLATES: Record<DayKind, Slot[]> = {
  full_a: [['squat'], ['h_push'], PULL_H, ['hinge'], ['v_push'], ['core_stability'], ['calf'], ['curl']],
  full_b: [['hinge'], PULL_V, ['v_push', 'h_push'], ['lunge'], ['glute'], ['curl'], ['core_flexion'], ['triceps']],
  full_c: [
    ['squat'],
    ['h_push'],
    PULL_H,
    ['glute'],
    ['raise', 'v_push'],
    ['triceps'],
    ['core_rotation', 'core_flexion'],
    ['back_ext'],
  ],
  upper: [['h_push'], PULL_H, ['v_push'], PULL_V, ['raise'], ['curl'], ['triceps'], ['forearm']],
  lower: [
    ['squat'],
    ['hinge'],
    ['lunge'],
    ['knee_flexion', 'glute'],
    ['glute'],
    ['calf'],
    ['core_flexion'],
    ['back_ext'],
  ],
  push: [['h_push'], ['v_push'], ['h_push'], ['raise'], ['triceps'], ['triceps'], ['core_stability']],
  pull: [PULL_V, PULL_H, PULL_H, ['back_ext'], ['curl'], ['curl'], ['forearm'], ['core_flexion']],
  legs: [
    ['squat'],
    ['hinge'],
    ['lunge'],
    ['glute'],
    ['knee_flexion', 'hinge'],
    ['calf'],
    ['core_rotation', 'core_stability'],
  ],
  upper_tone: [
    ['v_push'],
    PULL_V,
    ['h_push'],
    ['raise', 'v_push'],
    PULL_H,
    ['triceps', 'h_push'],
    ['curl'],
    ['core_rotation', 'core_flexion'],
  ],
  glutes_core: [
    ['glute'],
    ['hinge'],
    ['lunge'],
    ['knee_flexion', 'glute'],
    ['squat'],
    ['core_flexion'],
    ['core_stability'],
    ['back_ext'],
    ['calf'],
  ],
  // Circuit: alternates lower body, upper body, cardio and core so no muscle works twice in a row.
  metcon: [
    ['squat', 'lunge'],
    ['h_push', 'v_push'],
    ['cardio'],
    PULL_H,
    ['lunge'],
    ['core_stability'],
    ['cardio'],
    ['glute'],
    ['v_push', 'h_push'],
    ['core_flexion'],
    ['cardio'],
    ['core_rotation'],
  ],
};

const SPLITS: Record<number, DayKind[]> = {
  3: ['full_a', 'full_b', 'full_c'],
  4: ['upper', 'lower', 'upper', 'lower'],
  5: ['push', 'pull', 'legs', 'upper', 'lower'],
  6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'],
};

/**
 * Lean & Toned: every muscle at least twice a week, with a second upper and lower day
 * that shifts the emphasis to shoulders, arms, glutes and core.
 */
const RECOMP_SPLITS: Record<number, DayKind[]> = {
  3: ['full_a', 'full_b', 'full_c'],
  4: ['upper', 'lower', 'upper_tone', 'glutes_core'],
  5: ['upper', 'lower', 'metcon', 'upper_tone', 'glutes_core'],
  // Leg days 96 hours apart, pressing and pulling days at least 48 hours apart.
  6: ['push', 'legs', 'pull', 'metcon', 'upper_tone', 'glutes_core'],
};
/** Beginners do not need a fifth lifting day. Their sixth day is a second circuit. */
const RECOMP_6_BEGINNER: DayKind[] = ['upper', 'lower', 'metcon', 'upper_tone', 'glutes_core', 'metcon'];

/** The weekly order of workouts for a goal, level and number of training days. */
export function splitFor(goal: Goal, level: Level, daysPerWeek: number): DayKind[] {
  if (goal !== 'recomp') return SPLITS[daysPerWeek] ?? SPLITS[3];
  if (daysPerWeek === 6 && level === 'beginner') return RECOMP_6_BEGINNER;
  return RECOMP_SPLITS[daysPerWeek] ?? RECOMP_SPLITS[4];
}

const MAX_EXERCISES: Record<number, number> = { 30: 5, 45: 6, 60: 8, 90: 9 };
const CORE_SLOTS = 3;
const FINISHER_MINUTES = 3;

type Scheme = [sets: number, min: number, max: number, restSec: number];

const SCHEMES: Record<Exclude<Goal, 'recomp'>, { compound: Scheme; accessory: Scheme }> = {
  strength: { compound: [4, 4, 6, 150], accessory: [3, 8, 10, 90] },
  muscle_gain: { compound: [3, 8, 12, 90], accessory: [3, 10, 15, 60] },
  general: { compound: [3, 10, 12, 60], accessory: [2, 10, 15, 45] },
  fat_loss: { compound: [3, 12, 15, 45], accessory: [2, 12, 15, 40] },
  endurance: { compound: [3, 15, 20, 40], accessory: [2, 15, 20, 30] },
};

/** Lean & Toned changes rep ranges each 4-week phase: foundation, build, then strength-hypertrophy. */
const RECOMP_PHASES: { compound: Scheme; accessory: Scheme }[] = [
  { compound: [3, 8, 12, 90], accessory: [3, 12, 15, 60] },
  { compound: [3, 6, 10, 120], accessory: [3, 10, 15, 60] },
  { compound: [3, 6, 8, 120], accessory: [3, 10, 12, 60] },
];

/** Rest caps for short sessions, [compound, accessory], so they still fit 4 or 5 exercises. */
const REST_CAP: Partial<Record<number, [number, number]>> = { 30: [75, 45], 45: [90, 60] };

function schemeFor(goal: Goal, compound: boolean, phase: number, sessionMinutes?: number): Scheme {
  if (goal !== 'recomp') return SCHEMES[goal][compound ? 'compound' : 'accessory'];
  const index = Math.min(Math.max(phase, 1), RECOMP_PHASES.length) - 1;
  const scheme = RECOMP_PHASES[index][compound ? 'compound' : 'accessory'];
  const cap = sessionMinutes === undefined ? undefined : REST_CAP[sessionMinutes];
  if (!cap) return scheme;
  return [scheme[0], scheme[1], scheme[2], Math.min(scheme[3], cap[compound ? 0 : 1])];
}

const HOLD_SECONDS: Record<Level, [number, number]> = {
  beginner: [20, 30],
  intermediate: [30, 45],
  advanced: [45, 60],
};

const LEVEL_DIFFICULTY: Record<Level, number> = { beginner: 1, intermediate: 2, advanced: 3 };

/** Goals that end sessions with a short conditioning block. Lean & Toned uses `RECOMP_FINISHER`. */
const CARDIO_FINISHER: Record<Exclude<Goal, 'recomp'>, 'always' | 'alternate' | 'never'> = {
  fat_loss: 'always',
  endurance: 'always',
  general: 'alternate',
  muscle_gain: 'never',
  strength: 'never',
};

/** Lean & Toned HIIT finisher: [rounds, work seconds, rest seconds]. */
const RECOMP_FINISHER: Record<Level, [rounds: number, workSec: number, restSec: number]> = {
  beginner: [4, 20, 40],
  intermediate: [6, 30, 30],
  advanced: [6, 40, 20],
};

/**
 * Finishers follow upper-body and full-body days only. The cardio moves are leg-heavy,
 * and hard intervals right after leg training hurt leg growth the most.
 */
export const RECOMP_FINISHER_DAYS: DayKind[] = ['upper', 'upper_tone', 'push', 'full_a', 'full_b', 'full_c'];

function wantsFinisher(kind: DayKind, dayIndex: number, profile: Profile, week: WeekKind): boolean {
  if (profile.goal === 'recomp') {
    return RECOMP_FINISHER_DAYS.includes(kind) && profile.sessionMinutes >= 45 && week !== 'deload';
  }
  const rule = CARDIO_FINISHER[profile.goal];
  return rule === 'always' || (rule === 'alternate' && dayIndex % 2 === 1);
}

function finisherMinutes(profile: Profile): number {
  if (profile.goal !== 'recomp') return FINISHER_MINUTES;
  const [rounds, work, rest] = RECOMP_FINISHER[profile.level];
  return Math.ceil((rounds * (work + rest)) / 60);
}

/** Circuit settings per level. `rest` is the move to the next station, `roundRest` the break between rounds. */
const METCON: Record<Level, { rounds: number; work: number; rest: number; roundRest: number }> = {
  beginner: { rounds: 2, work: 20, rest: 30, roundRest: 120 },
  intermediate: { rounds: 3, work: 30, rest: 20, roundRest: 90 },
  advanced: { rounds: 4, work: 40, rest: 15, roundRest: 60 },
};
const CIRCUIT_MAX_EXERCISES = 8;

export function availableEquipment(profile: Pick<Profile, 'place' | 'equipment'>): Equipment[] {
  return profile.place === 'gym' ? ALL_EQUIPMENT : ['bodyweight', ...profile.equipment];
}

/**
 * Sets, reps and rest for one exercise under a goal and level.
 * `phase` (1-based) and `sessionMinutes` only change the Lean & Toned prescription.
 */
export function prescribe(ex: Exercise, goal: Goal, level: Level, phase = 1, sessionMinutes?: number): PlanExercise {
  const [baseSets, baseMin, baseMax, restSec] = schemeFor(goal, ex.compound, phase, sessionMinutes);
  let sets = baseSets;
  if (ex.compound && level === 'beginner') sets = Math.max(2, sets - 1);
  if (ex.compound && level === 'advanced') sets += 1;

  if (ex.unit === 'seconds') {
    const [min, max] = ex.pattern === 'cardio' ? [30, 45] : HOLD_SECONDS[level];
    return { exerciseId: ex.id, sets: Math.min(sets, 3), min, max, restSec: Math.min(restSec, 45) };
  }
  if (ex.weighted) return { exerciseId: ex.id, sets, min: baseMin, max: baseMax, restSec };
  // Hard bodyweight moves cannot follow a high-rep scheme. Easy ones need more than a heavy low-rep range.
  if (ex.difficulty === 3) return { exerciseId: ex.id, sets, min: 5, max: 10, restSec: Math.max(restSec, 75) };
  return { exerciseId: ex.id, sets, min: Math.max(baseMin, 8), max: Math.max(baseMax, 12), restSec };
}

function pick(
  slot: Slot,
  profile: Profile,
  targetDifficulty: number,
  used: Set<string>,
  variant: number,
  circuit = false
): Exercise | null {
  // Circuits move fast between stations, so they skip barbell and machine setups.
  const equipment = availableEquipment(profile).filter((e) => !circuit || (e !== 'barbell' && e !== 'machine'));
  const preferLoad =
    !circuit &&
    (profile.level !== 'beginner' ||
      profile.goal === 'strength' ||
      profile.goal === 'muscle_gain' ||
      profile.goal === 'recomp');
  for (const pattern of slot) {
    const pool = EXERCISES.filter((e) => e.pattern === pattern && !used.has(e.id) && canDo(e, equipment));
    if (pool.length === 0) continue;
    const safe = pool.filter((e) => !e.stress.some((s) => profile.limitations.includes(s)));
    // Cardio is optional. Never give jumping drills to someone with sore knees just to fill a slot.
    if (pattern === 'cardio' && safe.length === 0) continue;
    const candidates = safe.length > 0 ? safe : pool;
    const score = (e: Exercise) =>
      -Math.abs(e.difficulty - targetDifficulty) * 10 -
      (e.difficulty > targetDifficulty ? 15 : 0) +
      (preferLoad && e.weighted ? 3 : 0);
    const ranked = [...candidates].sort((a, b) => score(b) - score(a));
    const top = ranked.filter((e) => score(e) >= score(ranked[0]) - 2);
    return top[variant % top.length];
  }
  return null;
}

function estimateMinutes(exercises: PlanExercise[], circuit?: PlanDay['circuit']): number {
  const seconds = exercises.reduce((sum, p) => {
    const ex = EXERCISE_BY_ID[p.exerciseId];
    const work = ex?.unit === 'seconds' ? p.max + 10 : p.max * 3 + 15;
    return sum + p.sets * (work + p.restSec);
  }, 0);
  const roundRests = circuit ? (circuit.rounds - 1) * circuit.roundRestSec : 0;
  return Math.round((seconds + roundRests) / 60) + 5;
}

function weekKind(week: number, totalWeeks: number): WeekKind {
  const inPhase = ((week - 1) % 4) + 1;
  if (inPhase < 4) return 'build';
  return week === totalWeeks ? 'peak' : 'deload';
}

function applyProgression(base: PlanExercise, ex: Exercise, week: number, kind: WeekKind, index: number) {
  const inPhase = ((week - 1) % 4) + 1;
  const step = ex.unit === 'seconds' ? 5 : 1;
  const p = { ...base };
  if (kind === 'deload') {
    p.sets = Math.max(2, p.sets - 1);
    return p;
  }
  if (inPhase >= 2) {
    p.min += step;
    p.max += step;
  }
  // Extra set on the two main lifts late in each phase.
  if (inPhase >= 3 && index < 2 && ex.compound) p.sets += 1;
  return p;
}

/** Reps or seconds for one station of a circuit. */
export function circuitTarget(ex: Exercise, level: Level, workSec: number): [min: number, max: number] {
  if (ex.unit === 'seconds') return ex.pattern === 'cardio' ? [workSec, workSec] : HOLD_SECONDS[level];
  if (ex.weighted) return [10, 12];
  if (ex.difficulty === 3) return [5, 8];
  if (ex.pattern === 'squat' || ex.pattern === 'lunge' || ex.pattern === 'glute' || ex.pattern === 'calf') return [15, 20];
  return [10, 15];
}

/** Conditioning & Core: one set of each station in turn, repeated for a few rounds. */
function buildCircuit(dayIndex: number, week: number, profile: Profile, totalWeeks: number): PlanDay {
  const phase = Math.floor((week - 1) / 4);
  const inPhase = ((week - 1) % 4) + 1;
  const deload = weekKind(week, totalWeeks) === 'deload';
  const base = METCON[profile.level];
  const maxRounds = profile.level === 'beginner' ? 3 : 4;
  let rounds = Math.min(maxRounds, base.rounds + (phase >= 1 ? 1 : 0));
  if (deload) rounds = Math.max(1, rounds - 1);
  // Week 2 of each phase adds work. Week 3 also cuts the rest between stations.
  const bonus = !deload && inPhase >= 2;
  const work = base.work + (bonus ? 5 : 0);
  const rest = !deload && inPhase >= 3 ? Math.max(10, base.rest - 5) : base.rest;

  const template = TEMPLATES.metcon;
  const main = template.slice(0, CORE_SLOTS);
  const accessories = template.slice(CORE_SLOTS);
  const offset = (week - 1 + dayIndex) % accessories.length;
  const slots = [...main, ...accessories.slice(offset), ...accessories.slice(0, offset)];
  const targetDifficulty = Math.min(3, LEVEL_DIFFICULTY[profile.level] + (phase >= 1 ? 1 : 0));
  const cap = Math.min(CIRCUIT_MAX_EXERCISES, MAX_EXERCISES[profile.sessionMinutes] ?? 6);

  const used = new Set<string>();
  const station = (ex: Exercise, sets: number): PlanExercise => {
    const [min, max] = circuitTarget(ex, profile.level, work);
    const extra = !bonus || ex.pattern === 'cardio' ? 0 : ex.unit === 'seconds' ? 5 : 2;
    return { exerciseId: ex.id, sets, min: min + extra, max: max + extra, restSec: rest };
  };

  let exercises: PlanExercise[] = [];
  for (const slot of slots) {
    if (exercises.length >= cap) break;
    const ex = pick(slot, profile, targetDifficulty, used, phase + dayIndex, true);
    if (!ex) continue;
    used.add(ex.id);
    exercises.push(station(ex, rounds));
  }
  let circuit = { rounds, roundRestSec: base.roundRest };
  while (exercises.length > CORE_SLOTS && estimateMinutes(exercises, circuit) > profile.sessionMinutes) {
    exercises = exercises.slice(0, -1);
  }
  while (circuit.rounds > 1 && estimateMinutes(exercises, circuit) > profile.sessionMinutes) {
    circuit = { ...circuit, rounds: circuit.rounds - 1 };
    exercises = exercises.map((e) => ({ ...e, sets: circuit.rounds }));
  }

  return {
    kind: 'metcon',
    exercises,
    muscles: musclesOf(exercises.map((e) => e.exerciseId)),
    estMinutes: estimateMinutes(exercises, circuit),
    circuit,
  };
}

function buildDay(kind: DayKind, dayIndex: number, week: number, profile: Profile, totalWeeks: number): PlanDay {
  if (kind === 'metcon') return buildCircuit(dayIndex, week, profile, totalWeeks);
  const phase = Math.floor((week - 1) / 4);
  const template = TEMPLATES[kind];
  const targetDifficulty = Math.min(3, LEVEL_DIFFICULTY[profile.level] + (phase >= 1 ? 1 : 0));

  // Main lifts always stay. Accessories rotate so short sessions still reach every muscle over time.
  const main = template.slice(0, CORE_SLOTS);
  const accessories = template.slice(CORE_SLOTS);
  const offset = (week - 1 + dayIndex) % Math.max(accessories.length, 1);
  const slots = [...main, ...accessories.slice(offset), ...accessories.slice(0, offset)];

  const used = new Set<string>();
  const kindOfWeek = weekKind(week, totalWeeks);
  const build = (slot: Slot, index: number): PlanExercise | null => {
    const ex = pick(slot, profile, targetDifficulty, used, phase + dayIndex);
    if (!ex) return null;
    used.add(ex.id);
    const base = prescribe(ex, profile.goal, profile.level, phase + 1, profile.sessionMinutes);
    return applyProgression(base, ex, week, kindOfWeek, index);
  };

  const finisher = wantsFinisher(kind, dayIndex, profile, kindOfWeek);
  const budget = profile.sessionMinutes - (finisher ? finisherMinutes(profile) : 0);
  const cap = (MAX_EXERCISES[profile.sessionMinutes] ?? 6) - (finisher ? 1 : 0);

  // Fill the session up to the time the user has, then stop.
  let exercises: PlanExercise[] = [];
  slots.forEach((slot, index) => {
    if (exercises.length >= cap) return;
    const next = build(slot, index);
    if (!next) return;
    if (exercises.length >= CORE_SLOTS && estimateMinutes([...exercises, next]) > budget) {
      used.delete(next.exerciseId);
      return;
    }
    exercises.push(next);
  });
  while (exercises.length > CORE_SLOTS && estimateMinutes(exercises) > budget) {
    exercises = exercises.slice(0, -1);
  }
  // Still too long with only the main lifts: take sets off the biggest one.
  while (estimateMinutes(exercises) > budget && exercises.some((e) => e.sets > 2)) {
    const most = Math.max(...exercises.map((e) => e.sets));
    const at = exercises.findIndex((e) => e.sets === most);
    exercises = exercises.map((e, i) => (i === at ? { ...e, sets: e.sets - 1 } : e));
  }
  if (finisher && profile.goal === 'recomp') {
    const ex = pick(['cardio'], profile, targetDifficulty, used, phase + dayIndex);
    if (ex) {
      const [rounds, workSec, restSec] = RECOMP_FINISHER[profile.level];
      const sets = Math.min(8, rounds + (phase >= 1 ? 1 : 0));
      const base = { exerciseId: ex.id, sets, min: workSec, max: workSec, restSec };
      exercises.push(applyProgression(base, ex, week, kindOfWeek, exercises.length));
    }
  } else if (finisher) {
    const next = build(['cardio'], exercises.length);
    if (next) exercises.push(next);
  }

  return {
    kind,
    exercises,
    muscles: musclesOf(exercises.map((e) => e.exerciseId)),
    estMinutes: estimateMinutes(exercises),
  };
}

export function musclesOf(exerciseIds: string[]): Muscle[] {
  const seen = new Set<Muscle>();
  for (const id of exerciseIds) EXERCISE_BY_ID[id]?.primary.forEach((m) => seen.add(m));
  return [...seen];
}

export function generateProgram(profile: Profile): Program {
  const split = splitFor(profile.goal, profile.level, profile.daysPerWeek);
  const weeks: PlanWeek[] = [];
  for (let week = 1; week <= profile.weeks; week++) {
    weeks.push({
      week,
      phase: Math.floor((week - 1) / 4) + 1,
      kind: weekKind(week, profile.weeks),
      days: split.map((kind, dayIndex) => buildDay(kind, dayIndex, week, profile, profile.weeks)),
    });
  }
  return { goal: profile.goal, level: profile.level, sessionMinutes: profile.sessionMinutes, weeks };
}

/**
 * Turns one week into a deload week: one set fewer per exercise (at least 2), one round fewer
 * on circuits, and no Lean & Toned HIIT finisher. Used when strength dips before the planned deload.
 */
export function applyDeload(program: Program, weekNumber: number): Program {
  return {
    ...program,
    weeks: program.weeks.map((w) => {
      if (w.week !== weekNumber || w.kind === 'deload') return w;
      const days = w.days.map((d): PlanDay => {
        if (d.circuit) {
          const circuit = { ...d.circuit, rounds: Math.max(1, d.circuit.rounds - 1) };
          const exercises = d.exercises.map((e) => ({ ...e, sets: circuit.rounds }));
          return { ...d, circuit, exercises, estMinutes: estimateMinutes(exercises, circuit) };
        }
        let exercises = d.exercises.map((e) => ({ ...e, sets: Math.max(2, e.sets - 1) }));
        const last = exercises[exercises.length - 1];
        if (program.goal === 'recomp' && last && EXERCISE_BY_ID[last.exerciseId]?.pattern === 'cardio') {
          exercises = exercises.slice(0, -1);
        }
        return {
          ...d,
          exercises,
          muscles: musclesOf(exercises.map((e) => e.exerciseId)),
          estMinutes: estimateMinutes(exercises),
        };
      });
      return { ...w, kind: 'deload', days };
    }),
  };
}

export const workoutKey = (week: number, day: number) => `${week}-${day}`;

export function totalWorkouts(program: Program): number {
  return program.weeks.reduce((n, w) => n + w.days.length, 0);
}

/** First workout in program order that is not completed yet. */
export function nextWorkout(program: Program, completed: Set<string>): { week: number; day: number } | null {
  for (const w of program.weeks) {
    for (let day = 0; day < w.days.length; day++) {
      if (!completed.has(workoutKey(w.week, day))) return { week: w.week, day };
    }
  }
  return null;
}

/** Replaces an exercise everywhere from the given week onward, keeping the prescription sensible. */
export function swapExercise(program: Program, fromId: string, toId: string, fromWeek = 1): Program {
  const to = EXERCISE_BY_ID[toId];
  const from = EXERCISE_BY_ID[fromId];
  if (!to || !from) return program;
  return {
    ...program,
    weeks: program.weeks.map((w) =>
      w.week < fromWeek
        ? w
        : {
            ...w,
            days: w.days.map((d) => {
              if (!d.exercises.some((e) => e.exerciseId === fromId)) return d;
              if (d.exercises.some((e) => e.exerciseId === toId)) return d;
              const exercises = d.exercises.map((e) => {
                if (e.exerciseId !== fromId) return e;
                const sameShape = to.unit === from.unit && to.weighted === from.weighted;
                if (sameShape) return { ...e, exerciseId: toId };
                if (d.circuit) {
                  const [min, max] = circuitTarget(to, program.level, from.pattern === 'cardio' ? e.max : 30);
                  return { ...e, exerciseId: toId, min, max };
                }
                const fresh = prescribe(to, program.goal, program.level, w.phase, program.sessionMinutes);
                return { ...fresh, sets: e.sets };
              });
              return { ...d, exercises, muscles: musclesOf(exercises.map((e) => e.exerciseId)) };
            }),
          }
    ),
  };
}

/**
 * Load to try next, from the last logged sets of the same exercise.
 * Goes up one step only when every set reached the top of the rep range.
 * In a deload week it suggests about 90% of the last top weight instead.
 */
export function suggestWeight(
  ex: Exercise,
  plan: PlanExercise,
  lastSets: { weight: number; reps: number }[],
  deload = false
): { weight: number; increased: boolean; deload?: boolean } | null {
  const done = lastSets.filter((s) => s.reps > 0);
  if (!ex.weighted || done.length === 0) return null;
  const top = Math.max(...done.map((s) => s.weight));
  if (deload && top > 0) return { weight: Math.round((top * 0.9) / 0.5) * 0.5, increased: false, deload: true };
  const hitTop = done.every((s) => s.reps >= plan.max);
  if (!hitTop || top <= 0) return { weight: top, increased: false };
  const lowerBody = ex.pattern === 'squat' || ex.pattern === 'hinge' || ex.pattern === 'glute';
  // Small muscles: a 2.5 kg jump on a 5 kg lateral raise is a 50% increase.
  const step = !ex.compound ? 1 : lowerBody && ex.equipment.includes('barbell') ? 5 : 2.5;
  return { weight: top + step, increased: true };
}
