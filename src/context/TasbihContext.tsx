import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, useColorScheme } from 'react-native';
import type { AppSettings, Counter, TasbihState } from '../types/tasbih';
import { type AppTheme, getTheme } from '../theme/theme';
import {
  addCustomCounter,
  createInitialState,
  decrementCounterState,
  deleteCustomCounter,
  getActiveCounter,
  incrementCounterState,
  resetCounterState,
  sanitizeTarget,
  updateCounter,
} from '../utils/counterLogic';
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
  setActiveTarget: (target: number) => void;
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
  stateRef.current = state;

  const { playTap, playMilestone } = useSoundFeedback();

  useEffect(() => {
    let mounted = true;
    loadTasbihState().then((loaded) => {
      if (mounted) {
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
      }
    });
    return () => {
      clearTimeout(midnightTimeout);
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    saveTasbihState(state);
  }, [state, isLoaded]);

  const increment = useCallback(() => {
    const current = stateRef.current;
    const currentKey = getTodayKey();
    setTodayKey((prev) => (prev === currentKey ? prev : currentKey));
    const { nextState, reachedTarget, newCount } = incrementCounterState(
      current,
      currentKey
    );
    setState(nextState);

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
  }, [playMilestone, playTap]);

  const decrement = useCallback(() => {
    const currentKey = getTodayKey();
    setTodayKey(currentKey);
    setState((prev) => decrementCounterState(prev, currentKey));
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, []);

  const resetActive = useCallback(() => {
    setState((prev) => resetCounterState(prev, prev.activeCounterId));
    setLastMilestone(null);
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, []);

  const resetCounter = useCallback((counterId: string) => {
    setState((prev) => resetCounterState(prev, counterId));
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, []);

  const selectCounter = useCallback((counterId: string) => {
    setState((prev) => ({ ...prev, activeCounterId: counterId }));
    setLastMilestone(null);
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, []);

  const setActiveTarget = useCallback((target: number) => {
    const safe = sanitizeTarget(target);
    setState((prev) =>
      updateCounter(prev, prev.activeCounterId, { target: safe })
    );
    if (stateRef.current.settings.hapticsEnabled) {
      triggerSelectionHaptic();
    }
  }, []);

  const addCounter = useCallback(
    (input: { name: string; arabic?: string; target?: number }) => {
      setState((prev) => addCustomCounter(prev, input));
      setLastMilestone(null);
    },
    []
  );

  const editCounter = useCallback(
    (
      counterId: string,
      patch: { name?: string; arabic?: string; target?: number }
    ) => {
      setState((prev) => updateCounter(prev, counterId, patch));
    },
    []
  );

  const deleteCounter = useCallback((counterId: string) => {
    setState((prev) => deleteCustomCounter(prev, counterId));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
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
  }, []);

  const resetAllData = useCallback(async () => {
    await clearTasbihState();
    setState(createInitialState());
    setLastMilestone(null);
  }, []);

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
      setActiveTarget,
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
      setActiveTarget,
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
