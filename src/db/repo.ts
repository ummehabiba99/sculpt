import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { isoDate } from '@/domain/dates';
import { workoutKey } from '@/domain/plan';
import type { LoggedSet } from '@/domain/stats';
import { DEFAULT_PROFILE, type Profile, type Program, type SetLog } from '@/domain/types';

export type Db = SQLiteDatabase;

// ---------- Key-value ----------

export async function kvGet(db: Db, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
  return row?.value ?? null;
}

export async function kvSet(db: Db, key: string, value: string | null): Promise<void> {
  if (value === null) await db.runAsync('DELETE FROM kv WHERE key = ?', key);
  else await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, value);
}

// ---------- Accounts (stored on this device only) ----------

export interface User {
  id: number;
  name: string;
  email: string;
}

const hashPassword = (salt: string, password: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Returns null when the email is already registered. */
export async function createUser(db: Db, name: string, email: string, password: string): Promise<User | null> {
  const clean = normalizeEmail(email);
  const taken = await db.getFirstAsync<{ id: number }>('SELECT id FROM users WHERE email = ?', clean);
  if (taken) return null;
  const salt = Crypto.randomUUID();
  const hash = await hashPassword(salt, password);
  const result = await db.runAsync(
    'INSERT INTO users (name, email, salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
    name.trim(),
    clean,
    salt,
    hash,
    new Date().toISOString()
  );
  return { id: result.lastInsertRowId, name: name.trim(), email: clean };
}

export async function verifyUser(db: Db, email: string, password: string): Promise<User | null> {
  const row = await db.getFirstAsync<User & { salt: string; password_hash: string }>(
    'SELECT id, name, email, salt, password_hash FROM users WHERE email = ?',
    normalizeEmail(email)
  );
  if (!row) return null;
  const hash = await hashPassword(row.salt, password);
  return hash === row.password_hash ? { id: row.id, name: row.name, email: row.email } : null;
}

export async function getUser(db: Db, id: number): Promise<User | null> {
  return db.getFirstAsync<User>('SELECT id, name, email FROM users WHERE id = ?', id);
}

// ---------- Profile ----------

export async function getProfile(db: Db, userId: number): Promise<Profile> {
  const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM profiles WHERE user_id = ?', userId);
  return row ? { ...DEFAULT_PROFILE, ...(JSON.parse(row.data) as Partial<Profile>) } : DEFAULT_PROFILE;
}

export async function saveProfile(db: Db, userId: number, profile: Profile): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO profiles (user_id, data) VALUES (?, ?)',
    userId,
    JSON.stringify(profile)
  );
}

// ---------- Program ----------

export interface StoredProgram {
  id: number;
  createdAt: string;
  program: Program;
}

export async function getActiveProgram(db: Db, userId: number): Promise<StoredProgram | null> {
  const row = await db.getFirstAsync<{ id: number; created_at: string; data: string }>(
    'SELECT id, created_at, data FROM programs WHERE user_id = ? AND active = 1 ORDER BY id DESC LIMIT 1',
    userId
  );
  return row ? { id: row.id, createdAt: row.created_at, program: JSON.parse(row.data) as Program } : null;
}

/** Stores a new program and retires the previous one. Logged workouts stay. */
export async function startProgram(db: Db, userId: number, program: Program): Promise<number> {
  let id = 0;
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE programs SET active = 0 WHERE user_id = ?', userId);
    const result = await db.runAsync(
      'INSERT INTO programs (user_id, created_at, active, data) VALUES (?, ?, 1, ?)',
      userId,
      new Date().toISOString(),
      JSON.stringify(program)
    );
    id = result.lastInsertRowId;
  });
  return id;
}

export async function updateProgram(db: Db, programId: number, program: Program): Promise<void> {
  await db.runAsync('UPDATE programs SET data = ? WHERE id = ?', JSON.stringify(program), programId);
}

export async function completedWorkouts(db: Db, programId: number): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ week: number; day: number }>(
    'SELECT DISTINCT week, day FROM sessions WHERE program_id = ? AND week IS NOT NULL',
    programId
  );
  return new Set(rows.map((r) => workoutKey(r.week, r.day)));
}

// ---------- Workout sessions ----------

export interface NewSession {
  programId: number | null;
  week: number | null;
  day: number | null;
  title: string;
  durationSec: number;
  calories: number;
  notes: string;
  sets: SetLog[];
}

