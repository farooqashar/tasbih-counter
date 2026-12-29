export type ThemeMode = 'system' | 'light' | 'dark';

export type TabKey = 'counter' | 'counters' | 'settings';

export interface Counter {
  id: string;
  name: string;
  arabic?: string;
  count: number;
  target: number;
  rememberedCustomTarget?: number;
  totalCount: number;
  isPreset: boolean;
  createdAt: string;
}

export type DailyHistory = Record<string, number>;

export interface AppSettings {
  defaultTarget: number;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  themeMode: ThemeMode;
  keepAwake: boolean;
}

export interface AfterPrayerSession {
  open: boolean;
  count: number;
}

export interface TasbihState {
  counters: Counter[];
  activeCounterId: string;
  dailyHistory: DailyHistory;
  settings: AppSettings;
  afterPrayer?: AfterPrayerSession;
}
