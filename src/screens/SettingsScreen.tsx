import React, { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTasbih } from '../context/TasbihContext';
import type { ThemeMode } from '../types/tasbih';
import {
  MAX_TARGET,
  parseTargetInput,
  PRESET_TARGETS,
} from '../utils/counterLogic';

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export const SettingsScreen: React.FC = () => {
  const {
    state,
    activeCounter,
    theme,
    updateSettings,
    setActiveAndDefaultTarget,
    resetAllData,
  } = useTasbih();
  const { settings } = state;

  const [customTargetDraft, setCustomTargetDraft] = useState<string | null>(null);
  const [showTargetError, setShowTargetError] = useState(false);
  const customTargetText = customTargetDraft ?? (
    PRESET_TARGETS.some((preset) => preset === settings.defaultTarget)
      ? ''
      : String(settings.defaultTarget)
  );

  const switchColors = (value: boolean) => ({
    trackColor: { false: theme.switchTrackOff, true: theme.primaryAccent },
    thumbColor: value ? theme.switchThumbOn : theme.switchThumbOff,
    ios_backgroundColor: theme.switchTrackOff,
    // react-native-web only; its on-state thumb ignores thumbColor
    activeThumbColor: theme.switchThumbOn,
  });

  const handleSelectTarget = (value: number) => {
    setActiveAndDefaultTarget(value);
    setCustomTargetDraft(null);
    setShowTargetError(false);
  };

  const handleCustomTargetSubmit = () => {
    const target = parseTargetInput(customTargetText);
    if (target === null) {
      setShowTargetError(true);
    } else {
      handleSelectTarget(target);
    }
  };

  const resetEverything = () => {
    resetAllData();
    setCustomTargetDraft(null);
    setShowTargetError(false);
  };

  const handleResetAll = () => {
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined' && typeof window.confirm === 'function'
          ? window.confirm(
              'Clear all saved counters, daily history, and streak from this device?'
            )
          : true;
      if (confirmed) {
        resetEverything();
      }
      return;
    }
    Alert.alert(
      'Reset All Data',
      'Clear all saved counters, daily history, and streak from this phone?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset All',
          style: 'destructive',
          onPress: resetEverything,
        },
      ]
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
        Settings
      </Text>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Target Section */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          TARGETS
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
            },
          ]}
        >
          <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
            Active & Default Target
          </Text>
          <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
            Strong haptic at each target ({activeCounter.name}:{' '}
            {activeCounter.target})
          </Text>

          <View style={styles.segmentRow}>
            {PRESET_TARGETS.map((preset) => {
              const selected = settings.defaultTarget === preset;
              return (
                <Pressable
                  key={preset}
                  testID={`settings-target-${preset}`}
                  onPress={() => handleSelectTarget(preset)}
                  style={[
                    styles.segmentButton,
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
                      styles.segmentText,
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
              testID="settings-custom-target"
              value={customTargetText}
              onChangeText={(value) => {
                setCustomTargetDraft(value);
                setShowTargetError(false);
              }}
              onSubmitEditing={handleCustomTargetSubmit}
              onBlur={() => {
                if (customTargetDraft !== null || customTargetText !== '') {
                  handleCustomTargetSubmit();
                }
              }}
              keyboardType="number-pad"
              placeholder="Custom"
              placeholderTextColor={theme.textSecondary}
              keyboardAppearance={theme.isDark ? 'dark' : 'light'}
              selectionColor={theme.primaryAccent}
              style={[
                styles.customInput,
                {
                  color: theme.textPrimary,
                  backgroundColor: theme.background,
                  borderColor: theme.surfaceBorder,
                },
              ]}
            />
          </View>
          {showTargetError && (
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.targetError, { color: theme.danger }]}
            >
              Enter a whole number from 1 to {MAX_TARGET}.
            </Text>
          )}
        </View>

        {/* Feedback Section */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          FEEDBACK
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
            },
          ]}
        >
          <View style={styles.toggleRow}>
            <View style={styles.toggleText}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Vibration
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: theme.textSecondary }]}
              >
                Light haptic each tap, strong at target
              </Text>
            </View>
            <Switch
              testID="switch-haptics"
              value={settings.hapticsEnabled}
              onValueChange={(value) =>
                updateSettings({ hapticsEnabled: value })
              }
              {...switchColors(settings.hapticsEnabled)}
            />
          </View>

          <View
            style={[styles.divider, { backgroundColor: theme.surfaceBorder }]}
          />

          <View style={styles.toggleRow}>
            <View style={styles.toggleText}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Sound
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: theme.textSecondary }]}
              >
                Soft click each tap and gentle chime at target
              </Text>
            </View>
            <Switch
              testID="switch-sound"
              value={settings.soundEnabled}
              onValueChange={(value) => updateSettings({ soundEnabled: value })}
              {...switchColors(settings.soundEnabled)}
            />
          </View>

          <View
            style={[styles.divider, { backgroundColor: theme.surfaceBorder }]}
          />

          <View style={styles.toggleRow}>
            <View style={styles.toggleText}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Keep Screen Awake
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: theme.textSecondary }]}
              >
                Prevents auto-lock while on the Counter screen
              </Text>
            </View>
            <Switch
              testID="switch-keep-awake"
              value={settings.keepAwake}
              onValueChange={(value) => updateSettings({ keepAwake: value })}
              {...switchColors(settings.keepAwake)}
            />
          </View>
        </View>

        {/* Appearance Section */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          APPEARANCE
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
            },
          ]}
        >
          <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
            Theme
          </Text>
          <View style={styles.segmentRow}>
            {THEME_OPTIONS.map((option) => {
              const selected = settings.themeMode === option.value;
              return (
                <Pressable
                  key={option.value}
                  testID={`theme-${option.value}`}
                  onPress={() => updateSettings({ themeMode: option.value })}
                  style={[
                    styles.segmentButton,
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
                      styles.segmentText,
                      {
                        color: selected
                          ? theme.textOnAccent
                          : theme.textPrimary,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Offline Privacy & Reset */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          DATA & PRIVACY
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
            },
          ]}
        >
          <View style={styles.privacyRow}>
            <Ionicons
              name="phone-portrait-outline"
              size={20}
              color={theme.primaryAccent}
            />
            <Text style={[styles.privacyText, { color: theme.textSecondary }]}>
              Stored on your phone only — counts, daily history, and streaks
              work offline with no sign-in or server.
            </Text>
          </View>

          <View
            style={[styles.divider, { backgroundColor: theme.surfaceBorder }]}
          />

          <Pressable
            testID="reset-all-data-button"
            onPress={handleResetAll}
            style={[
              styles.dangerButton,
              { backgroundColor: theme.dangerSoft },
            ]}
          >
            <Text style={[styles.dangerButtonText, { color: theme.danger }]}>
              Reset All Local Data
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: 14,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.9,
    marginBottom: 8,
    marginTop: 6,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  rowSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toggleText: {
    flex: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  customInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 14,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  targetError: {
    fontSize: 12,
    marginTop: 6,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  privacyText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  dangerButton: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  dangerButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
