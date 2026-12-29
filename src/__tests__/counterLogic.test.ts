import {
  addCustomCounter,
  createInitialState,
  decrementCounterState,
  deleteCustomCounter,
  formatCompactCount,
  getActiveCounter,
  getProgressInCycle,
  incrementCounterState,
  resetCounterState,
  sanitizeTarget,
  updateCounter,
} from '../utils/counterLogic';
import { getAllTimeHistoryCount } from '../utils/date';

describe('counterLogic', () => {
  it('creates initial state with three presets at target 33', () => {
    const state = createInitialState();
    expect(state.counters.map((c) => c.name)).toEqual([
      'SubhanAllah',
      'Alhamdulillah',
      'Allahu Akbar',
    ]);
    expect(state.counters.every((c) => c.target === 33 && c.isPreset)).toBe(true);
    expect(state.activeCounterId).toBe(state.counters[0].id);
  });

  it('increments count, updates daily history, and flags target milestones at 33 and 99', () => {
    let state = createInitialState();
    let reachedAt33 = false;
    let reachedAt99 = false;

    for (let i = 1; i <= 99; i += 1) {
      const res = incrementCounterState(state, '2026-12-29');
      state = res.nextState;
      if (i === 33) reachedAt33 = res.reachedTarget;
      if (i === 99) reachedAt99 = res.reachedTarget;
    }

    expect(reachedAt33).toBe(true);
    expect(reachedAt99).toBe(true);
    expect(getActiveCounter(state).count).toBe(99);
    expect(getActiveCounter(state).totalCount).toBe(99);
    expect(state.dailyHistory['2026-12-29']).toBe(99);
  });

  it('computes cycle progress cleanly across multiple rounds', () => {
    expect(getProgressInCycle(0, 33)).toEqual({
      cycleCount: 0,
      completedCycles: 0,
      progress: 0,
      isCycleComplete: false,
    });
    expect(getProgressInCycle(33, 33)).toEqual({
      cycleCount: 33,
      completedCycles: 1,
      progress: 1,
      isCycleComplete: true,
    });
    expect(getProgressInCycle(34, 33)).toEqual({
      cycleCount: 1,
      completedCycles: 1,
      progress: 1 / 33,
      isCycleComplete: false,
    });
  });

  it('decrements and resets without going negative or erasing history on reset', () => {
    let state = createInitialState();
    state = incrementCounterState(state, '2026-12-29').nextState;
    state = incrementCounterState(state, '2026-12-29').nextState;
    state = decrementCounterState(state, '2026-12-29');
    expect(getActiveCounter(state).count).toBe(1);
    expect(state.dailyHistory['2026-12-29']).toBe(1);

    state = resetCounterState(state);
    expect(getActiveCounter(state).count).toBe(0);
    expect(state.dailyHistory['2026-12-29']).toBe(1);
  });

  it.each([undefined, 0])(
    'undoes the most recent eligible day when today has %s taps',
    (todayCount) => {
      const today = '2026-12-30';
      const yesterday = '2026-12-29';
      const olderDay = '2026-12-28';
      const futureDay = '2026-12-31';
      let state = createInitialState();
      for (const date of [yesterday, futureDay, olderDay, yesterday]) {
        state = incrementCounterState(state, date).nextState;
      }
      if (todayCount !== undefined) {
        state = { ...state, dailyHistory: { ...state.dailyHistory, [today]: todayCount } };
      }

      const afterUndo = decrementCounterState(state, today);
      expect(getActiveCounter(afterUndo)).toMatchObject({ count: 3, totalCount: 3 });
      expect(afterUndo.dailyHistory).toEqual({ ...state.dailyHistory, [yesterday]: 1 });
      expect(getAllTimeHistoryCount(afterUndo.dailyHistory)).toBe(3);

      const afterSecondUndo = decrementCounterState(afterUndo, today);
      expect(getActiveCounter(afterSecondUndo)).toMatchObject({ count: 2, totalCount: 2 });
      expect(afterSecondUndo.dailyHistory).not.toHaveProperty(yesterday);
      expect(afterSecondUndo.dailyHistory[olderDay]).toBe(1);
      expect(afterSecondUndo.dailyHistory[futureDay]).toBe(1);
      expect(getAllTimeHistoryCount(afterSecondUndo.dailyHistory)).toBe(2);
    }
  );

  it('undoes today first when today and yesterday both have taps', () => {
    const yesterday = '2026-12-29';
    const today = '2026-12-30';
    let state = createInitialState();
    for (const date of [today, today, yesterday]) {
      state = incrementCounterState(state, date).nextState;
    }

    const afterUndo = decrementCounterState(state, today);
    expect(afterUndo.dailyHistory).toEqual({ [yesterday]: 1, [today]: 1 });
    expect(getActiveCounter(afterUndo)).toMatchObject({ count: 2, totalCount: 2 });

    const afterSecondUndo = decrementCounterState(afterUndo, today);
    expect(afterSecondUndo.dailyHistory).toEqual({ [yesterday]: 1 });
    expect(getActiveCounter(afterSecondUndo)).toMatchObject({ count: 1, totalCount: 1 });
    expect(getAllTimeHistoryCount(afterSecondUndo.dailyHistory)).toBe(1);
  });

  it('leaves future history untouched when there is no eligible day', () => {
    const state = incrementCounterState(createInitialState(), '2026-12-31').nextState;

    const afterUndo = decrementCounterState(state, '2026-12-30');

    expect(getActiveCounter(afterUndo)).toMatchObject({ count: 0, totalCount: 0 });
    expect(afterUndo.dailyHistory).toEqual({ '2026-12-31': 1 });
  });

  it('adds, edits, and deletes custom counters while protecting presets', () => {
    let state = createInitialState();
    state = addCustomCounter(
      state,
      { name: 'Astaghfirullah', arabic: 'أَسْتَغْفِرُ اللَّهَ', target: 100 },
      'custom-1'
    );
    expect(state.counters).toHaveLength(4);
    expect(state.activeCounterId).toBe('custom-1');

    state = updateCounter(state, 'custom-1', { target: 99 });
    expect(getActiveCounter(state).target).toBe(99);

    // Preset cannot be deleted
    const afterPresetDelete = deleteCustomCounter(state, 'preset-subhanallah');
    expect(afterPresetDelete.counters).toHaveLength(4);

    // Custom counter can be deleted and falls back to first preset
    state = deleteCustomCounter(state, 'custom-1');
    expect(state.counters).toHaveLength(3);
    expect(state.activeCounterId).toBe('preset-subhanallah');
  });

  it('sanitizes invalid targets safely', () => {
    expect(sanitizeTarget(0)).toBe(1);
    expect(sanitizeTarget(-5)).toBe(1);
    expect(sanitizeTarget(99999)).toBe(9999);
    expect(sanitizeTarget(Number.NaN)).toBe(33);
  });

  it('formats history counts compactly without overstating them', () => {
    const cases: [number, string][] = [
      [1, '1'],
      [999, '999'],
      [1000, '1k'],
      [1280, '1.2k'],
      [1999, '1.9k'],
      [12345, '12k'],
      [999999, '999k'],
      [1000000, '1M'],
      [2560000, '2.5M'],
    ];
    for (const [count, label] of cases) {
      expect(formatCompactCount(count)).toBe(label);
    }
  });
});
