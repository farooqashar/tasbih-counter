import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  waitFor,
} from '@testing-library/react-native';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import App from '../../App';
import { TasbihProvider, useTasbih } from '../context/TasbihContext';
import { saveTasbihState } from '../storage/storage';
import { DARK_THEME } from '../theme/theme';
import {
  addCustomCounter,
  createInitialState,
  incrementCounterState,
} from '../utils/counterLogic';

describe('Tasbih App integration', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it('counts taps on the main canvas and triggers haptics', async () => {
    const { getByTestId } = await render(<App />);

    await waitFor(() => {
      expect(getByTestId('counter-value').props.children).toBe(0);
    });

    await fireEvent.press(getByTestId('tap-anywhere-area'));
    await fireEvent.press(getByTestId('tap-anywhere-area'));

    expect(getByTestId('counter-value').props.children).toBe(2);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(
      Haptics.ImpactFeedbackStyle.Light
    );

    await fireEvent.press(getByTestId('undo-button'));
    expect(getByTestId('counter-value').props.children).toBe(1);
  });

  it('navigates across Counter, Counters, and Settings tabs and adds a custom counter', async () => {
    const { getByTestId, getByText } = await render(<App />);

    await waitFor(() => {
      expect(getByTestId('tab-counters')).toBeTruthy();
    });

    // Switch to Counters tab
    await fireEvent.press(getByTestId('tab-counters'));
    expect(getByText('SubhanAllah')).toBeTruthy();
    expect(getByText('Alhamdulillah')).toBeTruthy();
    expect(getByText('Allahu Akbar')).toBeTruthy();

    // Add a custom counter
    await fireEvent.press(getByTestId('add-counter-button'));
    await fireEvent.changeText(
      getByTestId('counter-name-input'),
      'Astaghfirullah'
    );
    await fireEvent.press(getByTestId('save-counter-button'));
    expect(getByText('Astaghfirullah')).toBeTruthy();

    // Switch to Settings tab and toggle target to 99 + dark mode
    await fireEvent.press(getByTestId('tab-settings'));
    await fireEvent.press(getByTestId('settings-target-99'));
    await fireEvent.press(getByTestId('theme-dark'));

    // Back to Counter tab and verify target updated
    await fireEvent.press(getByTestId('tab-counter'));
    expect(getByText('Target 99')).toBeTruthy();
  });

  it('uses a dark keyboard and accent cursor on inputs in dark mode', async () => {
    const { getByTestId } = await render(<App />);

    await waitFor(() => {
      expect(getByTestId('tab-settings')).toBeTruthy();
    });

    await fireEvent.press(getByTestId('tab-settings'));
    await fireEvent.press(getByTestId('theme-dark'));

    const expected = {
      keyboardAppearance: 'dark',
      selectionColor: DARK_THEME.primaryAccent,
    };
    expect(getByTestId('settings-custom-target').props).toMatchObject(expected);

    await fireEvent.press(getByTestId('tab-counters'));
    await fireEvent.press(getByTestId('add-counter-button'));
    expect(getByTestId('counter-name-input').props).toMatchObject(expected);
    expect(getByTestId('counter-target-input').props).toMatchObject(expected);
  });

  it('cycles back to the active counter’s custom target across tabs without losing taps', async () => {
    let state = addCustomCounter(createInitialState(), {
      name: 'Evening',
      target: 1000,
    });
    for (let tap = 0; tap < 5; tap++) {
      state = incrementCounterState(state, '2026-12-29').nextState;
    }
    await saveTasbihState(state);
    const { getByTestId, getByText } = await render(<App />);
    await waitFor(() => expect(getByText('Target 1000')).toBeTruthy());

    await fireEvent.press(getByTestId('quick-target-pill'));
    expect(getByText('Target 33')).toBeTruthy();
    await fireEvent.press(getByTestId('tab-counters'));
    await fireEvent.press(getByTestId('tab-counter'));

    for (const target of [99, 100, 1000]) {
      await fireEvent.press(getByTestId('quick-target-pill'));
      expect(getByText(`Target ${target}`)).toBeTruthy();
    }
    expect(getByTestId('counter-value').props.children).toBe(5);
  });

  it('applies the existing custom default to the active counter and rejects invalid submissions', async () => {
    await saveTasbihState(
      incrementCounterState(createInitialState(), '2026-12-29').nextState
    );
    const { getByTestId, getByText, queryByText } = await render(<App />);
    const targetError = 'Enter a whole number from 1 to 9999.';
    const customTarget = () => getByTestId('settings-custom-target');
    const submitTarget = async (target: string) => {
      await fireEvent.changeText(customTarget(), target);
      await fireEvent(customTarget(), 'submitEditing');
    };

    await waitFor(() => expect(getByTestId('tab-settings')).toBeTruthy());
    await fireEvent.press(getByTestId('tab-settings'));
    await submitTarget('1000');
    expect(getByText('Strong haptic at each target (SubhanAllah: 1000)')).toBeTruthy();
    await fireEvent.press(getByTestId('tab-counter'));
    await fireEvent.press(getByTestId('quick-target-pill'));
    expect(getByText('Target 33')).toBeTruthy();
    await fireEvent.press(getByTestId('tab-settings'));
    expect(customTarget().props.value).toBe('1000');
    await fireEvent(customTarget(), 'submitEditing');

    const activeLabel = 'Strong haptic at each target (SubhanAllah: 1000)';
    expect(getByText(activeLabel)).toBeTruthy();
    for (const invalid of ['', '0', '-5', '100abc', '10000']) {
      await submitTarget(invalid);
      expect(getByText(targetError)).toBeTruthy();
      expect(getByText(activeLabel)).toBeTruthy();
    }
    await fireEvent.press(getByTestId('tab-counter'));
    expect(getByText('Target 1000')).toBeTruthy();
    expect(getByTestId('counter-value').props.children).toBe(1);
    await fireEvent.press(getByTestId('tab-settings'));
    expect(customTarget().props.value).toBe('1000');
    expect(queryByText(targetError)).toBeNull();
  });

  it('clears an invalid custom target entry on Reset All', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { getByTestId, queryByText } = await render(<App />);
    const targetError = 'Enter a whole number from 1 to 9999.';
    const customTarget = () => getByTestId('settings-custom-target');

    await waitFor(() => expect(getByTestId('tab-settings')).toBeTruthy());
    await fireEvent.press(getByTestId('tab-settings'));
    await fireEvent.changeText(customTarget(), '0');
    await fireEvent(customTarget(), 'submitEditing');
    expect(queryByText(targetError)).toBeTruthy();

    await fireEvent.press(getByTestId('reset-all-data-button'));
    const confirm = alert.mock.calls[0][2]?.find((b) => b.text === 'Reset All');
    await act(async () => {
      confirm?.onPress?.();
    });

    expect(customTarget().props.value).toBe('');
    expect(queryByText(targetError)).toBeNull();
    alert.mockRestore();
  });

  it('guides through after-prayer 33/33/34 and leaves free counting as it was', async () => {
    const { getByTestId, getByText, queryByTestId } = await render(<App />);
    await waitFor(() => expect(getByTestId('tap-anywhere-area')).toBeTruthy());
    const tap = async (times: number) => {
      for (let i = 0; i < times; i += 1) {
        await fireEvent.press(getByTestId('after-prayer-tap-area'));
      }
    };
    const status = () => getByTestId('after-prayer-status');

    await fireEvent.press(getByTestId('tap-anywhere-area'));
    await fireEvent.press(getByTestId('after-prayer-open'));
    await tap(33);
    expect(status()).toHaveTextContent('SubhanAllah done · now Alhamdulillah');
    expect(getByTestId('counter-value').props.children).toBe(0);
    await tap(33);
    expect(status()).toHaveTextContent('Alhamdulillah done · now Allahu Akbar');
    await tap(34);
    expect(status()).toHaveTextContent('Complete · 100');
    expect(getByTestId('counter-value').props.children).toBe(100);

    await fireEvent.press(getByTestId('after-prayer-restart'));
    expect(getByTestId('counter-value').props.children).toBe(0);
    await fireEvent.press(getByTestId('after-prayer-exit'));
    expect(queryByTestId('after-prayer-tap-area')).toBeNull();
    expect(getByTestId('counter-value').props.children).toBe(1);
    expect(getByText('Today').parent).toHaveTextContent(/101/);
  });

  it('rejects invalid targets when creating and editing a counter', async () => {
    const { getByLabelText, getByTestId, getByText, queryByText } = await render(<App />);
    const targetError = 'Enter a whole number from 1 to 9999.';

    await waitFor(() => {
      expect(getByTestId('tab-counters')).toBeTruthy();
    });
    await fireEvent.press(getByTestId('tab-counters'));
    await fireEvent.press(getByTestId('add-counter-button'));
    await fireEvent.changeText(getByTestId('counter-name-input'), 'Custom dhikr');

    const submitTarget = async (target: string) => {
      await fireEvent.changeText(getByTestId('counter-target-input'), target);
      await fireEvent.press(getByTestId('save-counter-button'));
    };

    for (const invalid of ['', '0', '-5', '100abc', '10000']) {
      await submitTarget(invalid);
      expect(getByText(targetError)).toBeTruthy();
      expect(queryByText('Custom dhikr')).toBeNull();
    }

    await submitTarget('100');
    expect(queryByText(targetError)).toBeNull();
    expect(getByText('0/100')).toBeTruthy();
    await fireEvent.press(getByLabelText('Edit Custom dhikr'));

    for (const invalid of ['', '0', '-5', '100abc', '10000']) {
      await submitTarget(invalid);
      expect(getByText(targetError)).toBeTruthy();
      expect(getByTestId('counter-target-input').props.value).toBe(invalid);
    }

    await fireEvent.press(getByText('Cancel'));
    expect(getByText('0/100')).toBeTruthy();
    await fireEvent.press(getByLabelText('Edit Custom dhikr'));
    await submitTarget('1000');
    expect(queryByText(targetError)).toBeNull();
    expect(getByText('0/1000')).toBeTruthy();
  });
});

