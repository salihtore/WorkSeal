import { Platform } from 'react-native';

// ===== COLOR TOKENS — Sui × Walrus Design System =====
// Mirrors globals.css CSS variables exactly

export const LIGHT_COLORS = {
  background: '#F3F8FC', // Parlak kristal buz beyazı & temiz gök mavisi
  foreground: '#0B132B', // Derin gece laciverti
  card: 'rgba(255, 255, 255, 0.72)', // Yarı saydam parlak glassmorphism taban
  cardForeground: '#0B132B',
  primary: '#0070F3', // Canlı ve şık teknoloji mavisi (Vercel Tech Blue)
  primaryForeground: '#FFFFFF',
  secondary: '#CBD5E1',
  secondaryForeground: '#0F172A',
  muted: '#D9E3F0',
  mutedForeground: '#475569', // Koyu arduvaz grisi
  accent: 'rgba(0, 112, 243, 0.05)',
  accentForeground: '#0070F3',
  destructive: '#DC2626',
  destructiveForeground: '#FFFFFF',
  border: 'rgba(0, 112, 243, 0.12)', // Soft parlak mavi kenarlık
  input: 'rgba(243, 248, 252, 0.65)',
  ring: '#0070F3',
  // Semantic colors
  emerald: '#059669',
  emeraldBg: 'rgba(5, 150, 105, 0.1)',
  emeraldBorder: 'rgba(5, 150, 105, 0.2)',
  yellow: '#D97706',
  yellowBg: 'rgba(217, 119, 6, 0.1)',
  yellowBorder: 'rgba(217, 119, 6, 0.2)',
  red: '#DC2626',
  redBg: 'rgba(220, 38, 38, 0.1)',
  redBorder: 'rgba(220, 38, 38, 0.2)',
  blue: '#0070F3',
  blueBg: 'rgba(0, 112, 243, 0.08)',
  blueBorder: 'rgba(0, 112, 243, 0.15)',
};

export const DARK_COLORS = {
  background: '#080B16', // Derin uzay siyahı
  foreground: '#F1F5F9', // Yumuşak beyaz
  card: 'rgba(17, 22, 37, 0.72)', // Koyu cammorfik yarı saydam kart rengi
  cardForeground: '#F1F5F9',
  primary: '#38BDF8', // Canlı neon elektrik mavisi
  primaryForeground: '#080B16', // Karşıtlık için koyu yazı
  secondary: '#1E293B',
  secondaryForeground: '#E2E8F0',
  muted: '#1E293B',
  mutedForeground: '#94A3B8', // Açık arduvaz grisi
  accent: 'rgba(56, 189, 248, 0.08)',
  accentForeground: '#38BDF8',
  destructive: '#EF4444',
  destructiveForeground: '#FFFFFF',
  border: 'rgba(56, 189, 248, 0.22)', // Hafif ışıltılı neon mavi kenarlık
  input: 'rgba(15, 23, 42, 0.65)',
  ring: '#38BDF8',
  // Semantic colors
  emerald: '#10B981',
  emeraldBg: 'rgba(16, 185, 129, 0.1)',
  emeraldBorder: 'rgba(16, 185, 129, 0.2)',
  yellow: '#F59E0B',
  yellowBg: 'rgba(245, 158, 11, 0.1)',
  yellowBorder: 'rgba(245, 158, 11, 0.2)',
  red: '#EF4444',
  redBg: 'rgba(239, 68, 68, 0.1)',
  redBorder: 'rgba(239, 68, 68, 0.2)',
  blue: '#38BDF8',
  blueBg: 'rgba(56, 189, 248, 0.08)',
  blueBorder: 'rgba(56, 189, 248, 0.15)',
};

// Geriye dönük uyumluluk için varsayılan COLORS
export const COLORS = LIGHT_COLORS;

// ===== SPACING =====
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
};

// ===== TYPOGRAPHY =====
export const FONTS = {
  sans: Platform.select({ ios: 'System', android: 'sans-serif' }) ?? 'System',
  mono: Platform.select({ ios: 'Courier New', android: 'monospace' }) ?? 'monospace',
};

export const FONT_SIZES = {
  '2xs': 9,
  xs: 10,
  sm: 12,
  base: 14,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
  '5xl': 48,
  '6xl': 60,
};

// ===== BORDER RADIUS =====
// Keskin köşeler yerine modern yumuşatılmış radius sistemi
export const RADIUS = {
  xs: 4,
  sm: 8,
  md: 12, // Butonlar ve ufak bileşenler için varsayılan
  lg: 16, // Kartlar ve ana kutular için varsayılan
  full: 9999,
};

// ===== SHADOWS =====
export const SHADOW = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  primary: {
    shadowColor: '#4FC3F7',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
};
