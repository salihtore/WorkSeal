/**
 * Explore Screen — Pazar Yeri & İlan Keşfi
 * Fully refactored to support dynamic themes, premium design tokens, and corporate terminology.
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useContracts } from '@/hooks/use-contracts';
import { useTheme } from '@/hooks/use-theme';
import AppBackground from '@/components/AppBackground';
import Button from '@/components/ui/Button';
import { ArrowRight, Search } from 'lucide-react-native';
import { mistToSui } from '@/types';
import { useTranslation } from '@/hooks/use-translation';

const TABS_CONFIG = [
  { key: 'newest', labelKey: 'exp_tab_newest' },
  { key: 'high_budget', labelKey: 'exp_tab_high_budget' },
  { key: 'low_budget', labelKey: 'exp_tab_low_budget' },
] as const;

export default function ExploreScreen() {
  const { contracts, loading } = useContracts();
  const { t, language } = useTranslation();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'newest' | 'high_budget' | 'low_budget'>('newest');
  const { colors, spacing, radius, fonts } = useTheme();

  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  const openJobs = useMemo(() => {
    const filtered = contracts
      .filter(
        (c) =>
          !c.freelancer ||
          c.freelancer ===
            '0x0000000000000000000000000000000000000000000000000000000000000000'
      )
      .filter(
        (c) =>
          c.title.toLowerCase().includes(search.toLowerCase()) ||
          c.id.toLowerCase().includes(search.toLowerCase())
      );

    if (activeTab === 'newest') {
      return filtered.sort((a, b) => b.created_at - a.created_at);
    } else if (activeTab === 'high_budget') {
      return filtered.sort((a, b) => {
        const diff = BigInt(b.total_budget) - BigInt(a.total_budget);
        return diff > 0n ? 1 : diff < 0n ? -1 : 0;
      });
    } else if (activeTab === 'low_budget') {
      return filtered.sort((a, b) => {
        const diff = BigInt(a.total_budget) - BigInt(b.total_budget);
        return diff > 0n ? 1 : diff < 0n ? -1 : 0;
      });
    }

    return filtered;
  }, [contracts, search, activeTab]);

  return (
    <View style={styles.container}>
      <AppBackground />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>
              {loading ? t('exp_sync') : `${openJobs.length} ${t('exp_active_jobs')}`}
            </Text>
          </View>
          <Text style={styles.title}>
            {t('exp_title_1')} <Text style={styles.titleGradient}>{t('exp_title_2')}</Text>
          </Text>
          <Text style={styles.subtitle}>
            {t('exp_subtitle')}
          </Text>
        </View>

        <View style={styles.section}>
          {/* Filter Bar */}
          <View style={styles.filterBar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll}>
              <View style={styles.tabsBox}>
                {TABS_CONFIG.map((tab) => {
                  const isActive = activeTab === tab.key;
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      style={[styles.tabBtn, isActive && styles.tabBtnActive]}
                      onPress={() => setActiveTab(tab.key)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                        {t(tab.labelKey as any)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.searchBox}>
              <Search size={14} color={colors.mutedForeground} style={styles.searchIcon} />
              <TextInput
                placeholder={t('exp_search_placeholder')}
                placeholderTextColor={colors.mutedForeground}
                value={search}
                onChangeText={setSearch}
                style={styles.searchInput}
              />
            </View>
          </View>

          {/* Content */}
          {loading ? (
            <View style={styles.emptyContainer}>
              <ActivityIndicator color={colors.primary} size="large" />
              <Text style={styles.loadingSub}>{t('exp_loading_sub')}</Text>
            </View>
          ) : openJobs.length > 0 ? (
            <View style={styles.jobsGrid}>
              {openJobs.map((job) => (
                <TouchableOpacity
                  key={job.id}
                  style={styles.jobCard}
                  onPress={() => router.push(`/contracts/${job.id}` as any)}
                  activeOpacity={0.7}
                >
                  <View style={styles.jobTop}>
                    <Text style={styles.jobBudget}>
                      {mistToSui(job.total_budget, language)} <Text style={styles.jobUnit}>SUI</Text>
                    </Text>
                    <ArrowRight size={16} color={colors.primary} />
                  </View>
                  <Text style={styles.jobTitle} numberOfLines={1}>
                    {job.title}
                  </Text>
                  <Text style={styles.jobDesc} numberOfLines={2}>
                    {job.description || t('exp_no_desc')}
                  </Text>
                  <View style={styles.jobFooter}>
                    <Text style={styles.jobClient}>
                      {t('exp_client_id')}: {job.client.slice(0, 12)}...{job.client.slice(-8)}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>·</Text>
              <Text style={styles.emptyText}>{t('exp_no_jobs')}</Text>
              <Button onPress={() => router.push('/contracts/new')} size="sm">
                {t('exp_create_btn')}
              </Button>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any, spacing: any, radius: any, fonts: any) =>
  StyleSheet.create({
    container: { flex: 1 },
    scroll: { flex: 1 },
    scrollContent: { paddingBottom: 40 },
    header: {
      paddingHorizontal: spacing['2xl'],
      paddingTop: 56,
      paddingBottom: spacing['2xl'],
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
    liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.emerald },
    liveText: { fontFamily: fonts.mono, fontSize: 9, color: colors.emerald, letterSpacing: 1.5, fontWeight: '700' },
    title: {
      fontFamily: fonts.sans,
      fontSize: 36,
      fontWeight: '900',
      color: colors.foreground,
      letterSpacing: -1,
    },
    titleGradient: { color: colors.primary },
    subtitle: {
      fontFamily: fonts.sans,
      fontSize: 13,
      color: colors.mutedForeground,
      marginTop: 8,
      lineHeight: 20,
    },
    section: { padding: spacing['2xl'], gap: 24 },
    filterBar: { gap: 16 },
    tabsScroll: { flexGrow: 0 },
    tabsBox: {
      flexDirection: 'row',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      borderRadius: radius.md,
      overflow: 'hidden',
    },
    tabBtn: {
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRightWidth: 1,
      borderRightColor: colors.border,
    },
    tabBtnActive: { backgroundColor: colors.primary },
    tabText: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground },
    tabTextActive: { color: colors.primaryForeground, fontWeight: '700' },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      height: 40,
      paddingHorizontal: 12,
      borderRadius: radius.md,
      overflow: 'hidden',
    },
    searchIcon: { marginRight: 8 },
    searchInput: {
      flex: 1,
      fontFamily: fonts.mono,
      fontSize: 12,
      color: colors.foreground,
    },
    emptyContainer: { paddingVertical: 80, alignItems: 'center', gap: 12 },
    loadingSub: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground, letterSpacing: 2 },
    jobsGrid: { gap: 16 },
    jobCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.xl,
      borderRadius: radius.lg,
      gap: 12,
    },
    jobTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    jobBudget: { fontFamily: fonts.mono, fontSize: 22, fontWeight: '900', color: colors.primary },
    jobUnit: { fontSize: 14, color: colors.primary, fontWeight: '400' },
    jobTitle: { fontFamily: fonts.sans, fontSize: 17, fontWeight: '700', color: colors.foreground },
    jobDesc: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, lineHeight: 18 },
    jobFooter: { marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
    jobClient: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground },
    emptyBox: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      paddingVertical: 80,
      alignItems: 'center',
      borderRadius: radius.lg,
    },
    emptyIcon: { fontFamily: fonts.sans, fontSize: 48, fontWeight: '900', color: colors.border, marginBottom: 12 },
    emptyText: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedForeground, marginBottom: 20, textAlign: 'center', paddingHorizontal: 20 },
  });
