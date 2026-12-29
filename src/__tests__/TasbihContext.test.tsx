import { act, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { AppState } from 'react-native';
import { TasbihProvider, useTasbih } from '../context/TasbihContext';

async function renderTasbih() {
  const hook = await renderHook(useTasbih, { wrapper: TasbihProvider });
  await waitFor(() => expect(hook.result.current.isLoaded).toBe(true));
  return hook;
}

describe('TasbihProvider fast input', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('counts every synchronous tap and delivers feedback at each milestone', async () => {
    const { result } = await renderTasbih();

    await act(() => {
      for (let i = 0; i < 67; i += 1) result.current.increment();
    });

    expect(result.current.activeCounter.count).toBe(67);
    expect(result.current.todayCount).toBe(67);
    expect(result.current.lastMilestone).toMatchObject({ count: 66, target: 33 });
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(2);
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success
    );
    expect(jest.mocked(Haptics.impactAsync).mock.calls).toEqual(
      Array.from({ length: 65 }, () => [Haptics.ImpactFeedbackStyle.Light]).concat(
        [[Haptics.ImpactFeedbackStyle.Heavy], [Haptics.ImpactFeedbackStyle.Heavy]]
      )
    );
  });

  it('clears the milestone when undo returns to the target and applies mixed taps in order', async () => {
    const { result } = await renderTasbih();
    await act(() => {
      for (let i = 0; i < 34; i += 1) result.current.increment();
    });
    expect(result.current.lastMilestone).toMatchObject({ count: 33 });

    await act(() => result.current.decrement());
    expect(result.current.activeCounter.count).toBe(33);
    expect(result.current.lastMilestone).toBeNull();

    await act(() => {
      result.current.decrement();
      result.current.increment();
      result.current.increment();
    });
    expect(result.current.activeCounter.count).toBe(34);
    expect(result.current.lastMilestone).toMatchObject({ count: 33 });
  });

  it('coalesces writes and persists the latest state while tapping continues', async () => {
    const { result } = await renderTasbih();
    jest.useFakeTimers();

    await act(() => {
      jest.advanceTimersByTime(250);
      result.current.decrement();
      jest.advanceTimersByTime(250);
    });
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();

    await act(() => result.current.increment());
    await act(() => {
      jest.advanceTimersByTime(200);
      result.current.increment();
    });
    jest.advanceTimersByTime(49);
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
    const [, firstValue] = jest.mocked(AsyncStorage.setItem).mock.calls[0];
    expect(JSON.parse(firstValue).counters[0].count).toBe(2);

    await act(() => {
      jest.advanceTimersByTime(150);
      result.current.decrement();
      result.current.increment();
      result.current.increment();
    });
    await act(() => {
      jest.advanceTimersByTime(200);
      result.current.increment();
    });
    jest.advanceTimersByTime(49);
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(1);
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(2);
    const [, value] = jest.mocked(AsyncStorage.setItem).mock.calls[1];
    expect(JSON.parse(value)).toMatchObject({
      counters: expect.arrayContaining([{ ...result.current.activeCounter, count: 4 }]),
      dailyHistory: result.current.state.dailyHistory,
    });
    jest.advanceTimersByTime(250);
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(2);
  });

  it('leaves after-prayer mode when a counter is added, keeping the round', async () => {
    const { result } = await renderTasbih();
    await act(() => {
      result.current.openAfterPrayer();
      result.current.countAfterPrayer();
    });

    await act(() => result.current.addCounter({ name: '  ' }));
    expect(result.current.state.afterPrayer).toEqual({ open: true, count: 1 });

    await act(() => result.current.addCounter({ name: 'Astaghfirullah' }));
    expect(result.current.activeCounter.name).toBe('Astaghfirullah');
    expect(result.current.state.afterPrayer).toEqual({ open: false, count: 1 });
  });

  it('flushes immediately on inactive, background and unmount without duplicate writes', async () => {
    const addListener = jest.spyOn(AppState, 'addEventListener');
    const { result, unmount } = await renderTasbih();
    const onAppStateChange = addListener.mock.calls.find(([type]) => type === 'change')?.[1];
    if (!onAppStateChange) throw new Error('Missing AppState listener');
    jest.useFakeTimers();

    await act(() => {
      result.current.increment();
      onAppStateChange('inactive');
      onAppStateChange('background');
    });
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);

    await act(() => {
      result.current.increment();
      onAppStateChange('background');
    });
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(2);

    await act(() => result.current.increment());
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(2);
    await unmount();
    jest.advanceTimersByTime(250);
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(3);
    const counts = jest.mocked(AsyncStorage.setItem).mock.calls.map(
      ([, value]) => JSON.parse(value).counters[0].count
    );
    expect(counts).toEqual([1, 2, 3]);
  });
});
