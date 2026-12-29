import type {
  AppSettings,
  Counter,
  DailyHistory,
  TasbihState,
} from '../types/tasbih';

export const PRESET_TARGETS = [33, 99] as const;
export const MAX_TARGET = 9999;
const QUICK_TARGETS: readonly number[] = [...PRESET_TARGETS, 100];

export const DEFAULT_SETTINGS: AppSettings = {
  defaultTarget: 33,
  hapticsEnabled: true,
  soundEnabled: false,
  themeMode: 'system',
  keepAwake: true,
};

export function createPresetCounters(defaultTarget: number = 33): Counter[] {
  const now = new Date(0).toISOString();
  return [
    {
      id: 'preset-subhanallah',
      name: 'SubhanAllah',
      arabic: 'سُبْحَانَ اللَّهِ',
      count: 0,
      target: defaultTarget,
      totalCount: 0,
      isPreset: true,
      createdAt: now,
    },
    {
      id: 'preset-alhamdulillah',
      name: 'Alhamdulillah',
      arabic: 'الْحَمْدُ لِلَّهِ',
      count: 0,
      target: defaultTarget,
      totalCount: 0,
      isPreset: true,
      createdAt: now,
    },
    {
      id: 'preset-allahu-akbar',
      name: 'Allahu Akbar',
      arabic: 'اللَّهُ أَكْبَرُ',
      count: 0,
      target: defaultTarget,
      totalCount: 0,
      isPreset: true,
      createdAt: now,
    },
  ];
}

export function createInitialState(): TasbihState {
  const counters = createPresetCounters(DEFAULT_SETTINGS.defaultTarget);
  return {
    counters,
    activeCounterId: counters[0].id,
    dailyHistory: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function sanitizeTarget(value: number): number {
  if (!Number.isFinite(value)) return 33;
  const rounded = Math.round(value);
  return Math.max(1, Math.min(MAX_TARGET, rounded));
}

export function parseTargetInput(input: string): number | null {
  const target = Number(input);
  return /^\d+$/.test(input) && target >= 1 && target <= MAX_TARGET
    ? target
    : null;
}

export function isCustomQuickTarget(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_TARGET &&
    !QUICK_TARGETS.includes(value)
  );
}

export function cycleActiveTargetState(state: TasbihState): TasbihState {
  const active = getActiveCounter(state);
  const presetIndex = QUICK_TARGETS.indexOf(active.target);
  const rememberedCustomTarget =
    presetIndex === -1 ? active.target : active.rememberedCustomTarget;
  const target =
    QUICK_TARGETS[presetIndex + 1] ?? rememberedCustomTarget ?? QUICK_TARGETS[0];

  return {
    ...state,
    counters: state.counters.map((counter) =>
      counter.id === active.id
        ? { ...counter, target, rememberedCustomTarget }
        : counter
    ),
  };
}

export interface CycleProgress {
  cycleCount: number;
  completedCycles: number;
  progress: number;
  isCycleComplete: boolean;
}

export function getProgressInCycle(count: number, target: number): CycleProgress {
  const safeTarget = sanitizeTarget(target);
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount === 0) {
    return {
      cycleCount: 0,
      completedCycles: 0,
      progress: 0,
      isCycleComplete: false,
    };
  }
  const remainder = safeCount % safeTarget;
  const isCycleComplete = remainder === 0;
  const cycleCount = isCycleComplete ? safeTarget : remainder;
  const completedCycles = Math.floor(safeCount / safeTarget);
  return {
    cycleCount,
    completedCycles,
    progress: cycleCount / safeTarget,
    isCycleComplete,
  };
}

export function getActiveCounter(state: TasbihState): Counter {
  return (
    state.counters.find((c) => c.id === state.activeCounterId) ??
    state.counters[0]
  );
}

export function incrementCounterState(
  state: TasbihState,
  todayKey: string
): { nextState: TasbihState; reachedTarget: boolean; newCount: number } {
  let reachedTarget = false;
  let newCount = 0;

  const counters = state.counters.map((counter) => {
    if (counter.id !== state.activeCounterId) return counter;
    newCount = counter.count + 1;
    const safeTarget = sanitizeTarget(counter.target);
    reachedTarget = newCount > 0 && newCount % safeTarget === 0;
    return {
      ...counter,
      count: newCount,
      totalCount: counter.totalCount + 1,
    };
  });

  const dailyHistory = {
    ...state.dailyHistory,
    [todayKey]: (state.dailyHistory[todayKey] ?? 0) + 1,
  };

  return {
    nextState: {
      ...state,
      counters,
      dailyHistory,
    },
    reachedTarget,
    newCount,
  };
}

