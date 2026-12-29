import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import App from '../../App';
import { DARK_THEME } from '../theme/theme';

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
});
