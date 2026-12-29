import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Platform, useColorScheme } from 'react-native';
import type { AppSettings, Counter, TasbihState } from '../types/tasbih';
import { type AppTheme, getTheme } from '../theme/theme';
import {
  addCustomCounter,
  createInitialState,
  cycleActiveTargetState,
  decrementCounterState,
  deleteCustomCounter,
  getActiveCounter,
  incrementCounterState,
  resetCounterState,
  sanitizeTarget,
  updateCounter,
} from '../utils/counterLogic';
import {
  closeAfterPrayerState,
  decrementAfterPrayerState,
  incrementAfterPrayerState,
  openAfterPrayerState,
  restartAfterPrayerState,
} from '../utils/afterPrayer';
import {
  calculateStreak,
  getAllTimeHistoryCount,
  getTodayCount,
  getTodayKey,
  parseDateKey,
} from '../utils/date';
import {
  clearTasbihState,
  loadTasbihState,
  saveTasbihState,
} from '../storage/storage';
import {
  triggerSelectionHaptic,
  triggerTapHaptic,
  triggerTargetHaptic,
} from '../utils/haptics';
import { useSoundFeedback } from '../hooks/useSoundFeedback';

export interface TasbihContextValue {
  state: TasbihState;
  activeCounter: Counter;
  theme: AppTheme;
  isLoaded: boolean;
  todayKey: string;
  todayCount: number;
  streak: number;
  allTimeCount: number;
  lastMilestone: { count: number; target: number; timestamp: number } | null;
  increment: () => void;
  decrement: () => void;
  resetActive: () => void;
  resetCounter: (counterId: string) => void;
  selectCounter: (counterId: string) => void;
  cycleActiveTarget: () => void;
  openAfterPrayer: () => void;
  exitAfterPrayer: () => void;
  countAfterPrayer: () => void;
  undoAfterPrayer: () => void;
  restartAfterPrayer: () => void;
  setActiveAndDefaultTarget: (target: number) => void;
  addCounter: (input: { name: string; arabic?: string; target?: number }) => void;
  editCounter: (
    counterId: string,
    patch: { name?: string; arabic?: string; target?: number }
  ) => void;
  deleteCounter: (counterId: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetAllData: () => Promise<void>;
}

const TasbihContext = createContext<TasbihContextValue | null>(null);
const PERSIST_DELAY_MS = 250;

export const TasbihProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemScheme = useColorScheme();
  const [state, setState] = useState<TasbihState>(createInitialState);
  const [isLoaded, setIsLoaded] = useState(false);
  const [todayKey, setTodayKey] = useState<string>(() => getTodayKey());
  const [lastMilestone, setLastMilestone] = useState<{
    count: number;
    target: number;
    timestamp: number;
  } | null>(null);

  const stateRef = useRef(state);
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { playTap, playMilestone } = useSoundFeedback();

  const flushPersistence = useCallback(() => {
    if (persistTimer.current === null) return;
    clearTimeout(persistTimer.current);
    persistTimer.current = null;
    void saveTasbihState(stateRef.current);
  }, []);

  const updateState = useCallback(
    (update: TasbihState | ((current: TasbihState) => TasbihState)) => {
      const current = stateRef.current;
      const next = typeof update === 'function' ? update(current) : update;
      if (next === current) return;
      stateRef.current = next;
      setState(next);
      if (persistTimer.current === null) {
        persistTimer.current = setTimeout(flushPersistence, PERSIST_DELAY_MS);
      }
    },
    [flushPersistence]
  );

