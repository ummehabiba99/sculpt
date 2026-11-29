import * as SecureStore from 'expo-secure-store';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, use, useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import {
  completedWorkouts,
  createUser,
  getActiveProgram,
  getProfile,
  getUser,
  kvGet,
  kvSet,
  saveProfile,
  startProgram,
  updateProgram,
  verifyUser,
  type Db,
  type StoredProgram,
  type User,
} from '@/db/repo';
import { recommendedSteps } from '@/domain/coach';
import { isoDate } from '@/domain/dates';
import { defaultWaterGoalMl } from '@/domain/nutrition';
import { generateProgram } from '@/domain/plan';
import { DEFAULT_PROFILE, type Profile, type Program } from '@/domain/types';

// Kept from the app's earlier name so signed-in users stay signed in.
const SESSION_KEY = 'repora_session_user';

// SecureStore has no web implementation, so the browser build keeps the session in the database.
const session = {
  async read(db: Db): Promise<number | null> {
    const raw = Platform.OS === 'web' ? await kvGet(db, SESSION_KEY) : await SecureStore.getItemAsync(SESSION_KEY);
    return raw ? Number(raw) : null;
  },
  async write(db: Db, userId: number | null): Promise<void> {
    const value = userId === null ? null : String(userId);
    if (Platform.OS === 'web') await kvSet(db, SESSION_KEY, value);
    else if (value === null) await SecureStore.deleteItemAsync(SESSION_KEY);
    else await SecureStore.setItemAsync(SESSION_KEY, value);
  },
};

/** Everything the app keeps in memory about the signed-in user. */
interface Account {
  user: User | null;
  profile: Profile;
  stored: StoredProgram | null;
  /** Keys of finished workouts in the active program, as `week-day`. */
  completed: Set<string>;
}

const SIGNED_OUT: Account = { user: null, profile: DEFAULT_PROFILE, stored: null, completed: new Set() };

async function loadAccount(db: Db, user: User | null): Promise<Account> {
  if (!user) return SIGNED_OUT;
  const [profile, stored] = await Promise.all([getProfile(db, user.id), getActiveProgram(db, user.id)]);
  const completed = stored ? await completedWorkouts(db, stored.id) : new Set<string>();
  return { user, profile, stored, completed };
}

async function restoreAccount(db: Db): Promise<Account> {
  const id = await session.read(db);
  return loadAccount(db, id === null ? null : await getUser(db, id));
}

type AuthError = 'err_email_taken' | 'err_bad_login';

interface AppState extends Account {
  ready: boolean;
  /** Changes after every write. Screens reload their data when it does. */
  version: number;
  signIn: (email: string, password: string) => Promise<AuthError | null>;
  signUp: (name: string, email: string, password: string) => Promise<AuthError | null>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  /** Saves the profile and builds a fresh program from it. */
  createPlan: (profile: Profile) => Promise<void>;
  replaceProgram: (program: Program) => Promise<void>;
  /** Call after writing to the database outside this provider. */
  touch: () => void;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account>(SIGNED_OUT);
  const [version, setVersion] = useState(0);
  const { user, profile, stored } = account;
  const bump = () => setVersion((v) => v + 1);

  useEffect(() => {
    let live = true;
    restoreAccount(db).then((restored) => {
      if (!live) return;
      setAccount(restored);
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, [db]);

  // Finished workouts live in the sessions table, so re-read them after any write.
  const programId = stored?.id;
  useEffect(() => {
    if (programId === undefined) return;
    let live = true;
    completedWorkouts(db, programId).then((completed) => {
      if (live) setAccount((current) => ({ ...current, completed }));
    });
    return () => {
      live = false;
    };
  }, [db, programId, version]);

  const enter = async (next: User) => {
    await session.write(db, next.id);
    setAccount(await loadAccount(db, next));
  };

  const value: AppState = {
    ...account,
    ready,
    version,
    touch: bump,
    signIn: async (email, password) => {
      const found = await verifyUser(db, email, password);
      if (!found) return 'err_bad_login';
      await enter(found);
      return null;
    },
    signUp: async (name, email, password) => {
      const created = await createUser(db, name, email, password);
      if (!created) return 'err_email_taken';
      await enter(created);
      return null;
    },
    signOut: async () => {
      await session.write(db, null);
      setAccount(SIGNED_OUT);
    },
    updateProfile: async (patch) => {
      if (!user) return;
      const next = { ...profile, ...patch };
      await saveProfile(db, user.id, next);
      setAccount((current) => ({ ...current, profile: next }));
      bump();
    },
    createPlan: async (input) => {
      if (!user) return;
      // First setup picks daily water and step goals. Later rebuilds keep whatever the user set.
      const next: Profile = {
        ...input,
        onboarded: true,
        waterGoalMl: profile.onboarded ? input.waterGoalMl : defaultWaterGoalMl(input.weightKg),
        stepGoal: profile.onboarded ? input.stepGoal : recommendedSteps(input),
        // Starts the two-week calorie review clock on first setup.
        calorieReviewedOn: input.calorieReviewedOn ?? isoDate(),
      };
      const program = generateProgram(next);
      const id = await startProgram(db, user.id, program);
      await saveProfile(db, user.id, next);
      setAccount({
        user,
        profile: next,
        stored: { id, createdAt: new Date().toISOString(), program },
        completed: new Set(),
      });
      bump();
    },
    replaceProgram: async (program) => {
      if (!stored) return;
      await updateProgram(db, stored.id, program);
      setAccount((current) => ({ ...current, stored: { ...stored, program } }));
      bump();
    },
  };

  return <AppContext value={value}>{children}</AppContext>;
}

export function useApp(): AppState {
  const value = use(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}

/**
 * Loads data for the signed-in user and reloads it whenever the database changes.
 * `key` re-runs the loader when a screen input changes.
 */
export function useData<T>(loader: (db: Db, userId: number) => Promise<T>, key: string | number = ''): T | undefined {
  const db = useSQLiteContext();
  const { user, version } = useApp();
  const [data, setData] = useState<T>();
  const load = useEffectEvent(loader);
  const userId = user?.id;

  useEffect(() => {
    if (userId === undefined) return;
    let live = true;
    load(db, userId).then((result) => {
      if (live) setData(result);
    });
    return () => {
      live = false;
    };
  }, [db, userId, version, key]);

  return data;
}
