import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AfterPrayerSession,
  AppSettings,
  Counter,
  DailyHistory,
  TasbihState,
} from '../types/tasbih';
import { AFTER_PRAYER_TOTAL } from '../utils/afterPrayer';
import {
  createInitialState,
  DEFAULT_SETTINGS,
  isCustomQuickTarget,
  sanitizeTarget,
} from '../utils/counterLogic';

export const STORAGE_KEY = '@tasbih_counter_state_v1';

function normalizeCounters(raw: unknown): Counter[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return createInitialState().counters;
  }
  const valid: Counter[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    if (typeof record.id !== 'string' || typeof record.name !== 'string') {
      continue;
    }
    valid.push({
      id: record.id,
      name: record.name,
      arabic: typeof record.arabic === 'string' ? record.arabic : undefined,
      count:
        typeof record.count === 'number' && Number.isFinite(record.count)
          ? Math.max(0, Math.floor(record.count))
          : 0,
      target:
        typeof record.target === 'number'
          ? sanitizeTarget(record.target)
          : DEFAULT_SETTINGS.defaultTarget,
      rememberedCustomTarget: isCustomQuickTarget(record.rememberedCustomTarget)
        ? record.rememberedCustomTarget
        : undefined,
      totalCount:
        typeof record.totalCount === 'number' &&
        Number.isFinite(record.totalCount)
          ? Math.max(0, Math.floor(record.totalCount))
          : 0,
      isPreset: Boolean(record.isPreset),
      createdAt:
        typeof record.createdAt === 'string'
          ? record.createdAt
          : new Date(0).toISOString(),
    });
  }
  return valid.length > 0 ? valid : createInitialState().counters;
}

function normalizeHistory(raw: unknown): DailyHistory {
  if (!raw || typeof raw !== 'object') return {};
  const result: DailyHistory = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (
      /^\d{4}-\d{2}-\d{2}$/.test(key) &&
      typeof val === 'number' &&
      Number.isFinite(val) &&
      val > 0
    ) {
      result[key] = Math.floor(val);
    }
  }
  return result;
}

function normalizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const record = raw as Record<string, unknown>;
  const themeMode =
    record.themeMode === 'light' ||
    record.themeMode === 'dark' ||
    record.themeMode === 'system'
      ? record.themeMode
      : DEFAULT_SETTINGS.themeMode;

  return {
    defaultTarget:
      typeof record.defaultTarget === 'number'
        ? sanitizeTarget(record.defaultTarget)
        : DEFAULT_SETTINGS.defaultTarget,
    hapticsEnabled:
      typeof record.hapticsEnabled === 'boolean'
        ? record.hapticsEnabled
        : DEFAULT_SETTINGS.hapticsEnabled,
    soundEnabled:
      typeof record.soundEnabled === 'boolean'
        ? record.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    themeMode,
    keepAwake:
      typeof record.keepAwake === 'boolean'
        ? record.keepAwake
        : DEFAULT_SETTINGS.keepAwake,
  };
}

function normalizeAfterPrayer(raw: unknown): AfterPrayerSession | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const { open, count } = raw as Record<string, unknown>;
  if (typeof count !== 'number' || !Number.isFinite(count)) return undefined;
  return {
    open: open === true,
    count: Math.max(0, Math.min(AFTER_PRAYER_TOTAL, Math.floor(count))),
  };
}

export async function loadTasbihState(): Promise<TasbihState> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (!json) return createInitialState();
    const parsed = JSON.parse(json) as Record<string, unknown>;
    const counters = normalizeCounters(parsed.counters);
    const activeCounterId =
      typeof parsed.activeCounterId === 'string' &&
      counters.some((c) => c.id === parsed.activeCounterId)
        ? parsed.activeCounterId
        : counters[0].id;
    return {
      counters,
      activeCounterId,
      dailyHistory: normalizeHistory(parsed.dailyHistory),
      settings: normalizeSettings(parsed.settings),
      afterPrayer: normalizeAfterPrayer(parsed.afterPrayer),
    };
  } catch {
    return createInitialState();
  }
}

export async function saveTasbihState(state: TasbihState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors so counting stays responsive offline
  }
}

export async function clearTasbihState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
