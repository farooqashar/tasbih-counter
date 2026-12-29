import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { TasbihProvider, useTasbih } from './src/context/TasbihContext';
import { CounterScreen } from './src/screens/CounterScreen';
import { CountersScreen } from './src/screens/CountersScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TabBar } from './src/components/TabBar';
import type { TabKey } from './src/types/tasbih';

const MainApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('counter');
  const { theme, isLoaded } = useTasbih();

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      {isLoaded ? (
        <>
          <View style={styles.content}>
            {activeTab === 'counter' && (
              <CounterScreen
                isActive={activeTab === 'counter'}
                onOpenCounters={() => setActiveTab('counters')}
              />
            )}
            {activeTab === 'counters' && (
              <CountersScreen
                onSelectAndGoToCounter={() => setActiveTab('counter')}
              />
            )}
            {activeTab === 'settings' && <SettingsScreen />}
          </View>
          <TabBar
            activeTab={activeTab}
            onSelect={setActiveTab}
            theme={theme}
          />
        </>
      ) : (
        <View style={styles.content} />
      )}
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <TasbihProvider>
        <MainApp />
      </TasbihProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
