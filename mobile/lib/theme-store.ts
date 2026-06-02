import { create } from 'zustand';
import { Appearance } from 'react-native';
import { storage } from './storage';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeState {
  themeMode: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  loadTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set, get) => {
  // Appearance değişikliklerini dinleyen dinleyici
  Appearance.addChangeListener(({ colorScheme }) => {
    if (get().themeMode === 'system') {
      set({ isDark: colorScheme === 'dark' });
    }
  });

  return {
    themeMode: 'system',
    isDark: Appearance.getColorScheme() === 'dark',

    setThemeMode: async (mode: ThemeMode) => {
      try {
        await storage.setString('workseal_theme_mode', mode);
      } catch (e) {
        console.warn('[ThemeStore] Failed to save theme mode:', e);
      }
      const isDark = mode === 'system'
        ? Appearance.getColorScheme() === 'dark'
        : mode === 'dark';
      set({ themeMode: mode, isDark });
    },

    loadTheme: async () => {
      try {
        const savedMode = await storage.getString('workseal_theme_mode') as ThemeMode | null;
        const mode = savedMode || 'system';
        const isDark = mode === 'system'
          ? Appearance.getColorScheme() === 'dark'
          : mode === 'dark';
        set({ themeMode: mode, isDark });
      } catch {
        set({ themeMode: 'system', isDark: Appearance.getColorScheme() === 'dark' });
      }
    },
  };
});
