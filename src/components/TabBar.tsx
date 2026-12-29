import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { TabKey } from '../types/tasbih';
import type { AppTheme } from '../theme/theme';

interface TabBarProps {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
  theme: AppTheme;
}

const TABS: {
  key: TabKey;
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: 'counter',
    label: 'Counter',
    activeIcon: 'radio-button-on',
    inactiveIcon: 'radio-button-off',
  },
  {
    key: 'counters',
    label: 'Counters',
    activeIcon: 'layers',
    inactiveIcon: 'layers-outline',
  },
  {
    key: 'settings',
    label: 'Settings',
    activeIcon: 'settings',
    inactiveIcon: 'settings-outline',
  },
];

export const TabBar: React.FC<TabBarProps> = ({
  activeTab,
  onSelect,
  theme,
}) => {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.tabBarBackground,
          borderTopColor: theme.surfaceBorder,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      {TABS.map((tab) => {
        const isActive = tab.key === activeTab;
        const color = isActive ? theme.primaryAccent : theme.textSecondary;
        return (
          <Pressable
            key={tab.key}
            testID={`tab-${tab.key}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onSelect(tab.key)}
            style={styles.tabButton}
          >
            <Ionicons
              name={isActive ? tab.activeIcon : tab.inactiveIcon}
              size={22}
              color={color}
            />
            <Text
              style={[
                styles.label,
                { color, fontWeight: isActive ? '600' : '500' },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
