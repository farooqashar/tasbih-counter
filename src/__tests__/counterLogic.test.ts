import {
  addCustomCounter,
  createInitialState,
  decrementCounterState,
  deleteCustomCounter,
  getActiveCounter,
  getProgressInCycle,
  incrementCounterState,
  resetCounterState,
  sanitizeTarget,
  updateCounter,
} from '../utils/counterLogic';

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
});
