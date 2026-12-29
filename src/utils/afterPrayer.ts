import type { TasbihState } from '../types/tasbih';
import { removeFromHistory } from './counterLogic';

export const AFTER_PRAYER_STAGES = [
  {
    counterId: 'preset-subhanallah',
    name: 'SubhanAllah',
    arabic: 'سُبْحَانَ اللَّهِ',
    target: 33,
  },
  {
    counterId: 'preset-alhamdulillah',
    name: 'Alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    target: 33,
  },
  {
    counterId: 'preset-allahu-akbar',
    name: 'Allahu Akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    target: 34,
  },
] as const;

export const AFTER_PRAYER_TOTAL = AFTER_PRAYER_STAGES.reduce(
  (sum, stage) => sum + stage.target,
  0
);

/** A finished stage hands over immediately; only the last one stays full. */
export function getAfterPrayerProgress(count: number) {
  let stageCount = count;
  let stageIndex = 0;
  while (
    stageIndex < AFTER_PRAYER_STAGES.length - 1 &&
    stageCount >= AFTER_PRAYER_STAGES[stageIndex].target
  ) {
    stageCount -= AFTER_PRAYER_STAGES[stageIndex].target;
    stageIndex += 1;
  }
  return { stageIndex, stageCount, isComplete: count >= AFTER_PRAYER_TOTAL };
}

function addToPresetTotal(state: TasbihState, counterId: string, delta: number) {
  return state.counters.map((counter) =>
    counter.id === counterId
      ? { ...counter, totalCount: Math.max(0, counter.totalCount + delta) }
      : counter
  );
}

export function openAfterPrayerState(state: TasbihState): TasbihState {
  const count = state.afterPrayer?.count ?? 0;
  return {
    ...state,
    afterPrayer: { open: true, count: count < AFTER_PRAYER_TOTAL ? count : 0 },
  };
}

export function closeAfterPrayerState(state: TasbihState): TasbihState {
  if (!state.afterPrayer?.open) return state;
  return { ...state, afterPrayer: { ...state.afterPrayer, open: false } };
}

export function restartAfterPrayerState(state: TasbihState): TasbihState {
  return { ...state, afterPrayer: { open: true, count: 0 } };
}

export function incrementAfterPrayerState(
  state: TasbihState,
  todayKey: string
): { nextState: TasbihState; finishedStage: boolean } {
  const count = state.afterPrayer?.count ?? 0;
  if (count >= AFTER_PRAYER_TOTAL) {
    return { nextState: state, finishedStage: false };
  }
  const { stageIndex, stageCount } = getAfterPrayerProgress(count);
  const stage = AFTER_PRAYER_STAGES[stageIndex];
  return {
    nextState: {
      ...state,
      afterPrayer: { open: true, count: count + 1 },
      counters: addToPresetTotal(state, stage.counterId, 1),
      dailyHistory: {
        ...state.dailyHistory,
        [todayKey]: (state.dailyHistory[todayKey] ?? 0) + 1,
      },
    },
    finishedStage: stageCount + 1 === stage.target,
  };
}

export function decrementAfterPrayerState(
  state: TasbihState,
  todayKey: string
): TasbihState {
  const count = state.afterPrayer?.count ?? 0;
  if (count <= 0) return state;
  const { stageIndex } = getAfterPrayerProgress(count - 1);
  return {
    ...state,
    afterPrayer: { open: true, count: count - 1 },
    counters: addToPresetTotal(
      state,
      AFTER_PRAYER_STAGES[stageIndex].counterId,
      -1
    ),
    dailyHistory: removeFromHistory(state.dailyHistory, todayKey),
  };
}
