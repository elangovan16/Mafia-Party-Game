/* ================================================================
   hooks/useCountdownTimer.ts – Reusable phase timer hook
   Supports 0 = No Limit (disabled)
   ================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';

export function useCountdownTimer(onExpire?: () => void) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const stop = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setSecondsLeft(null);
  }, []);

  const start = useCallback(
    (durationSeconds: number) => {
      stop();
      if (!durationSeconds || durationSeconds <= 0) {
        setSecondsLeft(null);
        return;
      }

      setSecondsLeft(durationSeconds);
      intervalRef.current = window.setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            if (intervalRef.current !== null) {
              window.clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
            // Defer callback outside state updater
            window.setTimeout(() => {
              onExpireRef.current?.();
            }, 0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    },
    [stop]
  );

  useEffect(() => stop, [stop]);

  return { secondsLeft, start, stop };
}

export function formatTimer(seconds: number | null): string {
  if (seconds === null) return '∞';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
