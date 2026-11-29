import { parseDate } from './dates';
import { RECOMP_FINISHER_DAYS, splitFor } from './plan';
import type { DayKind, Profile } from './types';

/** Weekdays to train on, 0 = Monday. Rest days fall between hard days where possible. */
const TRAINING_WEEKDAYS: Record<number, number[]> = {
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
};

export interface ScheduleDay {
  weekday: number;
  /** `null` is a rest day. */
  kind: DayKind | null;
}

/** A Monday-to-Sunday layout of the split, so users can see what each training-days option means. */
export function weekSchedule(profile: Pick<Profile, 'goal' | 'level' | 'daysPerWeek'>): ScheduleDay[] {
  const split = splitFor(profile.goal, profile.level, profile.daysPerWeek);
  const days = TRAINING_WEEKDAYS[split.length] ?? TRAINING_WEEKDAYS[3];
  return Array.from({ length: 7 }, (_, weekday) => {
    const at = days.indexOf(weekday);
    return { weekday, kind: at >= 0 ? split[at] : null };
  });
}

/** True when the weekly schedule puts a workout on this date. */
export function isScheduledDay(daysPerWeek: number, iso: string): boolean {
  const weekday = (parseDate(iso).getDay() + 6) % 7;
  return (TRAINING_WEEKDAYS[daysPerWeek] ?? TRAINING_WEEKDAYS[3]).includes(weekday);
}

/** Daily steps: benefits level off around 8,000 to 10,000 under 60 and 6,000 to 8,000 from 60. */
export function recommendedSteps(profile: Pick<Profile, 'level' | 'age'>): number {
  const base = { beginner: 8000, intermediate: 9000, advanced: 10000 }[profile.level];
  return profile.age >= 60 ? Math.min(base, 7000) : base;
}

export interface WeeklyCardio {
  /** HIIT finishers at the end of lifting days. */
  finishers: number;
  /** Conditioning circuit days. */
  circuits: number;
  /** Easy walks or rides on non-lifting days: [fewest, most] sessions and [shortest, longest] minutes. */
  easySessions: [number, number];
  easyMinutes: [number, number];
}

const EASY_CARDIO: Record<number, { sessions: [number, number]; minutes: [number, number] }> = {
  3: { sessions: [3, 3], minutes: [30, 45] },
  4: { sessions: [2, 3], minutes: [30, 40] },
  5: { sessions: [1, 2], minutes: [30, 30] },
  6: { sessions: [1, 1], minutes: [20, 30] },
};

/**
 * Lean & Toned weekly cardio dose. Hard intervals stay at 2 to 3 a week. Easy cardio and steps bring
 * moderate activity past the WHO minimum of 150 minutes a week.
 */
export function weeklyCardio(profile: Pick<Profile, 'goal' | 'level' | 'daysPerWeek' | 'sessionMinutes'>): WeeklyCardio {
  const split = splitFor(profile.goal, profile.level, profile.daysPerWeek);
  const finishers =
    profile.goal === 'recomp' && profile.sessionMinutes >= 45
      ? split.filter((kind) => RECOMP_FINISHER_DAYS.includes(kind)).length
      : 0;
  const easy = EASY_CARDIO[split.length] ?? EASY_CARDIO[3];
  return {
    finishers,
    circuits: split.filter((kind) => kind === 'metcon').length,
    easySessions: easy.sessions,
    easyMinutes: easy.minutes,
  };
}
