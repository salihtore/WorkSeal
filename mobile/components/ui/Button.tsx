import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useTheme } from '@/hooks/use-theme';

type Variant = 'primary' | 'outline' | 'ghost' | 'destructive' | 'emerald' | 'yellow';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  onPress: () => void;
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

const getVariantStyles = (colors: any) => ({
  primary: {
    container: { backgroundColor: colors.primary },
    text: { color: colors.primaryForeground, fontWeight: '700' as const },
  },
  outline: {
    container: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: colors.border,
    },
    text: { color: colors.foreground, fontWeight: '600' as const },
  },
  ghost: {
    container: { backgroundColor: 'transparent' },
    text: { color: colors.mutedForeground, fontWeight: '500' as const },
  },
  destructive: {
    container: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: colors.redBorder || 'rgba(239,68,68,0.3)',
    },
    text: { color: colors.destructive, fontWeight: '700' as const },
  },
  emerald: {
    container: { backgroundColor: colors.emerald },
    text: { color: colors.primaryForeground, fontWeight: '700' as const },
  },
  yellow: {
    container: { backgroundColor: colors.yellow },
    text: { color: colors.primaryForeground, fontWeight: '700' as const },
  },
});

const getSizeStyles = (spacing: any) => ({
  sm: {
    container: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, height: 34 },
    text: { fontSize: 11 },
  },
  md: {
    container: { paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, height: 40 },
    text: { fontSize: 13 },
  },
  lg: {
    container: { paddingHorizontal: spacing['2xl'], paddingVertical: spacing.md, height: 48 },
    text: { fontSize: 15 },
  },
});

export default function Button({
  onPress,
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  fullWidth = false,
}: ButtonProps) {
  const { colors, spacing, radius, fonts } = useTheme();
  const vs = getVariantStyles(colors)[variant];
  const ss = getSizeStyles(spacing)[size];

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.75}
      style={[
        styles.base,
        { borderRadius: radius.md },
        vs.container,
        ss.container,
        fullWidth && { width: '100%' },
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'emerald' || variant === 'yellow'
            ? colors.primaryForeground
            : colors.primary}
        />
      ) : typeof children === 'string' || typeof children === 'number' ? (
        <Text
          style={[
            styles.text,
            { fontFamily: fonts.sans },
            vs.text,
            ss.text,
            textStyle,
          ]}
          numberOfLines={1}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  text: {
    letterSpacing: 0.5,
  },
  disabled: {
    opacity: 0.5,
  },
});