  useEffect(() => {
    let mounted = true;
    loadTasbihState().then((loaded) => {
      if (mounted) {
        stateRef.current = loaded;
        setState(loaded);
        setIsLoaded(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let midnightTimeout: ReturnType<typeof setTimeout>;
    const refreshDay = () => {
      clearTimeout(midnightTimeout);
      const now = new Date();
      setTodayKey(getTodayKey(now));
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0, 0, 0, 50
      );
      midnightTimeout = setTimeout(
        refreshDay,
        nextMidnight.getTime() - now.getTime()
      );
    };

    refreshDay();
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshDay();
      } else if (nextState === 'background' || nextState === 'inactive') {
        flushPersistence();
      }
    });
    const web = Platform.OS === 'web' && typeof window !== 'undefined';
    if (web) {
      window.addEventListener('beforeunload', flushPersistence);
      window.addEventListener('pagehide', flushPersistence);
    }
    return () => {
      clearTimeout(midnightTimeout);
      flushPersistence();
      subscription.remove();
      if (web) {
        window.removeEventListener('beforeunload', flushPersistence);
        window.removeEventListener('pagehide', flushPersistence);
      }
    };
  }, [flushPersistence]);

  const increment = useCallback(() => {
    const current = stateRef.current;
    const currentKey = getTodayKey();
    setTodayKey((prev) => (prev === currentKey ? prev : currentKey));
    const { nextState, reachedTarget, newCount } = incrementCounterState(
      current,
      currentKey
    );
    updateState(nextState);

    if (reachedTarget) {
      const active = getActiveCounter(nextState);
      setLastMilestone({
        count: newCount,
        target: active.target,
        timestamp: Date.now(),
      });
      if (current.settings.hapticsEnabled) {
        triggerTargetHaptic();
      }
      if (current.settings.soundEnabled) {
        playMilestone();
      }
    } else {
      if (current.settings.hapticsEnabled) {
        triggerTapHaptic();
      }
      if (current.settings.soundEnabled) {
        playTap();
      }
    }
  }, [playMilestone, playTap, updateState]);