export function removeFromHistory(
  history: DailyHistory,
  todayKey: string
): DailyHistory {
  const dailyHistory = { ...history };
  const historyKey =
    dailyHistory[todayKey] > 0
      ? todayKey
      : Object.keys(dailyHistory)
          .filter((key) => key <= todayKey && dailyHistory[key] > 0)
          .sort()
          .pop();
  if (historyKey !== undefined) {
    const count = dailyHistory[historyKey];
    if (count > 1) {
      dailyHistory[historyKey] = count - 1;
    } else {
      delete dailyHistory[historyKey];
    }
  }
  return dailyHistory;
}

export function decrementCounterState(
  state: TasbihState,
  todayKey: string
): TasbihState {
  const active = getActiveCounter(state);
  if (!active || active.count <= 0) {
    return state;
  }

  const counters = state.counters.map((counter) => {
    if (counter.id !== state.activeCounterId) return counter;
    return {
      ...counter,
      count: Math.max(0, counter.count - 1),
      totalCount: Math.max(0, counter.totalCount - 1),
    };
  });

  return {
    ...state,
    counters,
    dailyHistory: removeFromHistory(state.dailyHistory, todayKey),
  };
}

export function resetCounterState(
  state: TasbihState,
  counterId: string = state.activeCounterId
): TasbihState {
  return {
    ...state,
    counters: state.counters.map((counter) =>
      counter.id === counterId ? { ...counter, count: 0 } : counter
    ),
  };
}

export function addCustomCounter(
  state: TasbihState,
  input: { name: string; arabic?: string; target?: number },
  id: string = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
): TasbihState {
  const trimmedName = input.name.trim();
  if (!trimmedName) return state;
  const trimmedArabic = input.arabic?.trim();
  const target = sanitizeTarget(input.target ?? state.settings.defaultTarget);
  const newCounter: Counter = {
    id,
    name: trimmedName,
    arabic: trimmedArabic ? trimmedArabic : undefined,
    count: 0,
    target,
    totalCount: 0,
    isPreset: false,
    createdAt: new Date().toISOString(),
  };

  return {
    ...state,
    counters: [...state.counters, newCounter],
    activeCounterId: newCounter.id,
  };
}

export function updateCounter(
  state: TasbihState,
  counterId: string,
  patch: { name?: string; arabic?: string; target?: number }
): TasbihState {
  return {
    ...state,
    counters: state.counters.map((counter) => {
      if (counter.id !== counterId) return counter;
      const nextName =
        patch.name !== undefined && patch.name.trim()
          ? patch.name.trim()
          : counter.name;
      const nextArabic =
        patch.arabic !== undefined
          ? patch.arabic.trim() || undefined
          : counter.arabic;
      const nextTarget =
        patch.target !== undefined
          ? sanitizeTarget(patch.target)
          : counter.target;
      return {
        ...counter,
        name: nextName,
        arabic: nextArabic,
        target: nextTarget,
        rememberedCustomTarget:
          nextTarget === counter.target
            ? counter.rememberedCustomTarget
            : undefined,
      };
    }),
  };
}

export function deleteCustomCounter(
  state: TasbihState,
  counterId: string
): TasbihState {
  const target = state.counters.find((c) => c.id === counterId);
  if (!target || target.isPreset) return state;

  const counters = state.counters.filter((c) => c.id !== counterId);
  const activeCounterId =
    state.activeCounterId === counterId ? counters[0].id : state.activeCounterId;

  return {
    ...state,
    counters,
    activeCounterId,
  };
}

/** Truncates rather than rounds, so a label never overstates the count. */
export function formatCompactCount(count: number): string {
  if (count < 1000) return String(count);
  const [unit, suffix] = count < 1_000_000 ? [1000, 'k'] : [1_000_000, 'M'];
  const value = count / unit;
  return `${value < 10 ? Math.floor(value * 10) / 10 : Math.floor(value)}${suffix}`;
}
