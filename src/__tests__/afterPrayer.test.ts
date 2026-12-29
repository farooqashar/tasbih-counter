import {
  AFTER_PRAYER_TOTAL,
  decrementAfterPrayerState,
  getAfterPrayerProgress,
  incrementAfterPrayerState,
  openAfterPrayerState,
} from '../utils/afterPrayer';
import { createInitialState } from '../utils/counterLogic';
import { loadTasbihState, saveTasbihState } from '../storage/storage';

const DAY = '2026-03-01';

function tap(times: number, state = openAfterPrayerState(createInitialState())) {
  for (let i = 0; i < times; i += 1) {
    state = incrementAfterPrayerState(state, DAY).nextState;
  }
  return state;
}

describe('after-prayer tasbih', () => {
  it('advances through 33, 33 and 34', () => {
    expect(AFTER_PRAYER_TOTAL).toBe(100);
    expect(getAfterPrayerProgress(32)).toMatchObject({ stageIndex: 0, stageCount: 32 });
    expect(getAfterPrayerProgress(33)).toMatchObject({ stageIndex: 1, stageCount: 0 });
    expect(getAfterPrayerProgress(66)).toMatchObject({ stageIndex: 2, stageCount: 0 });
    expect(getAfterPrayerProgress(99)).toMatchObject({ stageCount: 33, isComplete: false });
    expect(getAfterPrayerProgress(100)).toEqual({
      stageIndex: 2,
      stageCount: 34,
      isComplete: true,
    });
  });

  it('records history and preset totals without touching free counts', () => {
    const state = tap(105);
    expect(state.afterPrayer?.count).toBe(100);
    expect(state.dailyHistory[DAY]).toBe(100);
    expect(state.counters.map((c) => c.totalCount)).toEqual([33, 33, 34]);
    expect(state.counters.map((c) => c.count)).toEqual([0, 0, 0]);
  });

  it('flags the tap that finishes each stage', () => {
    for (const [before, finished] of [[31, false], [32, true], [65, true], [99, true]] as const) {
      expect(incrementAfterPrayerState(tap(before), DAY).finishedStage).toBe(finished);
    }
  });

  it('undoes across a stage boundary and across midnight', () => {
    const state = decrementAfterPrayerState(tap(34), '2026-03-02');
    const again = decrementAfterPrayerState(state, '2026-03-02');
    expect(again.afterPrayer?.count).toBe(32);
    expect(again.counters.map((c) => c.totalCount)).toEqual([32, 0, 0]);
    expect(again.dailyHistory).toEqual({ [DAY]: 32 });
  });

  it('resumes a partial round, starts over after a completed one, and persists', async () => {
    expect(openAfterPrayerState(tap(40)).afterPrayer?.count).toBe(40);
    expect(openAfterPrayerState(tap(100)).afterPrayer?.count).toBe(0);
    await saveTasbihState(tap(40));
    expect((await loadTasbihState()).afterPrayer).toEqual({ open: true, count: 40 });
  });
});
