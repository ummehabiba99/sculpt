import { EXERCISE_BY_ID } from '@/data/exercises';

import { addDays, daysBetween } from './dates';
import type { LoggedSet } from './stats';
import type { CalorieReason, Profile, Program } from './types';

// ---------- Two-week calorie review ----------

const REVIEW_EVERY_DAYS = 14;
const STEP_KCAL = 150;
const LIMIT_KCAL = 300;
/** Losing faster than this share of body weight a week costs muscle. */
const FAST_LOSS_PCT = 1;
/** Weight moving less than this over three weeks counts as flat. */
const FLAT_KG = 0.3;

export interface BodyEntry {
  date: string;
  weight: number | null;
  waist: number | null;
}

export interface CalorieReview {
  calorieAdjustKcal: number;
  calorieReviewedOn: string;
  calorieReason: CalorieReason | null;
}

function average(logs: BodyEntry[], from: string, to: string): number | null {
  const values = logs.filter((l) => l.date >= from && l.date <= to && l.weight !== null).map((l) => l.weight as number);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

function latestWaist(logs: BodyEntry[], from: string, to: string): number | null {
  const found = logs.filter((l) => l.date >= from && l.date <= to && l.waist !== null);
  return found.length ? (found[found.length - 1].waist as number) : null;
}

/**
 * Every two weeks, compares 7-day average weights and nudges Lean & Toned calories.
 * Losing more than 1% a week: +150 kcal. Weight flat for three weeks with no waist loss while
 * more than 1 kg above target: −150 kcal. The total change stays within ±300 kcal.
 * Returns the profile fields to save, or null when no review is due.
 */
export function reviewCalories(profile: Profile, logs: BodyEntry[], today: string): CalorieReview | null {
  if (profile.goal !== 'recomp') return null;
  const keep = { calorieAdjustKcal: profile.calorieAdjustKcal, calorieReviewedOn: today, calorieReason: null };
  // The first visit only starts the clock.
  if (!profile.calorieReviewedOn) return keep;
  if (daysBetween(profile.calorieReviewedOn, today) < REVIEW_EVERY_DAYS) return null;

  const now = average(logs, addDays(today, -6), today);
  const twoWeeksAgo = average(logs, addDays(today, -20), addDays(today, -14));
  const threeWeeksAgo = average(logs, addDays(today, -27), addDays(today, -21));

  let change = 0;
  let reason: CalorieReason | null = null;
  if (now !== null && twoWeeksAgo !== null) {
    const lossPerWeekPct = ((twoWeeksAgo - now) / twoWeeksAgo / 2) * 100;
    if (lossPerWeekPct > FAST_LOSS_PCT) {
      change = STEP_KCAL;
      reason = 'fast_loss';
    }
  }
  if (!reason && now !== null && threeWeeksAgo !== null) {
    const flat = Math.abs(now - threeWeeksAgo) <= FLAT_KG;
    const waistNow = latestWaist(logs, addDays(today, -13), today);
    const waistBefore = latestWaist(logs, addDays(today, -34), addDays(today, -21));
    const waistShrinking = waistNow !== null && waistBefore !== null && waistNow < waistBefore - 0.5;
    if (flat && !waistShrinking && now > profile.targetWeightKg + 1) {
      change = -STEP_KCAL;
      reason = 'stalled';
    }
  }

  const next = Math.max(-LIMIT_KCAL, Math.min(LIMIT_KCAL, profile.calorieAdjustKcal + change));
  return { calorieAdjustKcal: next, calorieReviewedOn: today, calorieReason: next !== profile.calorieAdjustKcal ? reason : null };
}

// ---------- Early deload ----------

/** A main lift counts as dropped when its best estimated one-rep max falls by more than this. */
const DROP = 0.02;

/** Weighted compound lifts that open a workout in the program. */
function mainLifts(program: Program): Set<string> {
  const ids = new Set<string>();
  for (const w of program.weeks) {
    for (const d of w.days) {
      if (d.circuit) continue;
      for (const p of d.exercises.slice(0, 3)) {
        const ex = EXERCISE_BY_ID[p.exerciseId];
        if (ex?.weighted && ex.compound) ids.add(p.exerciseId);
      }
    }
  }
  return ids;
}

/** Epley estimate, so heavier sets of fewer reps compare fairly with lighter sets of more. */
const oneRepMax = (s: LoggedSet) => s.weight * (1 + s.reps / 30);

/**
 * True when at least two main lifts went down in each of the last two sessions, compared with the
 * previous time each lift was done. Sessions in `skipSessions` (deload weeks) are ignored, since
 * lighter loads there are planned.
 */
export function strengthDipped(program: Program, sets: LoggedSet[], skipSessions: Set<number>): boolean {
  const lifts = mainLifts(program);
  const sessions: number[] = [];
  const best = new Map<number, Map<string, number>>();
  for (const s of sets) {
    if (!lifts.has(s.exerciseId) || s.weight <= 0 || skipSessions.has(s.sessionId)) continue;
    if (!best.has(s.sessionId)) {
      best.set(s.sessionId, new Map());
      sessions.push(s.sessionId);
    }
    const perSession = best.get(s.sessionId)!;
    perSession.set(s.exerciseId, Math.max(perSession.get(s.exerciseId) ?? 0, oneRepMax(s)));
  }

  const dipped: boolean[] = [];
  const lastSeen = new Map<string, number>();
  for (const id of sessions) {
    let drops = 0;
    for (const [lift, value] of best.get(id)!) {
      const before = lastSeen.get(lift);
      if (before !== undefined && value < before * (1 - DROP)) drops += 1;
      lastSeen.set(lift, value);
    }
    dipped.push(drops >= 2);
  }
  return dipped.length >= 2 && dipped[dipped.length - 1] && dipped[dipped.length - 2];
}
