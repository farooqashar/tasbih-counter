import React from 'react';
import { Animated } from 'react-native';
import { render } from '@testing-library/react-native';
import { getRingSize, ProgressRing } from '../components/ProgressRing';
import { DARK_THEME } from '../theme/theme';

const ring = (count: number, target = 33) => (
  <ProgressRing count={count} target={target} theme={DARK_THEME} />
);

describe('ProgressRing animation', () => {
  let timing: jest.SpyInstance;
  let setValue: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    timing = jest.spyOn(Animated, 'timing');
    setValue = jest.spyOn(Animated.Value.prototype, 'setValue');
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it.each([
    ['a tap', 4, 5, 33],
    ['an undo', 5, 4, 33],
    ['completing a cycle', 32, 33, 33],
  ])('animates %s', async (_name, from, to, target) => {
    const { rerender } = await render(ring(from, target));
    timing.mockClear();

    await rerender(ring(to, target));

    expect(timing).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        toValue: (to % target || target) / target,
        useNativeDriver: false,
      })
    );
  });

  it.each([
    ['a reset', 20, 0, 0],
    ['wrapping into the next cycle', 33, 34, 1 / 33],
    ['undoing back across a cycle', 34, 33, 1],
  ])('snaps on %s', async (_name, from, to, progress) => {
    const { rerender } = await render(ring(from));
    timing.mockClear();
    setValue.mockClear();

    await rerender(ring(to));

    expect(timing).not.toHaveBeenCalled();
    expect(setValue).toHaveBeenCalledWith(progress);
  });
});

describe('getRingSize', () => {
  it.each([
    ['tiny phone', 320, 568, 220],
    ['iPhone SE', 375, 667, 233],
    ['iPhone 14', 390, 844, 281],
    ['iPhone Pro Max', 430, 932, 310],
    ['iPad', 768, 1024, 310],
  ])('sizes the ring for %s', (_name, width, height, expected) => {
    expect(getRingSize(width, height)).toBe(expected);
  });
});