  const decrement = useCallback(() => {
    const currentKey = getTodayKey();
    setTodayKey(currentKey);
    updateState((prev) => decrementCounterState(prev, currentKey));
    setLastMilestone(null);
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, [updateState]);

  const resetActive = useCallback(() => {
    updateState((prev) => resetCounterState(prev, prev.activeCounterId));
    setLastMilestone(null);
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, [updateState]);

  const resetCounter = useCallback((counterId: string) => {
    updateState((prev) => resetCounterState(prev, counterId));
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, [updateState]);

  const selectCounter = useCallback((counterId: string) => {
    updateState((prev) => ({
      ...closeAfterPrayerState(prev),
      activeCounterId: counterId,
    }));
    setLastMilestone(null);
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, [updateState]);

  const cycleActiveTarget = useCallback(() => {
    updateState(cycleActiveTargetState);
    setLastMilestone(null);
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, [updateState]);

  const setActiveAndDefaultTarget = useCallback((target: number) => {
    const safe = sanitizeTarget(target);
    const current = stateRef.current;
    const active = getActiveCounter(current);
    const activeChanged = active.target !== safe;
    if (!activeChanged && current.settings.defaultTarget === safe) return;

    const next = activeChanged
      ? updateCounter(current, active.id, { target: safe })
      : current;
    updateState({
      ...next,
      settings: { ...current.settings, defaultTarget: safe },
    });
    if (activeChanged) setLastMilestone(null);
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, [updateState]);

  const changeAfterPrayer = useCallback(
    (update: (current: TasbihState) => TasbihState) => {
      updateState(update);
      setLastMilestone(null);
      if (stateRef.current.settings.hapticsEnabled) {
        triggerSelectionHaptic();
      }
    },
    [updateState]
  );

  const openAfterPrayer = useCallback(
    () => changeAfterPrayer(openAfterPrayerState),
    [changeAfterPrayer]
  );
  const exitAfterPrayer = useCallback(
    () => changeAfterPrayer(closeAfterPrayerState),
    [changeAfterPrayer]
  );
  const restartAfterPrayer = useCallback(
    () => changeAfterPrayer(restartAfterPrayerState),
    [changeAfterPrayer]
  );
  const undoAfterPrayer = useCallback(() => {
    const currentKey = getTodayKey();
    setTodayKey(currentKey);
    changeAfterPrayer((prev) => decrementAfterPrayerState(prev, currentKey));
  }, [changeAfterPrayer]);

  const countAfterPrayer = useCallback(() => {
    const current = stateRef.current;
    const currentKey = getTodayKey();
    setTodayKey(currentKey);
    const { nextState, finishedStage } = incrementAfterPrayerState(
      current,
      currentKey
    );
    if (nextState === current) return;
    updateState(nextState);

    if (current.settings.hapticsEnabled) {
      if (finishedStage) triggerTargetHaptic();
      else triggerTapHaptic();
    }
    if (current.settings.soundEnabled) {
      if (finishedStage) playMilestone();
      else playTap();
    }
  }, [playMilestone, playTap, updateState]);

  const addCounter = useCallback(
    (input: { name: string; arabic?: string; target?: number }) => {
      updateState((prev) => {
        const next = addCustomCounter(prev, input);
        return next === prev ? prev : closeAfterPrayerState(next);
      });
      setLastMilestone(null);
    },
    [updateState]
  );

  const editCounter = useCallback(
    (
      counterId: string,
      patch: { name?: string; arabic?: string; target?: number }
    ) => {
      updateState((prev) => updateCounter(prev, counterId, patch));
    },
    [updateState]
  );

  const deleteCounter = useCallback((counterId: string) => {
    updateState((prev) => deleteCustomCounter(prev, counterId));
  }, [updateState]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
        defaultTarget:
          patch.defaultTarget !== undefined
            ? sanitizeTarget(patch.defaultTarget)
            : prev.settings.defaultTarget,
      },
    }));
  }, [updateState]);

  const resetAllData = useCallback(async () => {
    const cleared = clearTasbihState();
    updateState(createInitialState());
    setLastMilestone(null);
    await cleared;
  }, [updateState]);

  const activeCounter = useMemo(() => getActiveCounter(state), [state]);
  const theme = useMemo(
    () => getTheme(state.settings.themeMode, systemScheme),
    [state.settings.themeMode, systemScheme]
  );
  const todayDate = useMemo(() => parseDateKey(todayKey), [todayKey]);
  const todayCount = useMemo(
    () => getTodayCount(state.dailyHistory, todayDate),
    [state.dailyHistory, todayDate]
  );
  const streak = useMemo(
    () => calculateStreak(state.dailyHistory, todayDate),
    [state.dailyHistory, todayDate]
  );
  const allTimeCount = useMemo(
    () => getAllTimeHistoryCount(state.dailyHistory),
    [state.dailyHistory]
  );

  const value = useMemo<TasbihContextValue>(
    () => ({
      state,
      activeCounter,
      theme,
      isLoaded,
      todayKey,
      todayCount,
      streak,
      allTimeCount,
      lastMilestone,
      increment,
      decrement,
      resetActive,
      resetCounter,
      selectCounter,
      cycleActiveTarget,
      openAfterPrayer,
      exitAfterPrayer,
      countAfterPrayer,
      undoAfterPrayer,
      restartAfterPrayer,
      setActiveAndDefaultTarget,
      addCounter,
      editCounter,
      deleteCounter,
      updateSettings,
      resetAllData,
    }),
    [
      state,
      activeCounter,
      theme,
      isLoaded,
      todayKey,
      todayCount,
      streak,
      allTimeCount,
      lastMilestone,
      increment,
      decrement,
      resetActive,
      resetCounter,
      selectCounter,
      cycleActiveTarget,
      openAfterPrayer,
      exitAfterPrayer,
      countAfterPrayer,
      undoAfterPrayer,
      restartAfterPrayer,
      setActiveAndDefaultTarget,
      addCounter,
      editCounter,
      deleteCounter,
      updateSettings,
      resetAllData,
    ]
  );

  return (
    <TasbihContext.Provider value={value}>{children}</TasbihContext.Provider>
  );
};

export function useTasbih(): TasbihContextValue {
  const ctx = useContext(TasbihContext);
  if (!ctx) {
    throw new Error('useTasbih must be used inside TasbihProvider');
  }
  return ctx;
}
