import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { ContractStatus, getStatusColor, getStatusLabel } from '@/types';

interface StatusBadgeProps {
  status: ContractStatus;
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const { radius, fonts } = useTheme();
  const colors = getStatusColor(status);
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
          borderRadius: radius.sm,
        },
        size === 'md' && styles.badgeMd,
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: colors.text, fontFamily: fonts.mono },
          size === 'md' && styles.textMd,
        ]}
        numberOfLines={1}
      >
        {getStatusLabel(status).toUpperCase()}
      </Text>
    </View>
  );
}

interface GenericBadgeProps {
  label: string;
  color?: string;
  bg?: string;
  border?: string;
  size?: 'sm' | 'md';
}

export function Badge({ label, color, bg, border, size = 'sm' }: GenericBadgeProps) {
  const { colors: themeColors, radius, fonts } = useTheme();
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bg || themeColors.secondary,
          borderColor: border || themeColors.border,
          borderRadius: radius.sm,
        },
        size === 'md' && styles.badgeMd,
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: color || themeColors.mutedForeground, fontFamily: fonts.mono },
          size === 'md' && styles.textMd,
        ]}
        numberOfLines={1}
      >
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  badgeMd: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  text: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  textMd: {
    fontSize: 10,
  },
});
