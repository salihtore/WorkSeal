import React from 'react';
import { ActivityIndicator, View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/use-theme';

interface Props {
  label?: string;
  size?: number;
  color?: string;
}

export default function LoadingSpinner({ label, size = 24, color }: Props) {
  const { colors, fonts } = useTheme();

  return (
    <View style={styles.container}>
      <ActivityIndicator size={size} color={color || colors.primary} />
      {label && (
        <Text style={[styles.label, { fontFamily: fonts.mono, color: colors.mutedForeground }]}>
          {label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 60,
  },
  label: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
});
