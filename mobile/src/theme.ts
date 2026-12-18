export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  bg: string;
  surface: string;
  card: string;
  inset: string;
  border: string;
  borderLight: string;
  soft: string;
  accent: string;
  accentInk: string;
  cta: string;
  ctaInk: string;
  emerald: string;
  amber: string;
  rose: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
}

export const LIGHT_COLORS: ThemeColors = {
  bg: '#ece5d5',
  surface: '#f8f4ea',
  card: '#f8f4ea',
  inset: '#ece5d5',
  border: '#161513',
  borderLight: 'rgba(22, 21, 19, 0.2)',
  soft: 'rgba(22, 21, 19, 0.16)',
  accent: '#ff5a1f',
  accentInk: '#ff5a1f',
  cta: '#161513',
  ctaInk: '#f8f4ea',
  emerald: '#168a4a',
  amber: '#d97706',
  rose: '#dc2626',
  textPrimary: '#161513',
  textSecondary: '#6d685b',
  textMuted: '#6d685b'
};

export const DARK_COLORS: ThemeColors = {
  bg: '#121211',
  surface: '#1b1a18',
  card: '#1b1a18',
  inset: '#121211',
  border: '#f1ecdf',
  borderLight: 'rgba(241, 236, 223, 0.24)',
  soft: 'rgba(241, 236, 223, 0.18)',
  accent: '#ff6a2f',
  accentInk: '#ff6a2f',
  cta: '#f1ecdf',
  ctaInk: '#121211',
  emerald: '#4ed486',
  amber: '#f59e0b',
  rose: '#f87171',
  textPrimary: '#f1ecdf',
  textSecondary: '#98927f',
  textMuted: '#98927f'
};

export const COLORS = LIGHT_COLORS;
