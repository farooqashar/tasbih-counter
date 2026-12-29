import React from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTasbih } from '../context/TasbihContext';
import { getRingSize, ProgressRing } from '../components/ProgressRing';
import {
  AFTER_PRAYER_STAGES,
  AFTER_PRAYER_TOTAL,
  getAfterPrayerProgress,
} from '../utils/afterPrayer';

export const AfterPrayerView: React.FC = () => {
  const {
    state,
    theme,
    todayCount,
    countAfterPrayer,
    undoAfterPrayer,
    restartAfterPrayer,
    exitAfterPrayer,
  } = useTasbih();
  const { width, height } = useWindowDimensions();

  const count = state.afterPrayer?.count ?? 0;
  const { stageIndex, stageCount, isComplete } = getAfterPrayerProgress(count);
  const stage = AFTER_PRAYER_STAGES[stageIndex];
  const justAdvanced = stageIndex > 0 && stageCount === 0;

  const handleRestart = () => {
    if (isComplete) {
      restartAfterPrayer();
      return;
    }
    const message = `Start again from SubhanAllah? Your ${count} counts stay in your daily history.`;
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined' && typeof window.confirm === 'function'
          ? window.confirm(message)
          : true;
      if (confirmed) {
        restartAfterPrayer();
      }
      return;
    }
    Alert.alert('Restart', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restart', style: 'destructive', onPress: restartAfterPrayer },
    ]);
  };

  const card = {
    backgroundColor: theme.surface,
    borderColor: theme.surfaceBorder,
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          After Prayer
        </Text>
        <Pressable
          testID="after-prayer-exit"
          accessibilityRole="button"
          onPress={exitAfterPrayer}
          style={[styles.exitButton, card]}
        >
          <Ionicons name="close" size={16} color={theme.textPrimary} />
          <Text style={[styles.exitLabel, { color: theme.textPrimary }]}>
            Free count
          </Text>
        </Pressable>
      </View>

      <View style={styles.stepsRow}>
        {AFTER_PRAYER_STAGES.map((item, index) => {
          const done = isComplete || index < stageIndex;
          const current = !isComplete && index === stageIndex;
          return (
            <View
              key={item.counterId}
              testID={`after-prayer-step-${index}`}
              style={[
                styles.step,
                card,
                current && {
                  backgroundColor: theme.primaryAccentSoft,
                  borderColor: theme.primaryAccent,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.stepName, { color: theme.textPrimary }]}
              >
                {item.name}
              </Text>
              <Text
                style={[
                  styles.stepCount,
                  { color: done ? theme.gold : theme.textSecondary },
                ]}
              >
                {done
                  ? `✓ ${item.target}`
                  : `${current ? stageCount : 0}/${item.target}`}
              </Text>
            </View>
          );
        })}
      </View>

      <Pressable
        testID="after-prayer-tap-area"
        accessibilityRole="button"
        accessibilityLabel={
          isComplete
            ? `After prayer complete, ${AFTER_PRAYER_TOTAL}`
            : `Count ${stage.name}, currently ${stageCount} of ${stage.target}`
        }
        disabled={isComplete}
        onPress={countAfterPrayer}
        style={styles.tapCanvas}
      >
        <Text
          testID="after-prayer-status"
          style={[
            styles.status,
            {
              color:
                isComplete || justAdvanced ? theme.gold : theme.textSecondary,
            },
          ]}
        >
          {isComplete
            ? `Complete · ${AFTER_PRAYER_TOTAL}`
            : justAdvanced
              ? `${AFTER_PRAYER_STAGES[stageIndex - 1].name} done · now ${stage.name}`
              : 'Tap anywhere to count'}
        </Text>

        <Text style={[styles.arabic, { color: theme.gold }]}>
          {isComplete ? ' ' : stage.arabic}
        </Text>

        <ProgressRing
          count={isComplete ? AFTER_PRAYER_TOTAL : stageCount}
          target={isComplete ? AFTER_PRAYER_TOTAL : stage.target}
          theme={theme}
          size={getRingSize(width, height)}
        />

        <Text style={[styles.total, { color: theme.textSecondary }]}>
          {count} of {AFTER_PRAYER_TOTAL} · Today {todayCount}
        </Text>
      </Pressable>

      <View style={styles.controlsRow}>
        <Pressable
          testID="after-prayer-undo"
          accessibilityRole="button"
          onPress={undoAfterPrayer}
          disabled={count === 0}
          style={[
            styles.controlButton,
            card,
            { opacity: count === 0 ? 0.45 : 1 },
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
          testID="after-prayer-restart"
          accessibilityRole="button"
          onPress={handleRestart}
          disabled={count === 0}
          style={[
            styles.controlButton,
            card,
            { opacity: count === 0 ? 0.45 : 1 },
            isComplete && {
              backgroundColor: theme.primaryAccent,
              borderColor: theme.primaryAccent,
            },
          ]}
        >
          <Ionicons
            name="refresh-outline"
            size={18}
            color={isComplete ? theme.textOnAccent : theme.textPrimary}
          />
          <Text
            style={[
              styles.controlLabel,
              { color: isComplete ? theme.textOnAccent : theme.textPrimary },
            ]}
          >
            {isComplete ? 'Start again' : 'Restart'}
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
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  exitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  exitLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  stepsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  step: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  stepName: {
    fontSize: 12,
    fontWeight: '600',
  },
  stepCount: {
    fontSize: 12,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  tapCanvas: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  status: {
    fontSize: 13,
    fontWeight: '600',
  },
  arabic: {
    fontSize: 24,
  },
  total: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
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
