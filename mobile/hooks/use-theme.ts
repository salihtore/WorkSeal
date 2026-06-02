import { useThemeStore } from '@/lib/theme-store';
import {
  LIGHT_COLORS,
  DARK_COLORS,
  SPACING,
  RADIUS,
  FONTS,
  FONT_SIZES,
  SHADOW,
} from '@/constants/theme';

export function useTheme() {
  const { themeMode, isDark, setThemeMode } = useThemeStore();
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  return {
    themeMode,
    isDark,
    colors,
    spacing: SPACING,
    radius: RADIUS,
    fonts: FONTS,
    fontSizes: FONT_SIZES,
    shadow: SHADOW,
    setThemeMode,
  };
}