export async function saveSession(db: Db, userId: number, s: NewSession): Promise<number> {
  const date = isoDate();
  let id = 0;
  await db.withTransactionAsync(async () => {
    const result = await db.runAsync(
      `INSERT INTO sessions (user_id, program_id, week, day, title, date, duration_sec, calories, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      userId,
      s.programId,
      s.week,
      s.day,
      s.title,
      date,
      s.durationSec,
      s.calories,
      s.notes
    );
    id = result.lastInsertRowId;
    for (const set of s.sets) {
      await db.runAsync(
        `INSERT INTO set_logs (session_id, user_id, exercise_id, set_index, weight, reps, skipped, date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        userId,
        set.exerciseId,
        set.setIndex,
        set.weight,
        set.reps,
        set.skipped ? 1 : 0,
        date
      );
    }
  });
  return id;
}

export interface SessionRow {
  id: number;
  title: string;
  date: string;
  week: number | null;
  day: number | null;
  duration_sec: number;
  calories: number;
  notes: string;
  volume: number;
  sets: number;
}

export async function listSessions(db: Db, userId: number, limit = 200): Promise<SessionRow[]> {
  return db.getAllAsync<SessionRow>(
    `SELECT s.id, s.title, s.date, s.week, s.day, s.duration_sec, s.calories, s.notes,
            COALESCE(SUM(CASE WHEN l.skipped = 0 THEN l.weight * l.reps END), 0) AS volume,
            COALESCE(SUM(CASE WHEN l.skipped = 0 AND l.reps > 0 THEN 1 END), 0) AS sets
     FROM sessions s LEFT JOIN set_logs l ON l.session_id = s.id
     WHERE s.user_id = ?
     GROUP BY s.id ORDER BY s.date DESC, s.id DESC LIMIT ?`,
    userId,
    limit
  );
}

/** Every completed set, optionally from a date onward. */
export async function loggedSets(db: Db, userId: number, fromDate = '0000-00-00'): Promise<LoggedSet[]> {
  return db.getAllAsync<LoggedSet>(
    `SELECT exercise_id AS exerciseId, weight, reps, date, session_id AS sessionId
     FROM set_logs WHERE user_id = ? AND skipped = 0 AND reps > 0 AND date >= ?
     ORDER BY date, id`,
    userId,
    fromDate
  );
}

/** Sets from the most recent session that included the exercise. */
export async function lastSetsFor(
  db: Db,
  userId: number,
  exerciseId: string
): Promise<{ weight: number; reps: number }[]> {
  return db.getAllAsync<{ weight: number; reps: number }>(
    `SELECT weight, reps FROM set_logs
     WHERE user_id = ? AND exercise_id = ? AND skipped = 0 AND reps > 0
       AND session_id = (
         SELECT MAX(session_id) FROM set_logs
         WHERE user_id = ? AND exercise_id = ? AND skipped = 0 AND reps > 0
       )
     ORDER BY set_index`,
    userId,
    exerciseId,
    userId,
    exerciseId
  );
}

// ---------- Body ----------

export interface BodyLog {
  id: number;
  date: string;
  weight: number | null;
  body_fat: number | null;
  waist: number | null;
  hip: number | null;
  chest: number | null;
  arms: number | null;
  thighs: number | null;
}

export type BodyFields = Omit<BodyLog, 'id' | 'date'>;

