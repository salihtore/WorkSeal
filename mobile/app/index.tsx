/**
 * app/index.tsx — Splash / Landing
 * Checks wallet connection state and redirects accordingly.
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { router, useRootNavigationState } from 'expo-router';
import { useWalletStore } from '@/lib/wallet-store';
import { useTheme } from '@/hooks/use-theme';
import AppBackground from '@/components/AppBackground';

export default function IndexScreen() {
  const rootNavigationState = useRootNavigationState();
  const { isConnected, isLoading } = useWalletStore();
  const { colors, fonts } = useTheme();

  useEffect(() => {
    if (!rootNavigationState?.key || isLoading) return;

    const timer = setTimeout(() => {
      if (isConnected) {
        router.replace('/(tabs)/dashboard');
      } else {
        router.replace('/login');
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [isConnected, isLoading, rootNavigationState?.key]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppBackground />
      <View style={styles.content}>
        <Text style={[styles.logo, { fontFamily: fonts.sans, color: colors.foreground }]}>
          Work<Text style={{ color: colors.primary }}>Seal</Text>
        </Text>
        <ActivityIndicator color={colors.primary} size="small" style={{ marginTop: 32 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1,
  },
});
