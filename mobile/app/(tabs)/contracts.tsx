/**
 * Operations Hub: Contracts & Disputes (Akıllı Anlaşmalar & Uyuşmazlık Yönetimi)
 * Fully refactored to support dynamic themes, premium design tokens, and corporate terminology.
 */

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import Constants from 'expo-constants';

const getBackendUrl = () => {
  let localIp = 'localhost';
  if (Constants.expoConfig?.hostUri) {
    const host = Constants.expoConfig.hostUri.split(':')[0];
    if (host) {
      localIp = host;
    }
  }
  if ((localIp === 'localhost' || localIp === '127.0.0.1') && Platform.OS === 'android') {
    localIp = '10.0.2.2';
  }
  return `http://${localIp}:3001`;
};

const AI_BACKEND_URL = getBackendUrl();
import { router } from 'expo-router';
import { useWalletStore } from '@/lib/wallet-store';
import { useContracts } from '@/hooks/use-contracts';
import { useTheme } from '@/hooks/use-theme';
import AppBackground from '@/components/AppBackground';
import Button from '@/components/ui/Button';
import {
  ArrowRight,
  Search,
  Plus,
  AlertTriangle,
  Clock,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react-native';
import { mistToSui, getStatusColor, formatTimestamp, getStatusLabelKey } from '@/types';
import { useTranslation } from '@/hooks/use-translation';

const SUB_TABS_CONFIG = [
  { key: 'all', labelKey: 'con_tab_all' },
  { key: 'active', labelKey: 'con_tab_active' },
  { key: 'pending', labelKey: 'con_tab_pending' },
  { key: 'completed', labelKey: 'con_tab_completed' },
] as const;

// ── AI Arbitrator Status Badge ──────────────────────────────────────────────
const DECISION_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  RESUME:          { bg: 'rgba(59,130,246,0.12)', text: '#60A5FA', label: 'AI: Resumed' },
  FREELANCER_WINS: { bg: 'rgba(52,211,153,0.12)', text: '#34D399', label: 'AI: Freelancer Won' },
  CLIENT_WINS:     { bg: 'rgba(251,191,36,0.12)', text: '#FBBF24', label: 'AI: Client Won' },
};

function AiStatusBadge({ contractId, colors, fonts }: { contractId: string; colors: any; fonts: any }) {
  const [status, setStatus] = useState<string>('not_started');
  const [decision, setDecision] = useState<string | null>(null);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`${AI_BACKEND_URL}/api/dispute-analysis?contractId=${contractId}`);
      if (!res.ok) return;
      const data = await res.json();
      setStatus(data.status);
      setDecision(data.decision);
    } catch {
      // Backend not reachable — silently ignore
    }
  }, [contractId]);

  useEffect(() => {
    poll();
    const interval = setInterval(poll, 6000);
    return () => clearInterval(interval);
  }, [poll]);

  if (status === 'not_started') return null;

  if (status === 'analyzing') {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
        <ActivityIndicator size={10} color='#4FC3F7' />
        <Text style={{ fontFamily: fonts.mono, fontSize: 9, color: '#4FC3F7', letterSpacing: 1 }}>
          AI ANALYZING...
        </Text>
      </View>
    );
  }

  if (status === 'completed' && decision && DECISION_COLORS[decision]) {
    const meta = DECISION_COLORS[decision];
    return (
      <View style={{
        marginTop: 8,
        alignSelf: 'flex-start',
        backgroundColor: meta.bg,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 4,
      }}>
        <Text style={{ fontFamily: fonts.mono, fontSize: 9, color: meta.text, fontWeight: '700' }}>
          {meta.label}
        </Text>
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={{ marginTop: 6 }}>
        <Text style={{ fontFamily: fonts.mono, fontSize: 9, color: colors.destructive }}>AI: Analysis failed</Text>
      </View>
    );
  }

  return null;
}

