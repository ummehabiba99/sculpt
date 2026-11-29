import { EXERCISE_BY_ID, MUSCLES } from '@/data/exercises';

import { addDays, isoDate, weekStart } from './dates';
import type { Muscle } from './types';

export interface LoggedSet {
  exerciseId: string;
  weight: number;
  reps: number;
  date: string;
  sessionId: number;
}

export type CoverageStatus = 'none' | 'low' | 'good' | 'high';

/** Sets per muscle. A set counts fully for primary muscles and half for secondary ones. */
export function muscleCoverage(sets: LoggedSet[]): Record<Muscle, number> {
  const totals = Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>;
  for (const s of sets) {
    const ex = EXERCISE_BY_ID[s.exerciseId];
    if (!ex || s.reps <= 0) continue;
    ex.primary.forEach((m) => (totals[m] += 1));
    ex.secondary.forEach((m) => (totals[m] += 0.5));
  }
  return totals;
}

export function coverageStatus(weeklySets: number): CoverageStatus {
  if (weeklySets <= 0) return 'none';
  if (weeklySets < 4) return 'low';
  if (weeklySets > 20) return 'high';
  return 'good';
}

export interface PersonalRecord {
  exerciseId: string;
  /** Kilograms for loaded exercises, otherwise reps or seconds. */
  value: number;
  unit: 'kg' | 'reps' | 'seconds';
  reps: number;
  date: string;
  /** Best value before this record, or null when it is the first entry. */
  previous: number | null;
}

/** Best result per exercise, newest record first. */
export function personalRecords(sets: LoggedSet[]): PersonalRecord[] {
  const byExercise = new Map<string, LoggedSet[]>();
  for (const s of sets) {
    if (s.reps <= 0) continue;
    const list = byExercise.get(s.exerciseId) ?? [];
    list.push(s);
    byExercise.set(s.exerciseId, list);
  }
  const records: PersonalRecord[] = [];
  for (const [exerciseId, list] of byExercise) {
    const ex = EXERCISE_BY_ID[exerciseId];
    if (!ex) continue;
    const loaded = ex.weighted && list.some((s) => s.weight > 0);
    const valueOf = (s: LoggedSet) => (loaded ? s.weight : s.reps);
    const best = list.reduce((a, b) => (valueOf(b) > valueOf(a) ? b : a));
    const earlier = list.filter((s) => s.date < best.date);
    records.push({
      exerciseId,
      value: valueOf(best),
      unit: loaded ? 'kg' : ex.unit,
      reps: best.reps,
      date: best.date,
      previous: earlier.length ? Math.max(...earlier.map(valueOf)) : null,
    });
  }
  return records.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export interface WeekCount {
  weekStart: string;
  count: number;
}

/** Workouts per calendar week, oldest first, ending with the current week. */
export function weeklyCounts(workoutDates: string[], weeks: number, today: string = isoDate()): WeekCount[] {
  const current = weekStart(today);
  const out: WeekCount[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addDays(current, -7 * i);
    const end = addDays(start, 7);
    out.push({ weekStart: start, count: workoutDates.filter((d) => d >= start && d < end).length });
  }
  return out;
}

/** Weeks in a row that reached the planned number of workouts. A week still in progress never breaks it. */
export function weekStreak(workoutDates: string[], perWeek: number, today: string = isoDate()): number {
  const counts = weeklyCounts(workoutDates, 104, today).reverse();
  let streak = counts[0].count >= perWeek ? 1 : 0;
  for (let i = 1; i < counts.length; i++) {
    if (counts[i].count < perWeek) break;
    streak += 1;
  }
  return streak;
}

export function setVolume(sets: { weight: number; reps: number }[]): number {
  return sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
}
