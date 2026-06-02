/**
 * Dashboard screen — Çalışma Konsolu
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useWalletStore } from '@/lib/wallet-store';
import { useContracts } from '@/hooks/use-contracts';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/hooks/use-translation';
import AppBackground from '@/components/AppBackground';
import Button from '@/components/ui/Button';
import {
  ArrowRight,
  Plus,
  Zap,
  ShieldCheck,
  AlertTriangle,
  Receipt,
  HelpCircle,
} from 'lucide-react-native';
import { mistToSui, getStatusColor, getStatusLabelKey } from '@/types';

export default function DashboardScreen() {
  const { address } = useWalletStore();
  const { contracts, loading } = useContracts(address);
  const [activeTab, setActiveTab] = useState('overview');
  const { colors, spacing, radius, fonts } = useTheme();
  const { t, language } = useTranslation();

  const TABS = useMemo(() => [
    { key: 'overview', label: t('db_tab_overview') },
    { key: 'jobs', label: t('db_tab_jobs') },
    { key: 'contracts', label: t('db_tab_contracts') },
  ], [t]);

  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  const myContracts = useMemo(() => {
    if (!address) return [];
    return contracts.filter(
      (c) => c.client === address || c.freelancer === address
    );
  }, [contracts, address]);

  const openJobs = useMemo(() => {
    return contracts
      .filter(
        (c) =>
          !c.freelancer ||
          c.freelancer ===
          '0x0000000000000000000000000000000000000000000000000000000000000000'
      )
      .slice(0, 6);
  }, [contracts]);

  const stats = useMemo(() => {
    const active = myContracts.filter((c) => c.status === 1).length;
    const disputed = myContracts.filter((c) => c.status === 3).length;
    const escrow = myContracts
      .filter((c) => c.status === 1)
      .reduce((acc, c) => acc + BigInt(c.total_budget), 0n);
    return { active, disputed, escrow: mistToSui(escrow, language) };
  }, [myContracts, language]);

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
          <TouchableOpacity
            onPress={() => router.push('/wallet' as any)}
            style={{ flex: 1, marginRight: 12 }}
            activeOpacity={0.7}
          >
            <Text
              style={styles.headerSubtitle}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {address ? `${address.slice(0, 8)}...${address.slice(-4)}` : t('not_connected')}
            </Text>
            <Text style={styles.title} numberOfLines={1}>{t('nav_home')}</Text>
          </TouchableOpacity>
          <Button
            onPress={() => router.push('/contracts/new')}
            size="sm"
            style={styles.newBtn as any}
          >
            <Plus size={16} color={colors.primaryForeground} />
            <Text style={styles.newBtnText}>{t('db_create_contract')}</Text>
          </Button>
        </View>

        {/* Hızlı Erişim Kısayolları (Seçenek A Entegrasyonu) */}
        <View style={styles.quickAccessBar}>
          <TouchableOpacity
            style={styles.quickAccessBtn}
            onPress={() => router.push('/(tabs)/invoices' as any)}
            activeOpacity={0.7}
          >
            <Receipt size={14} color={colors.primary} />
            <Text style={styles.quickAccessText}>{t('db_archive')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickAccessBtn}
            onPress={() => router.push('/(tabs)/support' as any)}
            activeOpacity={0.7}
          >
            <HelpCircle size={14} color={colors.primary} />
            <Text style={styles.quickAccessText}>{t('db_support')}</Text>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.tabBtn, isActive && styles.tabBtnActive]}
                  onPress={() => setActiveTab(tab.key)}
                >
                  <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* ── KONSOL ÖZETİ ── */}
        {activeTab === 'overview' && (
          <View style={styles.section}>
            {/* Stats Grid */}
            <View style={styles.statsGrid}>
              {[
                { label: t('db_stat_active'), value: stats.active.toString(), Icon: Zap, accent: true },
                { label: t('db_stat_escrow'), value: stats.escrow, Icon: ShieldCheck, accent: false },
                { label: t('db_stat_disputes'), value: stats.disputed.toString(), Icon: AlertTriangle, accent: false },
              ].map(({ label, value, accent }) => (
                <View key={label} style={styles.statCard}>
                  <Text style={styles.statLabel}>{label}</Text>
                  <Text
                    style={[styles.statValue, accent ? styles.statValueAccent : null]}
                  >
                    {loading ? '—' : value}
                  </Text>
                </View>
              ))}
            </View>

            {/* Recent Contracts */}
            <View style={styles.tableCard}>
              <View style={styles.tableHeader}>
                <Text style={styles.tableTitle}>{t('db_recent_transactions')}</Text>
                <TouchableOpacity
                  style={styles.seeAllBtn}
                  onPress={() => setActiveTab('contracts')}
                >
                  <Text style={styles.seeAllText}>{t('all')}</Text>
                  <ArrowRight size={12} color={colors.primary} />
                </TouchableOpacity>
              </View>

              {loading ? (
                <View style={styles.emptyContainer}>
                  <ActivityIndicator color={colors.primary} size="small" />
                </View>
              ) : myContracts.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>{t('empty_contracts')}</Text>
                  <Button
                    onPress={() => router.push('/contracts/new')}
                    size="sm"
                    style={{ marginTop: 16 }}
                  >
                    {t('first_contract_btn')}
                  </Button>
                </View>
              ) : (
                myContracts.slice(0, 4).map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={styles.tableRow}
                    onPress={() => router.push(`/contracts/${c.id}` as any)}
                  >
                    <View style={styles.rowLeft}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {c.title}
                      </Text>
                      <Text style={styles.rowId}>
                        {c.id.slice(0, 14)}...
                      </Text>
                    </View>
                    <View style={styles.rowRight}>
                      <Text style={styles.rowAmount}>
                        {mistToSui(c.total_budget, language)} SUI
                      </Text>
                      <View
                        style={[
                          styles.badge,
                          {
                            borderColor: getStatusColor(c.status).border,
                            backgroundColor: getStatusColor(c.status).bg,
                            borderRadius: radius.xs,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            { color: getStatusColor(c.status).text, fontFamily: fonts.mono },
                          ]}
                        >
                          {t(getStatusLabelKey(c.status) as any)}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          </View>
        )}

        {/* ── İŞ FIRSATLARI ── */}
        {activeTab === 'jobs' && (
          <View style={styles.section}>
            {loading ? (
              <View style={styles.emptyContainer}>
                <ActivityIndicator color={colors.primary} size="small" />
              </View>
            ) : openJobs.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>{t('db_no_jobs')}</Text>
              </View>
            ) : (
              <View style={styles.marketplaceGrid}>
                {openJobs.map((job) => (
                  <TouchableOpacity
                    key={job.id}
                    style={styles.jobCard}
                    onPress={() => router.push(`/contracts/${job.id}` as any)}
                  >
                    <View style={styles.jobHeader}>
                      <Text style={styles.jobBudget}>
                        {mistToSui(job.total_budget, language)} SUI
                      </Text>
                      <ArrowRight size={16} color={colors.mutedForeground} />
                    </View>
                    <Text style={styles.jobTitle} numberOfLines={1}>
                      {job.title}
                    </Text>
                    <Text style={styles.jobDesc} numberOfLines={2}>
                      {job.description || t('exp_no_desc')}
                    </Text>
                    <Text style={styles.jobClient}>
                      {job.client.slice(0, 10)}...
                    </Text>
                  </TouchableOpacity>
                ))}
                {/* Daha fazla tile */}
                <TouchableOpacity
                  style={styles.moreCard}
                  onPress={() => router.push('/(tabs)/explore')}
                >
                  <Text style={styles.moreText}>{t('db_all_jobs')}</Text>
                  <ArrowRight size={16} color={colors.mutedForeground} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* ── GÜVENCELİ İŞLEMLER ── */}
        {activeTab === 'contracts' && (
          <View style={styles.section}>
            <View style={styles.tableCard}>
              {loading ? (
                <View style={styles.emptyContainer}>
                  <ActivityIndicator color={colors.primary} size="small" />
                </View>
              ) : myContracts.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>{t('db_no_contracts')}</Text>
                  <Button
                    onPress={() => router.push('/contracts/new')}
                    size="sm"
                    style={{ marginTop: 16 }}
                  >
                    {t('first_contract_btn')}
                  </Button>
                </View>
              ) : (
                myContracts.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={styles.tableRow}
                    onPress={() => router.push(`/contracts/${c.id}` as any)}
                  >
                    <View style={styles.rowLeft}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {c.title}
                      </Text>
                      <Text style={styles.rowId}>
                        {c.id.slice(0, 18)}...
                      </Text>
                    </View>
                    <View style={styles.rowRight}>
                      <Text style={styles.rowAmount}>
                        {mistToSui(c.total_budget, language)} SUI
                      </Text>
                      <View style={[styles.badge, { borderRadius: radius.xs }]}>
                        <Text style={[styles.badgeText, { fontFamily: fonts.mono, color: colors.foreground }]}>
                          {t(getStatusLabelKey(c.status) as any)}
                        </Text>
                      </View>
                      <ArrowRight size={14} color={colors.mutedForeground} />
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          </View>
        )}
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
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      paddingHorizontal: spacing['2xl'],
      paddingTop: 56,
      paddingBottom: spacing['2xl'],
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerSubtitle: {
      fontFamily: fonts.mono,
      fontSize: 9,
      color: colors.primary,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      marginBottom: 8,
    },
    title: {
      fontFamily: fonts.sans,
      fontSize: 36,
      fontWeight: '900',
      color: colors.foreground,
      letterSpacing: -1,
    },
    newBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      height: 40,
      flexShrink: 1,
    },
    newBtnText: {
      fontFamily: fonts.sans,
      fontSize: 12,
      fontWeight: '700',
      color: colors.primaryForeground,
    },
    quickAccessBar: {
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: spacing['2xl'],
      marginTop: 16,
      marginBottom: 8,
    },
    quickAccessBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      height: 40,
    },
    quickAccessText: {
      fontFamily: fonts.sans,
      fontSize: 12,
      fontWeight: '700',
      color: colors.foreground,
    },
    tabsContainer: {
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      paddingHorizontal: spacing['2xl'],
    },
    tabBtn: {
      paddingVertical: 16,
      paddingHorizontal: 16,
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
      marginRight: 8,
    },
    tabBtnActive: { borderBottomColor: colors.primary },
    tabText: {
      fontFamily: fonts.sans,
      fontSize: 14,
      color: colors.mutedForeground,
    },
    tabTextActive: { color: colors.primary, fontWeight: '700' },
    section: { padding: spacing['2xl'], gap: 24 },
    statsGrid: {
      flexDirection: 'row',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      overflow: 'hidden',
    },
    statCard: {
      flex: 1,
      padding: spacing.xl,
      borderRightWidth: 1,
      borderRightColor: colors.border,
      alignItems: 'flex-start',
    },
    statLabel: {
      fontFamily: fonts.mono,
      fontSize: 8,
      color: colors.mutedForeground,
      marginBottom: 8,
    },
    statValue: {
      fontFamily: fonts.mono,
      fontSize: 24,
      fontWeight: '900',
      color: colors.foreground,
    },
    statValueAccent: { color: colors.primary },
    tableCard: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      overflow: 'hidden',
    },
    tableHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    tableTitle: {
      fontFamily: fonts.mono,
      fontSize: 9,
      color: colors.mutedForeground,
      letterSpacing: 1.5,
    },
    seeAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    seeAllText: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.primary,
    },
    emptyContainer: { paddingVertical: 48, alignItems: 'center', justifyContent: 'center' },
    emptyText: { fontFamily: fonts.mono, fontSize: 12, color: colors.mutedForeground, textAlign: 'center', paddingHorizontal: 20 },
    tableRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    rowLeft: { flex: 1, marginRight: 16 },
    rowTitle: { fontFamily: fonts.sans, fontSize: 15, fontWeight: '700', color: colors.foreground, marginBottom: 4 },
    rowId: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground },
    rowRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rowAmount: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '700', color: colors.primary },
    badge: { borderWidth: 1, borderColor: colors.border, paddingHorizontal: 8, paddingVertical: 4 },
    badgeText: { fontSize: 9 },
    marketplaceGrid: { gap: 16 },
    jobCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: spacing.xl,
      gap: 8,
    },
    jobHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    jobBudget: { fontFamily: fonts.mono, fontSize: 18, fontWeight: '900', color: colors.primary },
    jobTitle: { fontFamily: fonts.sans, fontSize: 16, fontWeight: '700', color: colors.foreground },
    jobDesc: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedForeground, lineHeight: 18 },
    jobClient: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground, marginTop: 8 },
    moreCard: {
      borderWidth: 1,
      borderColor: colors.border,
      borderStyle: 'dashed',
      borderRadius: radius.lg,
      padding: spacing['2xl'],
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
    },
    moreText: { fontFamily: fonts.mono, fontSize: 12, color: colors.mutedForeground },
  });
