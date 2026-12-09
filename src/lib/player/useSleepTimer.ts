'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { SleepTimerMode, SleepTimerState } from '@/types/player';

export function formatSleepCountdown(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function normalizeSleepMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) {
    return 15;
  }
  return Math.min(180, Math.max(1, Math.round(minutes)));
}

export function computeRemainingSeconds(targetEndMs: number | null, nowMs = Date.now()): number {
  if (targetEndMs === null || !Number.isFinite(targetEndMs) || !Number.isFinite(nowMs)) {
    return 0;
  }
  return Math.max(0, Math.ceil((targetEndMs - nowMs) / 1000));
}

const INITIAL_SLEEP_STATE: SleepTimerState = {
  mode: 'off',
  remainingSeconds: 0,
  targetEndMs: null,
};

export function useSleepTimer(onExpire: () => void) {
  const [state, setState] = useState<SleepTimerState>(INITIAL_SLEEP_STATE);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const startMinutes = useCallback((minutes: number) => {
    const safeMinutes = normalizeSleepMinutes(minutes);
    const targetEndMs = Date.now() + safeMinutes * 60_000;
    setState({
      mode: 'countdown',
      remainingSeconds: safeMinutes * 60,
      targetEndMs,
    });
  }, []);

  const setEndOfTrack = useCallback(() => {
    setState({
      mode: 'end_of_track',
      remainingSeconds: 0,
      targetEndMs: null,
    });
  }, []);

  const cancel = useCallback(() => {
    setState(INITIAL_SLEEP_STATE);
  }, []);

  const notifyTrackEnded = useCallback((): boolean => {
    if (state.mode !== 'end_of_track') {
      return false;
    }
    setState(INITIAL_SLEEP_STATE);
    onExpireRef.current();
    return true;
  }, [state.mode]);

  useEffect(() => {
    if (state.mode !== 'countdown' || !state.targetEndMs) {
      return;
    }

    const targetEndMs = state.targetEndMs;
    let expired = false;

    const tick = () => {
      if (expired) {
        return;
      }
      const remaining = computeRemainingSeconds(targetEndMs, Date.now());
      if (remaining <= 0) {
        expired = true;
        clearInterval(timer);
        setState(INITIAL_SLEEP_STATE);
        onExpireRef.current();
        return;
      }
      setState((prev) =>
        prev.remainingSeconds === remaining ? prev : { ...prev, remainingSeconds: remaining },
      );
    };

    const timer = setInterval(tick, 1000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [state.mode, state.targetEndMs]);

  return {
    sleepState: state,
    startMinutes,
    setEndOfTrack,
    cancel,
    notifyTrackEnded,
    mode: state.mode as SleepTimerMode,
  };
}
