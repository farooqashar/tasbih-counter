import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../../App';
import { DARK_THEME, LIGHT_THEME } from '../theme/theme';

describe('Settings switch colors', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it.each([
    ['dark', DARK_THEME],
    ['light', LIGHT_THEME],
  ])('uses the %s palette for on and off states', async (mode, theme) => {
    const { getByTestId } = await render(<App />);

    await waitFor(() => {
      expect(getByTestId('tab-settings')).toBeTruthy();
    });
    await fireEvent.press(getByTestId('tab-settings'));
    await fireEvent.press(getByTestId(`theme-${mode}`));

    // Sound is off and vibration is on by default.
    const off = getByTestId('switch-sound').props;
    const on = getByTestId('switch-haptics').props;

    expect(off.thumbTintColor).toBe(theme.switchThumbOff);
    expect(on.thumbTintColor).toBe(theme.switchThumbOn);
    expect(on.onTintColor).toBe(theme.primaryAccent);
    expect(off.tintColor).toBe(theme.switchTrackOff);
  });
});