describe('foreground midnight rollover', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ now: new Date(2026, 11, 29, 23, 59, 55) });
    await saveTasbihState(
      incrementCounterState(createInitialState(), '2026-12-29').nextState
    );
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  async function advanceClock(ms: number) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });
  }

  it('updates the local day and Today count at midnight and schedules the next rollover', async () => {
    const { result } = await renderHook(useTasbih, { wrapper: TasbihProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current).toMatchObject({ todayKey: '2026-12-29', todayCount: 1 });

    await advanceClock(10_000);
    expect(result.current).toMatchObject({
      todayKey: '2026-12-30',
      todayCount: 0,
      streak: 1,
      allTimeCount: 1,
    });

    await advanceClock(24 * 60 * 60 * 1000);
    expect(result.current).toMatchObject({
      todayKey: '2026-12-31',
      todayCount: 0,
      streak: 0,
      allTimeCount: 1,
    });
  });

  it('labels history bars with their daily counts and leaves empty days blank', async () => {
    const state = createInitialState();
    await saveTasbihState({
      ...state,
      dailyHistory: { '2026-12-27': 1280, '2026-12-29': 33 },
    });
    const { getByTestId, queryByTestId } = await render(<App />);
    await waitFor(() => expect(getByTestId('tab-counters')).toBeTruthy());
    await fireEvent.press(getByTestId('tab-counters'));

    expect(getByTestId('history-count-2026-12-27')).toHaveTextContent('1.2k');
    expect(getByTestId('history-count-2026-12-29')).toHaveTextContent('33');
    expect(queryByTestId('history-count-2026-12-28')).toBeNull();
  });

  it('moves the Today marker and summary on the already-open history chart', async () => {
    const { getByTestId, getByText, getAllByText } = await render(<App />);
    await waitFor(() => expect(getByTestId('tab-counters')).toBeTruthy());
    await fireEvent.press(getByTestId('tab-counters'));
    const weekdays = /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/;
    expect(getAllByText(weekdays)[6]).toHaveTextContent('Tue');
    expect(getByText('Tue')).toHaveStyle({ fontWeight: '600' });
    expect(getByText('Today').parent).toHaveTextContent(/1\s*Today/);

    await advanceClock(10_000);

    expect(getAllByText(weekdays)[6]).toHaveTextContent('Wed');
    expect(getByText('Wed')).toHaveStyle({ fontWeight: '600' });
    expect(getByText('Tue')).toHaveStyle({ fontWeight: '400' });
    expect(getByText('Today').parent).toHaveTextContent(/0\s*Today/);
  });
});
