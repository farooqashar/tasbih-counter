import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTasbih } from '../context/TasbihContext';
import type { Counter } from '../types/tasbih';
import {
  formatCompactCount,
  getProgressInCycle,
  MAX_TARGET,
  parseTargetInput,
  PRESET_TARGETS,
} from '../utils/counterLogic';
import { getRecentDays, parseDateKey } from '../utils/date';

interface CountersScreenProps {
  onSelectAndGoToCounter: () => void;
}

export const CountersScreen: React.FC<CountersScreenProps> = ({
  onSelectAndGoToCounter,
}) => {
  const {
    state,
    activeCounter,
    theme,
    todayKey,
    todayCount,
    streak,
    allTimeCount,
    selectCounter,
    addCounter,
    editCounter,
    deleteCounter,
  } = useTasbih();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingCounter, setEditingCounter] = useState<Counter | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [arabicInput, setArabicInput] = useState('');
  const [targetInput, setTargetInput] = useState(
    String(state.settings.defaultTarget)
  );
  const target = parseTargetInput(targetInput);

  const recentDays = useMemo(
    () => getRecentDays(state.dailyHistory, 7, parseDateKey(todayKey)),
    [state.dailyHistory, todayKey]
  );
  const maxRecent = Math.max(1, ...recentDays.map((d) => d.count));

  const presets = state.counters.filter((c) => c.isPreset);
  const customCounters = state.counters.filter((c) => !c.isPreset);

  const openCreateModal = () => {
    setEditingCounter(null);
    setNameInput('');
    setArabicInput('');
    setTargetInput(String(state.settings.defaultTarget));
    setModalVisible(true);
  };

  const openEditModal = (counter: Counter) => {
    setEditingCounter(counter);
    setNameInput(counter.name);
    setArabicInput(counter.arabic ?? '');
    setTargetInput(String(counter.target));
    setModalVisible(true);
  };

  const handleSave = () => {
    const trimmed = nameInput.trim();
    if (!trimmed || target === null) return;

    if (editingCounter) {
      editCounter(editingCounter.id, {
        name: trimmed,
        arabic: arabicInput,
        target,
      });
    } else {
      addCounter({ name: trimmed, arabic: arabicInput, target });
    }
    setModalVisible(false);
  };

  const handleDelete = (counter: Counter) => {
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined' && typeof window.confirm === 'function'
          ? window.confirm(
              `Delete "${counter.name}"? Your daily history will remain.`
            )
          : true;
      if (confirmed) {
        deleteCounter(counter.id);
      }
      return;
    }
    Alert.alert(
      'Delete Counter',
      `Delete "${counter.name}"? Your daily history will remain.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteCounter(counter.id),
        },
      ]
    );
  };

  const renderCounterRow = (counter: Counter) => {
    const isSelected = counter.id === activeCounter.id;
    const { progress, cycleCount } = getProgressInCycle(
      counter.count,
      counter.target
    );

    return (
      <Pressable
        key={counter.id}
        testID={`counter-item-${counter.id}`}
        onPress={() => {
          selectCounter(counter.id);
          onSelectAndGoToCounter();
        }}
        style={[
          styles.counterCard,
          {
            backgroundColor: theme.surface,
            borderColor: isSelected
              ? theme.primaryAccent
              : theme.surfaceBorder,
            borderWidth: isSelected ? 1.5 : 1,
          },
        ]}
      >
        <View style={styles.counterCardHeader}>
          <View style={styles.counterInfo}>
            <View style={styles.counterTitleRow}>
              <Text style={[styles.counterTitle, { color: theme.textPrimary }]}>
                {counter.name}
              </Text>
              {isSelected && (
                <View
                  style={[
                    styles.activeBadge,
                    { backgroundColor: theme.primaryAccentSoft },
                  ]}
                >
                  <Text
                    style={[
                      styles.activeBadgeText,
                      { color: theme.primaryAccent },
                    ]}
                  >
                    Active
                  </Text>
                </View>
              )}
            </View>
            {counter.arabic ? (
              <Text style={[styles.counterArabic, { color: theme.gold }]}>
                {counter.arabic}
              </Text>
            ) : null}
          </View>

          <View style={styles.counterRight}>
            <Text style={[styles.counterCount, { color: theme.textPrimary }]}>
              {counter.count}
            </Text>
            <Text
              style={[styles.counterTarget, { color: theme.textSecondary }]}
            >
              {cycleCount}/{counter.target}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.progressTrack,
            { backgroundColor: theme.dialTrack },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.round(progress * 100)}%`,
                backgroundColor:
                  progress >= 1 ? theme.gold : theme.primaryAccent,
              },
            ]}
          />
        </View>

        <View style={styles.counterFooter}>
          <Text style={[styles.totalText, { color: theme.textSecondary }]}>
            All-time: {counter.totalCount}
          </Text>
          <View style={styles.cardActions}>
            <Pressable
              accessibilityLabel={`Edit ${counter.name}`}
              onPress={() => openEditModal(counter)}
              hitSlop={8}
              style={styles.iconAction}
            >
              <Ionicons
                name="create-outline"
                size={17}
                color={theme.textSecondary}
              />
            </Pressable>
            {!counter.isPreset && (
              <Pressable
                accessibilityLabel={`Delete ${counter.name}`}
                onPress={() => handleDelete(counter)}
                hitSlop={8}
                style={styles.iconAction}
              >
                <Ionicons name="trash-outline" size={17} color={theme.danger} />
              </Pressable>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
          Counters
        </Text>
        <Pressable
          testID="add-counter-button"
          onPress={openCreateModal}
          style={[
            styles.addButton,
            { backgroundColor: theme.primaryAccent },
          ]}
        >
          <Ionicons name="add" size={18} color={theme.textOnAccent} />
          <Text style={[styles.addButtonText, { color: theme.textOnAccent }]}>
            New
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Daily History & Streak Card */}
        <View
          style={[
            styles.summaryCard,
            {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
            },
          ]}
        >
          <View style={styles.statsRow}>
            <View style={styles.statBlock}>
              <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                {todayCount}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                Today
              </Text>
            </View>
            <View
              style={[
                styles.statDivider,
                { backgroundColor: theme.surfaceBorder },
              ]}
            />
            <View style={styles.statBlock}>
              <Text style={[styles.statValue, { color: theme.gold }]}>
                {streak}d
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                Streak
              </Text>
            </View>
            <View
              style={[
                styles.statDivider,
                { backgroundColor: theme.surfaceBorder },
              ]}
            />
            <View style={styles.statBlock}>
              <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                {allTimeCount}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                All-time
              </Text>
            </View>
          </View>

          <View style={styles.historyChart}>
            {recentDays.map((day) => {
              const barHeight =
                day.count === 0
                  ? 4
                  : Math.max(8, Math.round((day.count / maxRecent) * 44));
              return (
                <View key={day.dateKey} style={styles.historyCol}>
                  <View style={styles.barWrap}>
                    {day.count > 0 && (
                      <Text
                        testID={`history-count-${day.dateKey}`}
                        numberOfLines={1}
                        maxFontSizeMultiplier={1.3}
                        style={[
                          styles.barCount,
                          {
                            color: day.isToday
                              ? theme.primaryAccent
                              : theme.textSecondary,
                            fontWeight: day.isToday ? '600' : '400',
                          },
                        ]}
                      >
                        {formatCompactCount(day.count)}
                      </Text>
                    )}
                    <View
                      style={[
                        styles.bar,
                        {
                          height: barHeight,
                          backgroundColor:
                            day.count > 0
                              ? day.isToday
                                ? theme.primaryAccent
                                : theme.gold
                              : theme.dialTrack,
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.dayLabel,
                      {
                        color: day.isToday
                          ? theme.primaryAccent
                          : theme.textSecondary,
                        fontWeight: day.isToday ? '600' : '400',
                      },
                    ]}
                  >
                    {day.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Presets */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          PRESETS
        </Text>
        <View style={styles.listGap}>{presets.map(renderCounterRow)}</View>

        {/* Custom Counters */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          CUSTOM
        </Text>
        {customCounters.length === 0 ? (
          <Pressable
            onPress={openCreateModal}
            style={[
              styles.emptyCustomCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.surfaceBorder,
              },
            ]}
          >
            <Ionicons
              name="add-circle-outline"
              size={22}
              color={theme.primaryAccent}
            />
            <Text
              style={[styles.emptyCustomText, { color: theme.textSecondary }]}
            >
              Add a custom dhikr counter (e.g. Astaghfirullah)
            </Text>
          </Pressable>
        ) : (
          <View style={styles.listGap}>
            {customCounters.map(renderCounterRow)}
          </View>
        )}
      </ScrollView>

      {/* Create / Edit Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <ScrollView
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <View
              style={[
                styles.modalSheet,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorder,
                },
              ]}
            >
            <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
              {editingCounter ? 'Edit Counter' : 'New Counter'}
            </Text>

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
              Name
            </Text>
            <TextInput
              testID="counter-name-input"
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="e.g. Astaghfirullah"
              placeholderTextColor={theme.textSecondary}
              keyboardAppearance={theme.isDark ? 'dark' : 'light'}
              selectionColor={theme.primaryAccent}
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  backgroundColor: theme.background,
                  borderColor: theme.surfaceBorder,
                },
              ]}
            />

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
              Arabic or subtitle (optional)
            </Text>
            <TextInput
              value={arabicInput}
              onChangeText={setArabicInput}
              placeholder="أَسْتَغْفِرُ اللَّهَ"
              placeholderTextColor={theme.textSecondary}
              keyboardAppearance={theme.isDark ? 'dark' : 'light'}
              selectionColor={theme.primaryAccent}
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  backgroundColor: theme.background,
                  borderColor: theme.surfaceBorder,
                },
              ]}
            />

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
              Target
            </Text>
            <View style={styles.targetPresetRow}>
              {PRESET_TARGETS.map((preset) => {
                const selected = targetInput === String(preset);
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setTargetInput(String(preset))}
                    style={[
                      styles.targetOption,
                      {
                        backgroundColor: selected
                          ? theme.primaryAccent
                          : theme.background,
                        borderColor: selected
                          ? theme.primaryAccent
                          : theme.surfaceBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.targetOptionText,
                        {
                          color: selected
                            ? theme.textOnAccent
                            : theme.textPrimary,
                        },
                      ]}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                );
              })}
              <TextInput
                testID="counter-target-input"
                value={targetInput}
                onChangeText={setTargetInput}
                keyboardType="number-pad"
                placeholder="Custom"
                placeholderTextColor={theme.textSecondary}
                keyboardAppearance={theme.isDark ? 'dark' : 'light'}
                selectionColor={theme.primaryAccent}
                style={[
                  styles.targetCustomInput,
                  {
                    color: theme.textPrimary,
                    backgroundColor: theme.background,
                    borderColor: theme.surfaceBorder,
                  },
                ]}
              />
            </View>
            {target === null && (
              <Text
                accessibilityLiveRegion="polite"
                style={[styles.targetError, { color: theme.danger }]}
              >
                Enter a whole number from 1 to {MAX_TARGET}.
              </Text>
            )}

            <View style={styles.modalButtons}>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={[
                  styles.modalButton,
                  {
                    backgroundColor: theme.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[styles.modalButtonText, { color: theme.textPrimary }]}
                >
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                testID="save-counter-button"
                onPress={handleSave}
                style={[
                  styles.modalButton,
                  { backgroundColor: theme.primaryAccent },
                ]}
              >
                <Text
                  style={[
                    styles.modalButtonText,
                    { color: theme.textOnAccent },
                  ]}
                >
                  Save
                </Text>
              </Pressable>
            </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  scrollContent: {
    paddingBottom: 28,
  },
  summaryCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  statBlock: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
  },
  historyChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  historyCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barWrap: {
    height: 62,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: 14,
    borderRadius: 7,
  },
  barCount: {
    fontSize: 11,
    marginBottom: 3,
  },
  dayLabel: {
    fontSize: 11,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.9,
    marginBottom: 10,
    marginTop: 4,
  },
  listGap: {
    gap: 10,
    marginBottom: 18,
  },
  counterCard: {
    borderRadius: 16,
    padding: 14,
  },
  counterCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  counterInfo: {
    flex: 1,
    marginRight: 12,
  },
  counterTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  counterTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  activeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  counterArabic: {
    fontSize: 15,
    marginTop: 2,
    alignSelf: 'flex-start',
  },
  counterRight: {
    alignItems: 'flex-end',
  },
  counterCount: {
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  counterTarget: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  counterFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalText: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  cardActions: {
    flexDirection: 'row',
    gap: 14,
  },
  iconAction: {
    padding: 2,
  },
  emptyCustomCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  emptyCustomText: {
    fontSize: 14,
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  modalSheet: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  targetPresetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  targetOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetOptionText: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  targetCustomInput: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  targetError: {
    fontSize: 12,
    marginTop: 6,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
