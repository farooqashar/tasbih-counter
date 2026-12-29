import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearTasbihState,
  loadTasbihState,
  saveTasbihState,
  STORAGE_KEY,
} from '../storage/storage';
import {
  addCustomCounter,
  createInitialState,
  cycleActiveTargetState,
  getActiveCounter,
  incrementCounterState,
} from '../utils/counterLogic';

describe('storage persistence', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns default initial state when storage is empty', async () => {
    const state = await loadTasbihState();
    expect(state.counters).toHaveLength(3);
    expect(state.settings.defaultTarget).toBe(33);
  });

  it('saves and reloads state cleanly', async () => {
    const initial = createInitialState();
    const { nextState } = incrementCounterState(initial, '2026-12-29');
    nextState.settings.themeMode = 'dark';
    nextState.settings.soundEnabled = true;

    await saveTasbihState(nextState);
    const reloaded = await loadTasbihState();

    expect(reloaded.counters[0].count).toBe(1);
    expect(reloaded.dailyHistory['2026-12-29']).toBe(1);
    expect(reloaded.settings.themeMode).toBe('dark');
    expect(reloaded.settings.soundEnabled).toBe(true);
  });

  it('falls back safely on corrupted JSON', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, '{not-valid-json');
    const state = await loadTasbihState();
    expect(state.counters).toHaveLength(3);
  });

  it('retains the active counter’s remembered custom target after reloading', async () => {
    let state = addCustomCounter(createInitialState(), {
      name: 'Evening',
      target: 1000,
    });
    state = cycleActiveTargetState(state);
    expect(getActiveCounter(state).target).toBe(33);
    await saveTasbihState(state);
    state = await loadTasbihState();

    for (const target of [99, 100, 1000]) {
      state = cycleActiveTargetState(state);
      expect(getActiveCounter(state).target).toBe(target);
    }
    state = { ...state, activeCounterId: state.counters[0].id };
    for (const target of [99, 100, 33]) {
      state = cycleActiveTargetState(state);
      expect(getActiveCounter(state).target).toBe(target);
    }
  });

  it('clears persisted state', async () => {
    await saveTasbihState(createInitialState());
    await clearTasbihState();
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    expect(raw).toBeNull();
  });
});
