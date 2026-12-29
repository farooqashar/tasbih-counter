import type { ColorSchemeName } from 'react-native';
import type { ThemeMode } from '../types/tasbih';

export interface AppTheme {
  isDark: boolean;
  background: string;
  surface: string;
  surfaceMuted: string;
  surfaceBorder: string;
  primaryAccent: string;
  primaryAccentSoft: string;
  gold: string;
  goldSoft: string;
  alignedGreen: string;
  dialFace: string;
  dialTrack: string;
  textPrimary: string;
  textSecondary: string;
  textOnAccent: string;
  switchTrackOff: string;
  switchThumbOff: string;
  switchThumbOn: string;
  danger: string;
  dangerSoft: string;
  tabBarBackground: string;
}

// Paired with farooqashar/qibla-ios (QiblaTheme.swift)
export const LIGHT_THEME: AppTheme = {
  isDark: false,
  background: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceMuted: '#EFECE5',
  surfaceBorder: 'rgba(0, 0, 0, 0.08)',
  primaryAccent: '#166B4F',
  primaryAccentSoft: 'rgba(22, 107, 79, 0.12)',
  gold: '#BD8C2E',
  goldSoft: 'rgba(189, 140, 46, 0.16)',
  alignedGreen: '#16A34A',
  dialFace: '#FEFDFA',
  dialTrack: 'rgba(22, 107, 79, 0.12)',
  textPrimary: '#141F1B',
  textSecondary: 'rgba(0, 0, 0, 0.56)',
  textOnAccent: '#FFFFFF',
  switchTrackOff: '#BDB8AC',
  switchThumbOff: '#FFFFFF',
  switchThumbOn: '#FFFFFF',
  danger: '#C63636',
  dangerSoft: 'rgba(198, 54, 54, 0.10)',
  tabBarBackground: '#FAF9F5',
};

export const DARK_THEME: AppTheme = {
  isDark: true,
  background: '#0B1311',
  surface: '#16221E',
  surfaceMuted: '#1E2E29',
  surfaceBorder: 'rgba(255, 255, 255, 0.10)',
  primaryAccent: '#40C794',
  primaryAccentSoft: 'rgba(64, 199, 148, 0.16)',
  gold: '#EBC266',
  goldSoft: 'rgba(235, 194, 102, 0.18)',
  alignedGreen: '#2ED675',
  dialFace: '#111C19',
  dialTrack: 'rgba(255, 255, 255, 0.10)',
  textPrimary: '#F4F7F5',
  textSecondary: 'rgba(255, 255, 255, 0.65)',
  textOnAccent: '#071410',
  switchTrackOff: '#3A4D46',
  switchThumbOff: '#AEBBB6',
  switchThumbOn: '#D5EFE3',
  danger: '#F26B6B',
  dangerSoft: 'rgba(242, 107, 107, 0.15)',
  tabBarBackground: '#0E1916',
};

export function resolveColorScheme(
  mode: ThemeMode,
  systemScheme: ColorSchemeName | null | undefined
): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') {
    return mode;
  }
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function getTheme(
  mode: ThemeMode,
  systemScheme: ColorSchemeName | null | undefined
): AppTheme {
  return resolveColorScheme(mode, systemScheme) === 'dark'
    ? DARK_THEME
    : LIGHT_THEME;
}
