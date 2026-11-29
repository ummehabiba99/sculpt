import { nextWorkout, workoutKey } from './plan';
import { coverageStatus, type PersonalRecord } from './stats';
import type { CalorieReason, Muscle, Program } from './types';

/** One trainer suggestion. The UI turns it into a sentence in the user's language. */
export type Insight =
  | { kind: 'welcome' }
  | { kind: 'pr'; exerciseId: string; gain: number; unit: PersonalRecord['unit'] }
  | { kind: 'neglected'; muscles: Muscle[] }
  | { kind: 'neglected_lower' }
  | { kind: 'overloaded'; muscles: Muscle[] }
  | { kind: 'week_progress'; done: number; planned: number }
  | { kind: 'phase_soon'; phase: number; left: number }
  | { kind: 'program_done' }
  | { kind: 'protein_low'; eaten: number; target: number }
  | { kind: 'streak'; weeks: number }
  | { kind: 'comeback'; days: number }
  | { kind: 'calories'; reason: CalorieReason };

export interface InsightInput {
  program: Program | null;
  completed: Set<string>;
  daysPerWeek: number;
  weekDone: number;
  totalSessions: number;
  daysSinceLast: number | null;
  /** Sets per muscle over the last 7 days. */
  coverage: Record<Muscle, number>;
  records: PersonalRecord[];
  recordsSince: string;
  proteinEaten: number;
  proteinTarget: number;
  proteinFocus: boolean;
  hour: number;
  streakWeeks: number;
  /** Set for a week after a two-week review changed daily calories. */
  calorieChange: CalorieReason | null;
}

const LOWER: Muscle[] = ['quads', 'hamstrings', 'glutes'];
const MAX_INSIGHTS = 4;

export function buildInsights(input: InsightInput): Insight[] {
  const out: Insight[] = [];
  const { program, completed } = input;

  if (input.totalSessions === 0) return [{ kind: 'welcome' }];

  if (input.calorieChange) out.push({ kind: 'calories', reason: input.calorieChange });

  if (program && !nextWorkout(program, completed)) out.push({ kind: 'program_done' });

  if (input.daysSinceLast !== null && input.daysSinceLast >= 5) {
    out.push({ kind: 'comeback', days: input.daysSinceLast });
  }

  for (const r of input.records) {
    if (r.previous === null || r.date < input.recordsSince || r.value <= r.previous) continue;
    out.push({ kind: 'pr', exerciseId: r.exerciseId, gain: r.value - r.previous, unit: r.unit });
    if (out.filter((i) => i.kind === 'pr').length >= 2) break;
  }

  out.push({ kind: 'week_progress', done: input.weekDone, planned: input.daysPerWeek });

  // Only nag about muscles the program trains, and only once there is a week of data to judge.
  if (program && input.totalSessions >= 2) {
    const planned = new Set<Muscle>(program.weeks.flatMap((w) => w.days.flatMap((d) => d.muscles)));
    const missed = [...planned].filter((m) => coverageStatus(input.coverage[m]) === 'none');
    if (LOWER.every((m) => planned.has(m) && missed.includes(m))) out.push({ kind: 'neglected_lower' });
    else if (missed.length > 0 && input.weekDone >= 2) out.push({ kind: 'neglected', muscles: missed.slice(0, 3) });

    const heavy = [...planned].filter((m) => coverageStatus(input.coverage[m]) === 'high');
    if (heavy.length > 0) out.push({ kind: 'overloaded', muscles: heavy.slice(0, 3) });
  }

  if (program) {
    const next = nextWorkout(program, completed);
    const week = next && program.weeks[next.week - 1];
    if (next && week && next.week % 4 === 0 && next.week < program.weeks.length) {
      const left = week.days.filter((_, day) => !completed.has(workoutKey(week.week, day))).length;
      out.push({ kind: 'phase_soon', phase: week.phase + 1, left });
    }
  }

  if (input.proteinFocus && input.hour >= 17 && input.proteinEaten < input.proteinTarget * 0.6) {
    out.push({ kind: 'protein_low', eaten: Math.round(input.proteinEaten), target: input.proteinTarget });
  }

  if (input.streakWeeks >= 2) out.push({ kind: 'streak', weeks: input.streakWeeks });

  return out.slice(0, MAX_INSIGHTS);
}
