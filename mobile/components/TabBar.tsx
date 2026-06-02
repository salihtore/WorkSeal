import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Link, usePathname } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/hooks/use-translation';

import {
  LayoutDashboard,
  Search,
  FileText,
  Wallet,
  User,
  Scale,
} from 'lucide-react-native';

interface TabItem {
  href: string;
  path: string;
  label: string;
  Icon: React.ElementType;
}

const userTabs: TabItem[] = [
  { href: '/(tabs)/dashboard', path: '/dashboard', label: 'Ana Sayfa', Icon: LayoutDashboard },
  { href: '/(tabs)/explore', path: '/explore', label: 'İlanlar', Icon: Search },
  { href: '/(tabs)/contracts', path: '/contracts', label: 'Sözleşmeler', Icon: FileText },
  { href: '/(tabs)/wallet', path: '/wallet', label: 'Cüzdan', Icon: Wallet },
  { href: '/(tabs)/profile', path: '/profile', label: 'Profil', Icon: User },
];

const arbitratorTabs: TabItem[] = [
  { href: '/(tabs)/disputes', path: '/disputes', label: 'Uyuşmazlık', Icon: Scale },
  { href: '/(tabs)/profile', path: '/profile', label: 'Profil', Icon: User },
];

interface TabBarProps {
  isArbitrator?: boolean;
}

export default function TabBar({ isArbitrator = false }: TabBarProps) {
  const pathname = usePathname();
  const { colors, fonts } = useTheme();
  const { t, language } = useTranslation();
  const tabs = isArbitrator ? arbitratorTabs : userTabs;

  const getTabLabel = (label: string) => {
    switch (label) {
      case 'Ana Sayfa': return t('nav_home');
      case 'İlanlar': return t('nav_explore');
      case 'Sözleşmeler': return t('nav_contracts');
      case 'Cüzdan': return t('nav_wallet');
      case 'Profil': return t('nav_profile');
      case 'Uyuşmazlık': return language === 'tr' ? 'Uyuşmazlık' : 'Disputes';
      default: return label;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
      <View style={styles.bar}>
        {tabs.map(({ href, path, label, Icon }) => {
          const active = pathname === path || pathname.startsWith(path + '/');
          return (
            <Link href={href as any} asChild replace key={href}>
              <TouchableOpacity
                style={styles.tab}
                activeOpacity={0.7}
              >
                <Icon
                  size={20}
                  color={active ? colors.primary : colors.mutedForeground}
                  strokeWidth={active ? 2.5 : 1.5}
                />
                <Text
                  style={[
                    styles.label,
                    { fontFamily: fonts.mono, color: colors.mutedForeground },
                    active && { color: colors.primary, fontWeight: '700' },
                  ]}
                  numberOfLines={1}
                >
                  {getTabLabel(label)}
                </Text>
                {active && <View style={[styles.indicator, { backgroundColor: colors.primary }]} />}
              </TouchableOpacity>
            </Link>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingBottom: Platform.select({ ios: 34, android: 16 }) ?? 16,
  },
  bar: {
    flexDirection: 'row',
    height: 58,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: '100%',
    position: 'relative',
    paddingHorizontal: 2,
  },
  label: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    left: '20%',
    right: '20%',
    height: 2,
  },
});
