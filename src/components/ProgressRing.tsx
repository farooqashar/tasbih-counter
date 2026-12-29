import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import type { AppTheme } from '../theme/theme';
import { getProgressInCycle } from '../utils/counterLogic';

interface ProgressRingProps {
  count: number;
  target: number;
  theme: AppTheme;
  size?: number;
  strokeWidth?: number;
}

const TICK_COUNT = 33;

export const ProgressRing: React.FC<ProgressRingProps> = ({
  count,
  target,
  theme,
  size = 276,
  strokeWidth = 10,
}) => {
  const { cycleCount, completedCycles, progress, isCycleComplete } =
    getProgressInCycle(count, target);

  const center = size / 2;
  const radius = (size - strokeWidth * 2 - 22) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const strokeDashoffset = circumference * (1 - clampedProgress);
  const outerTickRadius = size / 2 - 4;
  const innerTickRadius = size / 2 - 10;

  const ringColor = isCycleComplete ? theme.gold : theme.primaryAccent;

  const ticks = [];
  for (let i = 0; i < TICK_COUNT; i += 1) {
    const angle = (i / TICK_COUNT) * 2 * Math.PI - Math.PI / 2;
    const x1 = center + innerTickRadius * Math.cos(angle);
    const y1 = center + innerTickRadius * Math.sin(angle);
    const x2 = center + outerTickRadius * Math.cos(angle);
    const y2 = center + outerTickRadius * Math.sin(angle);
    const tickRatio = (i + 1) / TICK_COUNT;
    const isLit = clampedProgress > 0 && tickRatio <= clampedProgress + 0.001;
    ticks.push(
      <Line
        key={i}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={isLit ? ringColor : theme.surfaceBorder}
        strokeWidth={i % 11 === 0 ? 2 : 1.25}
        strokeLinecap="round"
      />
    );
  }

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {/* Subtle outer bead ticks */}
        {ticks}

        {/* Dial face */}
        <Circle
          cx={center}
          cy={center}
          r={radius - strokeWidth / 2 - 2}
          fill={theme.dialFace}
          stroke={theme.surfaceBorder}
          strokeWidth={1}
        />

        {/* Background track */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={theme.dialTrack}
          strokeWidth={strokeWidth}
        />

        {/* Active progress arc */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          rotation={-90}
          origin={`${center}, ${center}`}
        />
      </Svg>

      <View style={styles.centerContent} pointerEvents="none">
        <Text
          testID="counter-value"
          style={[styles.countText, { color: theme.textPrimary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {count}
        </Text>
        <Text style={[styles.targetText, { color: theme.textSecondary }]}>
          {cycleCount} / {target}
        </Text>
        {completedCycles > 0 && (
          <View
            style={[
              styles.cycleBadge,
              {
                backgroundColor: isCycleComplete
                  ? theme.goldSoft
                  : theme.primaryAccentSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.cycleBadgeText,
                {
                  color: isCycleComplete ? theme.gold : theme.primaryAccent,
                },
              ]}
            >
              {completedCycles === 1
                ? '1 round complete'
                : `${completedCycles} rounds complete`}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  countText: {
    fontSize: 74,
    fontWeight: '300',
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  targetText: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  cycleBadge: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  cycleBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
