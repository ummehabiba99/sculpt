import { useEffect, useEffectEvent, useState } from 'react';

export interface Countdown {
  /** Whole seconds left, or null when the timer is not running. */
  left: number | null;
  start: (seconds: number) => void;
  add: (seconds: number) => void;
  stop: () => void;
}

/** Timer based on wall-clock time, so it stays correct if the app is paused in the background. */
export function useCountdown(onDone: () => void): Countdown {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const fire = useEffectEvent(onDone);

  useEffect(() => {
    if (endsAt === null) return;
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endsAt) {
        clearInterval(id);
        setEndsAt(null);
        fire();
      }
    }, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  return {
    left: endsAt === null ? null : Math.max(0, Math.ceil((endsAt - now) / 1000)),
    start: (seconds) => {
      const current = Date.now();
      setNow(current);
      setEndsAt(current + seconds * 1000);
    },
    add: (seconds) => setEndsAt((value) => (value === null ? value : value + seconds * 1000)),
    stop: () => setEndsAt(null),
  };
}

export function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
