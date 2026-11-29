import type { SQLiteDatabase } from 'expo-sqlite';

// Kept from the app's earlier name, REPORA, so existing installs keep their data.
export const DATABASE_NAME = 'repora.db';

/** Ordered schema steps. Append new steps; never edit a released one. */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    data TEXT NOT NULL
  );
  CREATE TABLE programs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    data TEXT NOT NULL
  );
  CREATE TABLE sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    program_id INTEGER,
    week INTEGER,
    day INTEGER,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    duration_sec INTEGER NOT NULL DEFAULT 0,
    calories INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX sessions_user_date ON sessions(user_id, date);
  CREATE TABLE set_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL,
    exercise_id TEXT NOT NULL,
    set_index INTEGER NOT NULL,
    weight REAL NOT NULL DEFAULT 0,
    reps INTEGER NOT NULL DEFAULT 0,
    skipped INTEGER NOT NULL DEFAULT 0,
    date TEXT NOT NULL
  );
  CREATE INDEX set_logs_user_exercise ON set_logs(user_id, exercise_id, date);
  CREATE TABLE body_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    date TEXT NOT NULL,
    weight REAL,
    body_fat REAL,
    waist REAL,
    hip REAL,
    chest REAL,
    arms REAL,
    thighs REAL
  );
  CREATE INDEX body_logs_user_date ON body_logs(user_id, date);
  CREATE TABLE meals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    name TEXT NOT NULL,
    calories REAL NOT NULL DEFAULT 0,
    protein REAL NOT NULL DEFAULT 0,
    carbs REAL NOT NULL DEFAULT 0,
    fat REAL NOT NULL DEFAULT 0
  );
  CREATE INDEX meals_user_date ON meals(user_id, date);
  CREATE TABLE daily (
    user_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    water_ml INTEGER NOT NULL DEFAULT 0,
    steps INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, date)
  );
  CREATE TABLE reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    kind TEXT NOT NULL,
    hour INTEGER NOT NULL,
    minute INTEGER NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    notif_id TEXT
  );
  CREATE TABLE goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    kind TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    exercise_id TEXT,
    target REAL NOT NULL,
    start REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    done_at TEXT
  );
  CREATE TABLE kv (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const step = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await db.execAsync(step);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}
