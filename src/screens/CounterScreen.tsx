import React, { useEffect, useRef } from 'react';
import {
  Alert,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  activateKeepAwakeAsync,
  deactivateKeepAwake,
} from 'expo-keep-awake';
import { useTasbih } from '../context/TasbihContext';
import { getRingSize, ProgressRing } from '../components/ProgressRing';
import { AfterPrayerView } from './AfterPrayerView';

interface CounterScreenProps {
  isActive: boolean;
  onOpenCounters: () => void;
}

const KEEP_AWAKE_TAG = 'tasbih-counter-screen';

export const CounterScreen: React.FC<CounterScreenProps> = ({
  isActive,
  onOpenCounters,
}) => {
  const {
    activeCounter,
    theme,
    todayCount,
    streak,
    lastMilestone,
    state,
    increment,
    decrement,
    resetActive,
    cycleActiveTarget,
    openAfterPrayer,
  } = useTasbih();

  const { width, height } = useWindowDimensions();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isActive && state.settings.keepAwake && Platform.OS !== 'web') {
      activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    } else if (Platform.OS !== 'web') {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    }
    return () => {
      if (Platform.OS !== 'web') {
        deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
      }
    };
  }, [isActive, state.settings.keepAwake]);

  const handleTap = () => {
    increment();
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.965,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleReset = () => {
    if (activeCounter.count === 0) return;
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined' && typeof window.confirm === 'function'
          ? window.confirm(
              `Reset ${activeCounter.name} from ${activeCounter.count} back to 0?`
            )
          : true;
      if (confirmed) {
        resetActive();
      }
      return;
    }
    Alert.alert(
      'Reset Counter',
      `Reset ${activeCounter.name} from ${activeCounter.count} back to 0? Your daily history and streak are kept.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: resetActive },
      ]
    );
  };

  const showMilestoneBanner =
    lastMilestone !== null &&
    activeCounter.count > 0 &&
    activeCounter.count % activeCounter.target === 0;

  if (state.afterPrayer?.open) {
    return <AfterPrayerView />;
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          testID="active-counter-pill"
          onPress={onOpenCounters}
          style={[
            styles.counterPill,
            {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
            },
          ]}
        >
          <View style={styles.counterPillTextWrap}>
            <Text
              style={[styles.counterName, { color: theme.textPrimary }]}
              numberOfLines={1}
            >
              {activeCounter.name}
            </Text>
            {activeCounter.arabic ? (
              <Text
                style={[styles.arabicSubtitle, { color: theme.gold }]}
                numberOfLines={1}
              >
                {activeCounter.arabic}
              </Text>
            ) : null}
          </View>
          <Ionicons
            name="chevron-down"
            size={16}
            color={theme.textSecondary}
          />
        </Pressable>

        <Pressable
          testID="quick-target-pill"
          onPress={cycleActiveTarget}
          accessibilityLabel={`Target ${activeCounter.target}, tap to cycle targets`}
          style={[
            styles.targetPill,
            {
              backgroundColor: theme.primaryAccentSoft,
              borderColor: theme.surfaceBorder,
            },
          ]}
        >
          <Text
            style={[styles.targetPillText, { color: theme.primaryAccent }]}
          >
            Target {activeCounter.target}
          </Text>
        </Pressable>
      </View>

      {/* Tap Anywhere Canvas */}
      <Pressable
        testID="tap-anywhere-area"
        accessibilityRole="button"
        accessibilityLabel={`Count ${activeCounter.name}, currently ${activeCounter.count} of ${activeCounter.target}`}
        onPress={handleTap}
        style={styles.tapCanvas}
      >
        <View style={styles.milestoneSlot}>
          {showMilestoneBanner ? (
            <View
              testID="milestone-banner"
              style={[
                styles.milestoneBadge,
                {
                  backgroundColor: theme.goldSoft,
                  borderColor: theme.gold,
                },
              ]}
            >
              <Ionicons name="sparkles" size={14} color={theme.gold} />
              <Text style={[styles.milestoneText, { color: theme.gold }]}>
                Target reached · {activeCounter.count}
              </Text>
            </View>
          ) : (
            <Text style={[styles.tapHint, { color: theme.textSecondary }]}>
              Tap anywhere to count
            </Text>
          )}
        </View>

        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <ProgressRing
            count={activeCounter.count}
            target={activeCounter.target}
            theme={theme}
            size={getRingSize(width, height)}
          />
        </Animated.View>

        <View style={styles.metaRow}>
          <View
            style={[
              styles.metaChip,
              {
                backgroundColor: theme.surface,
                borderColor: theme.surfaceBorder,
              },
            ]}
          >
            <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>
              Today
            </Text>
            <Text style={[styles.metaValue, { color: theme.textPrimary }]}>
              {todayCount}
            </Text>
          </View>
          <View
            style={[
              styles.metaChip,
              {
                backgroundColor: theme.surface,
                borderColor: theme.surfaceBorder,
              },
            ]}
          >
            <Ionicons
              name="flame-outline"
              size={14}
              color={streak > 0 ? theme.gold : theme.textSecondary}
            />
            <Text style={[styles.metaValue, { color: theme.textPrimary }]}>
              {streak} {streak === 1 ? 'day' : 'days'}
            </Text>
          </View>
        </View>
      </Pressable>

      <Pressable
        testID="after-prayer-open"
        accessibilityRole="button"
        onPress={openAfterPrayer}
        style={[
          styles.afterPrayerButton,
          {
            backgroundColor: theme.surface,
            borderColor: theme.surfaceBorder,
          },
        ]}
      >
        <Ionicons
          name="moon-outline"
          size={16}
          color={theme.primaryAccent}
        />
        <Text
          style={[styles.afterPrayerLabel, { color: theme.primaryAccent }]}
        >
          After Prayer · 33/33/34
        </Text>
      </Pressable>

      {/* Bottom Controls */}
      <View style={styles.controlsRow}>
        <Pressable
          testID="undo-button"
          onPress={decrement}
          disabled={activeCounter.count === 0}
          style={[
            styles.controlButton,
            {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              opacity: activeCounter.count === 0 ? 0.45 : 1,
            },
          ]}
        >
          <Ionicons
            name="remove-outline"
            size={20}
            color={theme.textPrimary}
          />
          <Text style={[styles.controlLabel, { color: theme.textPrimary }]}>
            Undo
          </Text>
        </Pressable>

        <Pressable
          testID="reset-button"
          onPress={handleReset}
          disabled={activeCounter.count === 0}
          style={[
            styles.controlButton,
            {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              opacity: activeCounter.count === 0 ? 0.45 : 1,
            },
          ]}
        >
          <Ionicons
            name="refresh-outline"
            size={18}
            color={theme.textPrimary}
          />
          <Text style={[styles.controlLabel, { color: theme.textPrimary }]}>
            Reset
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  counterPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  counterPillTextWrap: {
    flex: 1,
    marginRight: 8,
  },
  counterName: {
    fontSize: 16,
    fontWeight: '600',
  },
  arabicSubtitle: {
    fontSize: 14,
    marginTop: 1,
    alignSelf: 'flex-start',
  },
  targetPill: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  targetPillText: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  tapCanvas: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  milestoneSlot: {
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tapHint: {
    fontSize: 13,
    letterSpacing: 0.3,
  },
  milestoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  milestoneText: {
    fontSize: 13,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  metaLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  afterPrayerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  afterPrayerLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  controlButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  controlLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
});