export default function OperationsContractsScreen() {
  const { address } = useWalletStore();
  const { contracts, loading } = useContracts(address);
  const { t, language } = useTranslation();
  const [activeSection, setActiveSection] = useState<'contracts' | 'disputes'>('contracts');
  const [search, setSearch] = useState('');
  const [contractSubTab, setContractSubTab] = useState<'all' | 'active' | 'pending' | 'completed'>('all');
  const { colors, spacing, radius, fonts } = useTheme();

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

  const searchedContracts = useMemo(() => {
    return myContracts.filter(
      (c) =>
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.id.toLowerCase().includes(search.toLowerCase())
    );
  }, [myContracts, search]);

  const filteredContracts = useMemo(() => {
    switch (contractSubTab) {
      case 'active':
        return searchedContracts.filter((c) => c.status === 1);
      case 'pending':
        return searchedContracts.filter((c) => c.status === 0);
      case 'completed':
        return searchedContracts.filter((c) => c.status === 2);
      default:
        return searchedContracts;
    }
  }, [searchedContracts, contractSubTab]);

  // Anlaşmazlık verileri
  const myDisputes = useMemo(() => {
    return myContracts.filter((c) => c.status === 3);
  }, [myContracts]);

  const hasDisputes = myDisputes.length > 0;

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
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={styles.headerSubtitle} numberOfLines={1}>{t('con_subtitle')}</Text>
            <Text style={styles.title} numberOfLines={1}>{t('con_title')}</Text>
          </View>
          <Button
            onPress={() => router.push('/contracts/new' as any)}
            size="sm"
            style={styles.newBtn as any}
          >
            <Plus size={16} color={colors.primaryForeground} />
            <Text style={styles.newBtnText}>{t('con_new_btn')}</Text>
          </Button>
        </View>

        {/* ── ÜST KATEGORİ SEKMELERİ (MUTABAKATLAR | UYUŞMAZLIKLAR) ── */}
        <View style={styles.mainTabsContainer}>
          <TouchableOpacity
            style={[styles.mainTabBtn, activeSection === 'contracts' && styles.mainTabActive]}
            onPress={() => setActiveSection('contracts')}
            activeOpacity={0.7}
          >
            <Text style={[styles.mainTabLabel, activeSection === 'contracts' && styles.mainTabLabelActive]}>
              {t('con_main_tab_active_contracts')} ({myContracts.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.mainTabBtn, activeSection === 'disputes' && styles.mainTabActive]}
            onPress={() => setActiveSection('disputes')}
            activeOpacity={0.7}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.mainTabLabel, activeSection === 'disputes' && styles.mainTabLabelActive]}>
                {t('con_main_tab_disputes')} ({myDisputes.length})
              </Text>
              {hasDisputes && <View style={styles.disputeDot} />}
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          {/* ── BÖLÜM 1: MUTABAKATLARIM ── */}
          {activeSection === 'contracts' && (
            <View style={{ gap: 20 }}>
              {/* Filter Bar */}
              <View style={styles.filterBar}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.tabsScroll}
                  contentContainerStyle={styles.tabsScrollContent}
                >
                  <View style={styles.tabsBox}>
                    {SUB_TABS_CONFIG.map((tab, idx) => {
                      const isActive = contractSubTab === tab.key;
                      const isFirst = idx === 0;
                      const isLast = idx === SUB_TABS_CONFIG.length - 1;
                      return (
                        <TouchableOpacity
                          key={tab.key}
                          style={[
                            styles.tabBtn,
                            isActive && styles.tabBtnActive,
                            isFirst && {
                              borderTopLeftRadius: radius.md - 1,
                              borderBottomLeftRadius: radius.md - 1,
                            },
                            isLast && {
                              borderTopRightRadius: radius.md - 1,
                              borderBottomRightRadius: radius.md - 1,
                              borderRightWidth: 0,
                            },
                          ]}
                          onPress={() => setContractSubTab(tab.key)}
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
                    placeholder={t('con_search_placeholder')}
                    placeholderTextColor={colors.mutedForeground}
                    value={search}
                    onChangeText={setSearch}
                    style={styles.searchInput}
                  />
                </View>
              </View>

              {/* Table */}
              {loading ? (
                <View style={styles.emptyContainer}>
                  <ActivityIndicator color={colors.primary} size="large" />
                  <Text style={styles.loadingSub}>{t('con_sync')}</Text>
                </View>
              ) : filteredContracts.length > 0 ? (
                <View style={styles.tableCard}>
                  {filteredContracts.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={styles.tableRow}
                      onPress={() => router.push(`/contracts/${c.id}` as any)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.rowLeft}>
                        <Text style={styles.rowTitle} numberOfLines={1}>
                          {c.title}
                        </Text>
                        <View style={styles.rowSub}>
                          <Text style={styles.rowId}>{c.id.slice(0, 18)}...</Text>
                          <Text style={styles.rowDot}>·</Text>
                          <Text style={styles.rowRole}>
                            {c.client === address ? t('con_role_client') : `${t('con_role_other_client')}: ${c.client.slice(0, 6)}...`}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.rowRight}>
                        <Text style={styles.rowAmount}>{mistToSui(c.total_budget, language)} SUI</Text>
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
                          <Text style={[styles.badgeText, { color: getStatusColor(c.status).text }]}>
                            {t(getStatusLabelKey(c.status) as any)}
                          </Text>
                        </View>
                        <ArrowRight size={14} color={colors.mutedForeground} />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyIcon}>·</Text>
                  <Text style={styles.emptyText}>{t('con_empty')}</Text>
                  <Button onPress={() => router.push('/contracts/new' as any)} size="sm">
                    {t('con_create_first_btn')}
                  </Button>
                </View>
              )}
            </View>
          )}

          {/* ── BÖLÜM 2: ANLAŞMAZLIK MERKEZİ (SORUNLAR) ── */}
          {activeSection === 'disputes' && (
            <View style={{ gap: 20 }}>
              {loading ? (
                <View style={styles.emptyContainer}>
                  <ActivityIndicator color={colors.destructive} size="large" />
                  <Text style={styles.loadingSub}>{t('con_disputes_sync')}</Text>
                </View>
              ) : !hasDisputes ? (
                <View style={styles.allGoodBox}>
                  <View style={styles.checkIconBox}>
                    <CheckCircle2 size={32} color={colors.emerald} />
                  </View>
                  <Text style={styles.allGoodTitle}>{t('con_disputes_all_good_title')}</Text>
                  <Text style={styles.allGoodDesc}>{t('con_disputes_all_good_desc')}</Text>
                </View>
              ) : (
                <View style={styles.disputesCard}>
                  {myDisputes.map((contract) => {
                    const latestDispute =
                      contract.dispute_history?.[contract.dispute_history.length - 1];
                    return (
                      <TouchableOpacity
                        key={contract.id}
                        style={styles.disputeRow}
                        onPress={() => router.push(`/contracts/${contract.id}` as any)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.disputeLeft}>
                          <View style={styles.iconBox}>
                            <AlertTriangle size={24} color={colors.destructive} />
                          </View>
                          <View style={styles.disputeInfo}>
                            <View style={styles.rowTop}>
                              <Text style={styles.disputeTitle} numberOfLines={1}>
                                {contract.title}
                              </Text>
                              <View style={styles.badgeDispute}>
                                <Text style={styles.badgeDisputeText}>{t('con_dispute_arb_badge')}</Text>
                              </View>
                            </View>
                            <View style={styles.rowMeta}>
                              <Text style={styles.metaText}>ID: {contract.id.slice(0, 10)}...</Text>
                              <Text style={styles.metaDot}>·</Text>
                              <Clock size={10} color={colors.mutedForeground} />
                              <Text style={styles.metaText}>
                                {formatTimestamp(latestDispute?.timestamp || contract.created_at, language)}
                              </Text>
                            </View>
                            {latestDispute && (
                              <View style={styles.reasonBox}>
                                <Text style={styles.reasonText}>{latestDispute.reason || t('con_dispute_reason_default')}</Text>
                              </View>
                            )}
                            {/* ── AI Arbitrator Status Badge ── */}
                            <AiStatusBadge contractId={contract.id} colors={colors} fonts={fonts} />
                          </View>
                        </View>
                        <View style={styles.disputeRight}>
                          <Text style={styles.detailText}>{t('review')}</Text>
                          <ChevronRight size={14} color={colors.mutedForeground} />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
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
      letterSpacing: 2,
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
      borderRadius: radius.md,
      flexShrink: 1,
    },
    newBtnText: {
      fontFamily: fonts.sans,
      fontSize: 12,
      fontWeight: '700',
    },
    mainTabsContainer: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      paddingHorizontal: spacing['2xl'],
    },
    mainTabBtn: {
      paddingVertical: 16,
      paddingHorizontal: 20,
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
      marginRight: 16,
    },
    mainTabActive: { borderBottomColor: colors.primary },
    mainTabLabel: { fontFamily: fonts.sans, fontSize: 15, color: colors.mutedForeground, fontWeight: '500' },
    mainTabLabelActive: { color: colors.primary, fontWeight: '700' },
    disputeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.destructive },
    section: { padding: spacing['2xl'] },
    filterBar: { gap: 16 },
    tabsScroll: {
      flexGrow: 0,
      marginHorizontal: -spacing['2xl'],
    },
    tabsScrollContent: {
      paddingHorizontal: spacing['2xl'],
    },
    tabsBox: {
      flexDirection: 'row',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      borderRadius: radius.md,
      overflow: 'hidden',
    },
    tabBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRightWidth: 1, borderRightColor: colors.border },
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
    searchInput: { flex: 1, fontFamily: fonts.mono, fontSize: 12, color: colors.foreground },
    emptyContainer: { paddingVertical: 80, alignItems: 'center', gap: 12 },
    loadingSub: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground, letterSpacing: 2 },
    tableCard: { 
      borderWidth: 1, 
      borderColor: colors.border, 
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      overflow: 'hidden',
    },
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
    rowTitle: { fontFamily: fonts.sans, fontSize: 15, fontWeight: '700', color: colors.foreground, marginBottom: 6 },
    rowSub: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    rowId: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground },
    rowDot: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground },
    rowRole: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground },
    rowRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rowAmount: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '700', color: colors.primary },
    badge: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4 },
    badgeText: { fontFamily: fonts.mono, fontSize: 9, fontWeight: '700' },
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
    allGoodBox: { 
      borderWidth: 1, 
      borderColor: colors.border, 
      backgroundColor: colors.card, 
      paddingVertical: 80, 
      alignItems: 'center', 
      paddingHorizontal: 20,
      borderRadius: radius.lg,
    },
    checkIconBox: { 
      width: 64, 
      height: 64, 
      backgroundColor: colors.emeraldBg, 
      borderWidth: 1, 
      borderColor: colors.emeraldBorder, 
      alignItems: 'center', 
      justifyContent: 'center', 
      marginBottom: 24,
      borderRadius: radius.full,
    },
    allGoodTitle: { fontFamily: fonts.sans, fontSize: 24, fontWeight: '700', color: colors.foreground, marginBottom: 8 },
    allGoodDesc: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedForeground, textAlign: 'center', lineHeight: 18 },
    disputesCard: { 
      borderWidth: 1, 
      borderColor: colors.border, 
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      overflow: 'hidden',
    },
    disputeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.xl, borderBottomWidth: 1, borderBottomColor: colors.border },
    disputeLeft: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, gap: 16 },
    iconBox: { 
      width: 48, 
      height: 48, 
      backgroundColor: 'rgba(239,68,68,0.06)', 
      borderWidth: 1, 
      borderColor: 'rgba(239,68,68,0.12)', 
      alignItems: 'center', 
      justifyContent: 'center',
      borderRadius: radius.md,
    },
    disputeInfo: { flex: 1 },
    rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
    disputeTitle: { fontFamily: fonts.sans, fontSize: 16, fontWeight: '700', color: colors.foreground, flex: 1 },
    badgeDispute: { 
      backgroundColor: 'rgba(239,68,68,0.06)', 
      borderWidth: 1, 
      borderColor: 'rgba(239,68,68,0.12)', 
      paddingHorizontal: 8, 
      paddingVertical: 3,
      borderRadius: radius.xs,
    },
    badgeDisputeText: { fontFamily: fonts.mono, fontSize: 9, color: colors.destructive, fontWeight: '700' },
    rowMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metaText: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground },
    metaDot: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground },
    reasonBox: { 
      marginTop: 12, 
      padding: 12, 
      backgroundColor: 'rgba(239,68,68,0.03)', 
      borderWidth: 1, 
      borderColor: 'rgba(239,68,68,0.1)', 
      borderLeftWidth: 3, 
      borderLeftColor: colors.destructive,
      borderRadius: radius.xs,
    },
    reasonText: { fontFamily: fonts.mono, fontSize: 11, color: colors.foreground, lineHeight: 16 },
    disputeRight: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 16 },
    detailText: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedForeground, fontWeight: '700' },
  });
