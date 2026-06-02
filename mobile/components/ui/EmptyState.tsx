import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import Button from './Button';

interface EmptyStateProps {
  title?: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: string; // emoji or symbol character
}

export default function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon = '·',
}: EmptyStateProps) {
  const { colors, spacing, fonts } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.icon, { color: colors.border, marginBottom: spacing.lg, fontFamily: fonts.mono }]}>
        {icon}
      </Text>
      {title && (
        <Text style={[styles.title, { color: colors.foreground, fontFamily: fonts.sans }]}>
          {title}
        </Text>
      )}
      <Text style={[styles.description, { color: colors.mutedForeground, fontFamily: fonts.mono }]}>
        {description}
      </Text>
      {actionLabel && onAction && (
        <Button onPress={onAction} variant="primary" size="md" style={{ marginTop: spacing['2xl'], paddingHorizontal: 32 }}>
          {actionLabel}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  icon: {
    fontSize: 64,
    fontWeight: '900',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