export async function addBodyLog(db: Db, userId: number, f: BodyFields): Promise<void> {
  await db.runAsync(
    `INSERT INTO body_logs (user_id, date, weight, body_fat, waist, hip, chest, arms, thighs)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    userId,
    isoDate(),
    f.weight,
    f.body_fat,
    f.waist,
    f.hip,
    f.chest,
    f.arms,
    f.thighs
  );
}

export async function listBodyLogs(db: Db, userId: number): Promise<BodyLog[]> {
  return db.getAllAsync<BodyLog>(
    'SELECT id, date, weight, body_fat, waist, hip, chest, arms, thighs FROM body_logs WHERE user_id = ? ORDER BY date, id',
    userId
  );
}

export async function deleteBodyLog(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM body_logs WHERE id = ?', id);
}

// ---------- Nutrition, water, steps ----------

export interface Meal {
  id: number;
  date: string;
  time: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export async function addMeal(db: Db, userId: number, m: Omit<Meal, 'id'>): Promise<void> {
  await db.runAsync(
    'INSERT INTO meals (user_id, date, time, name, calories, protein, carbs, fat) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    userId,
    m.date,
    m.time,
    m.name,
    m.calories,
    m.protein,
    m.carbs,
    m.fat
  );
}

export async function deleteMeal(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM meals WHERE id = ?', id);
}

export async function mealsOn(db: Db, userId: number, date: string): Promise<Meal[]> {
  return db.getAllAsync<Meal>(
    'SELECT id, date, time, name, calories, protein, carbs, fat FROM meals WHERE user_id = ? AND date = ? ORDER BY time, id',
    userId,
    date
  );
}

export interface Daily {
  water_ml: number;
  steps: number;
}

export async function getDaily(db: Db, userId: number, date: string): Promise<Daily> {
  const row = await db.getFirstAsync<Daily>(
    'SELECT water_ml, steps FROM daily WHERE user_id = ? AND date = ?',
    userId,
    date
  );
  return row ?? { water_ml: 0, steps: 0 };
}

async function ensureDaily(db: Db, userId: number, date: string): Promise<void> {
  await db.runAsync('INSERT OR IGNORE INTO daily (user_id, date) VALUES (?, ?)', userId, date);
}

export async function addWater(db: Db, userId: number, date: string, ml: number): Promise<void> {
  await ensureDaily(db, userId, date);
  await db.runAsync(
    'UPDATE daily SET water_ml = MAX(0, water_ml + ?) WHERE user_id = ? AND date = ?',
    ml,
    userId,
    date
  );
}

export async function setSteps(db: Db, userId: number, date: string, steps: number): Promise<void> {
  await ensureDaily(db, userId, date);
  await db.runAsync('UPDATE daily SET steps = ? WHERE user_id = ? AND date = ?', Math.max(0, steps), userId, date);
}

export async function addSteps(db: Db, userId: number, date: string, steps: number): Promise<void> {
  await ensureDaily(db, userId, date);
  await db.runAsync('UPDATE daily SET steps = steps + ? WHERE user_id = ? AND date = ?', steps, userId, date);
}

export async function dailySince(
  db: Db,
  userId: number,
  fromDate: string
): Promise<(Daily & { date: string })[]> {
  return db.getAllAsync<Daily & { date: string }>(
    'SELECT date, water_ml, steps FROM daily WHERE user_id = ? AND date >= ? ORDER BY date',
    userId,
    fromDate
  );
}

// ---------- Reminders ----------

export type ReminderKind = 'water' | 'protein' | 'meal' | 'workout' | 'sleep' | 'supplement';

export interface Reminder {
  id: number;
  kind: ReminderKind;
  hour: number;
  minute: number;
  enabled: number;
  notif_id: string | null;
}

export async function listReminders(db: Db, userId: number): Promise<Reminder[]> {
  return db.getAllAsync<Reminder>(
    'SELECT id, kind, hour, minute, enabled, notif_id FROM reminders WHERE user_id = ? ORDER BY hour, minute',
    userId
  );
}

export async function addReminder(
  db: Db,
  userId: number,
  r: Pick<Reminder, 'kind' | 'hour' | 'minute' | 'notif_id'>
): Promise<void> {
  await db.runAsync(
    'INSERT INTO reminders (user_id, kind, hour, minute, enabled, notif_id) VALUES (?, ?, ?, ?, 1, ?)',
    userId,
    r.kind,
    r.hour,
    r.minute,
    r.notif_id
  );
}

export async function setReminderState(db: Db, id: number, enabled: boolean, notifId: string | null): Promise<void> {
  await db.runAsync('UPDATE reminders SET enabled = ?, notif_id = ? WHERE id = ?', enabled ? 1 : 0, notifId, id);
}

export async function deleteReminder(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM reminders WHERE id = ?', id);
}

// ---------- Goals ----------

export type GoalKind = 'weight' | 'strength' | 'program' | 'steps' | 'frequency' | 'custom';

export interface GoalRow {
  id: number;
  kind: GoalKind;
  title: string;
  exercise_id: string | null;
  target: number;
  start: number;
  created_at: string;
  done_at: string | null;
}

export async function listGoals(db: Db, userId: number): Promise<GoalRow[]> {
  return db.getAllAsync<GoalRow>(
    'SELECT id, kind, title, exercise_id, target, start, created_at, done_at FROM goals WHERE user_id = ? ORDER BY done_at IS NOT NULL, id DESC',
    userId
  );
}

export async function addGoal(
  db: Db,
  userId: number,
  g: Pick<GoalRow, 'kind' | 'title' | 'exercise_id' | 'target' | 'start'>
): Promise<void> {
  await db.runAsync(
    'INSERT INTO goals (user_id, kind, title, exercise_id, target, start, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    userId,
    g.kind,
    g.title,
    g.exercise_id,
    g.target,
    g.start,
    isoDate()
  );
}

export async function setGoalDone(db: Db, id: number, done: boolean): Promise<void> {
  await db.runAsync('UPDATE goals SET done_at = ? WHERE id = ?', done ? isoDate() : null, id);
}

export async function deleteGoal(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM goals WHERE id = ?', id);
}
