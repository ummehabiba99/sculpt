import { Pedometer } from 'expo-sensors';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useEffectEvent, useState } from 'react';
import { Platform } from 'react-native';

import { addSteps, getDaily, setSteps } from '@/db/repo';
import { isoDate } from '@/domain/dates';

import { useApp } from './app';

/**
 * Feeds the phone's step sensor into today's log while the app is open.
 * iOS can report the whole day. Android only reports steps taken since the app started watching,
 * so the user can still type the day's total by hand. Returns true when the sensor is live.
 */
export function useStepSensor(): boolean {
  const db = useSQLiteContext();
  const { user, touch } = useApp();
  const [live, setLive] = useState(false);
  const userId = user?.id;

  const record = useEffectEvent(async (kind: 'total' | 'delta', steps: number) => {
    if (userId === undefined || steps <= 0) return;
    const today = isoDate();
    if (kind === 'delta') await addSteps(db, userId, today, steps);
    else if (steps > (await getDaily(db, userId, today)).steps) await setSteps(db, userId, today, steps);
    else return;
    touch();
  });

  useEffect(() => {
    if (Platform.OS === 'web' || userId === undefined) return;
    let cancelled = false;
    let subscription: { remove: () => void } | undefined;
    let seen = 0;

    (async () => {
      try {
        if (!(await Pedometer.isAvailableAsync())) return;
        const permission = await Pedometer.requestPermissionsAsync();
        if (!permission.granted || cancelled) return;
        setLive(true);
        if (Platform.OS === 'ios') {
          const start = new Date();
          start.setHours(0, 0, 0, 0);
          const result = await Pedometer.getStepCountAsync(start, new Date());
          await record('total', result.steps);
        }
        if (cancelled) return;
        subscription = Pedometer.watchStepCount((result) => {
          const delta = result.steps - seen;
          seen = result.steps;
          record('delta', delta);
        });
      } catch {
        // No usable sensor on this device. Manual entry still works.
        setLive(false);
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [userId]);

  return live;
}
