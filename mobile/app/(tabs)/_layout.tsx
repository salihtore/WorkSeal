/**
 * app/(app)/_layout.tsx — Tab Navigator Layout
 * Checks auth state, renders custom TabBar, guards routes.
 * Updated to support dynamic themes reactively.
 */

import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Slot, router, useRootNavigationState } from 'expo-router';
import { useWalletStore } from '@/lib/wallet-store';
import { useContracts } from '@/hooks/use-contracts';
import TabBar from '@/components/TabBar';
import { useTheme } from '@/hooks/use-theme';

export default function AppLayout() {
  const rootNavigationState = useRootNavigationState();
  const { address, isConnected, isLoading } = useWalletStore();
  const { isArbitrator } = useContracts(address);
  const { colors } = useTheme();

  // Auth guard
  useEffect(() => {
    if (!rootNavigationState?.key || isLoading) return;

    const timer = setTimeout(() => {
      if (!isConnected) {
        router.replace('/login');
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [isConnected, isLoading, rootNavigationState?.key]);

  if (!isConnected && !isLoading) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Main content */}
      <View style={styles.content}>
        <Slot />
      </View>
      {/* Bottom tab bar */}
      <TabBar isArbitrator={isArbitrator} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
