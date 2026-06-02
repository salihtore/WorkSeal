/**
 * Integrated Wallet & Financial Hub (Slush Wallet + Escrow + Invoices)
 * Fully refactored to support dynamic themes, premium design tokens, and corporate terminology.
 */

import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useWalletStore } from '@/lib/wallet-store';
import { useContracts } from '@/hooks/use-contracts';
import { useTheme } from '@/hooks/use-theme';
import AppBackground from '@/components/AppBackground';
import {
  Send,
  QrCode,
  RefreshCw,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  Copy,
  Shield,
  LogOut,
  Receipt,
} from 'lucide-react-native';
import { mistToSui, formatTimestamp } from '@/types';

export default function WalletFinancialHubScreen() {
  const { address, balance, isSyncing, fetchBalance, disconnect } = useWalletStore();
  const { contracts, loading } = useContracts(address);
  const { colors, spacing, radius, fonts, shadow } = useTheme();

  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts, shadow),
    [colors, spacing, radius, fonts, shadow]
  );

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  const handleDisconnect = async () => {
    Alert.alert(
      'Bağlantıyı Sonlandır',
      'Sui cüzdanınız ile olan güvenli bağlantıyı kesmek istediğinize emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Bağlantıyı Kes',
          style: 'destructive',
          onPress: async () => {
            await disconnect();
            Alert.alert('Bağlantı Kesildi', 'Cüzdan bağlantısı başarıyla sonlandırıldı.');
          },
        },
      ]
    );
  };

  // Escrow ve finansal hesaplamalar
  let totalLocked = 0n;
  let totalReceived = 0n;
  let totalSent = 0n;
  const recentEscrowTx: any[] = [];

  if (address && contracts) {
    contracts.forEach((contract) => {
      const isClient = contract.client === address;
      const isFreelancer = contract.freelancer === address;

      contract.milestones.forEach((m, i) => {
        if (m.is_paid) {
          if (isClient) totalSent += BigInt(m.amount);
          if (isFreelancer) totalReceived += BigInt(m.amount);

          recentEscrowTx.push({
            id: `${contract.id.slice(0, 6)}-${i}`,
            contractId: contract.id,
            title: `${contract.title} - ${m.title}`,
            amount: mistToSui(m.amount),
            date: formatTimestamp(contract.created_at),
            type: isClient ? 'sent' : 'received',
            status: 'released',
          });
        } else if (contract.status === 1) {
          totalLocked += BigInt(m.amount);

          recentEscrowTx.push({
            id: `${contract.id.slice(0, 6)}-${i}`,
            contractId: contract.id,
            title: `${contract.title} - ${m.title}`,
            amount: mistToSui(m.amount),
            date: formatTimestamp(contract.created_at),
            type: 'locked',
            status: 'locked',
          });
        }
      });
    });
  }

  const approxUsd = (Number(balance.replace(',', '.')) * 3.5).toLocaleString('tr-TR', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });

  const handleCopy = () => {
    if (!address) return;
    Alert.alert('Cüzdan Adresi', 'Genel anahtar adresiniz panoya kopyalandı:\n\n' + address);
  };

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
            <Text style={styles.headerSubtitle} numberOfLines={1}>CÜZDAN & AKILLI GÜVENCE</Text>
            <Text style={styles.title} numberOfLines={1}>Cüzdanım</Text>
          </View>
          <TouchableOpacity
            style={[styles.refreshBtn, isSyncing && styles.refreshBtnSpin]}
            onPress={fetchBalance}
            disabled={isSyncing}
            activeOpacity={0.7}
          >
            <RefreshCw size={14} color={colors.primary} />
            <Text style={styles.refreshText}>{isSyncing ? 'Güncelleniyor' : 'Güncelle'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          {/* Varlık & Cüzdan Kartı - Glassmorphism style with double radial gradient simulation */}
          <View style={styles.heroCard}>
            <View style={styles.heroTop}>
              <TouchableOpacity 
                style={styles.addressPill} 
                onPress={handleCopy}
                activeOpacity={0.7}
              >
                <Wallet size={12} color={colors.primary} />
                <Text style={styles.addressText}>
                  {address ? `${address.slice(0, 8)}...${address.slice(-6)}` : 'Bağlı Değil'}
                </Text>
                <Copy size={12} color={colors.mutedForeground} />
              </TouchableOpacity>
              <View style={styles.netBadge}>
                <Text style={styles.netText}>SUI TESTNET</Text>
              </View>
            </View>

            <View style={styles.balanceBox}>
              <Text style={styles.balanceLabel}>TOPLAM KULLANILABİLİR PORTFÖY</Text>
              <Text style={styles.balanceValue}>
                {balance} <Text style={styles.balanceUnit}>SUI</Text>
              </Text>
              <Text style={styles.usdValue}>≈ ${approxUsd} USD</Text>
            </View>

            {/* Aksiyon Barı - Gönder, Al ve Arşiv Butonları */}
            <View style={styles.actionsGrid}>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => router.push('/wallet/send' as any)}
                activeOpacity={0.8}
              >
                <View style={styles.actionIconBox}>
                  <Send size={18} color={colors.primaryForeground} />
                </View>
                <Text style={styles.actionLabel}>Gönder</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => router.push('/wallet/receive' as any)}
                activeOpacity={0.8}
              >
                <View style={[styles.actionIconBox, styles.iconReceive]}>
                  <QrCode size={18} color={colors.primary} />
                </View>
                <Text style={styles.actionLabel}>Al</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => router.push('/(tabs)/invoices' as any)}
                activeOpacity={0.8}
              >
                <View style={[styles.actionIconBox, styles.iconReceive]}>
                  <Receipt size={18} color={colors.primary} />
                </View>
                <Text style={styles.actionLabel}>Arşiv</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── ESCROW DURUM ÖZETİ ── */}
          <View style={styles.subGrid}>
            <View style={styles.escrowStatCard}>
              <View style={styles.statTop}>
                <Shield size={14} color={colors.primary} />
                <Text style={styles.statSub}>GÜVENCE HESABINDA KİLİTLİ</Text>
              </View>
              <Text style={[styles.statVal, { color: colors.primary }]}>
                {mistToSui(totalLocked)} <Text style={styles.statUnit}>SUI</Text>
              </Text>
            </View>

            <View style={styles.escrowStatCard}>
              <View style={styles.statTop}>
                <ArrowDownLeft size={14} color={colors.emerald} />
                <Text style={styles.statSub}>ÇÖZÜLEN / ÖDENEN</Text>
              </View>
              <Text style={[styles.statVal, { color: colors.emerald }]}>
                {mistToSui(totalReceived)} <Text style={styles.statUnit}>SUI</Text>
              </Text>
            </View>
          </View>

          {/* ── MUTABAKAT & FİNANSAL HAREKETLER ── */}
          <View style={styles.historyCard}>
            <View style={styles.historyHeader}>
              <Text style={styles.historyTitle}>MUTABAKAT & FİNANSAL HAREKETLER</Text>
              <Text style={styles.historySub}>Akıllı Sözleşme Kilitleri & On-Chain Varlık Transferleri</Text>
            </View>

            {recentEscrowTx.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Cüzdanınızla ilişkilendirilmiş herhangi bir on-chain finansal hareket bulunmuyor.</Text>
              </View>
            ) : (
              <View style={styles.historyList}>
                {recentEscrowTx.slice(0, 5).map((tx, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.historyItem}
                    onPress={() => router.push(`/contracts/${tx.contractId}` as any)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.itemLeft}>
                      <View
                        style={[
                          styles.txIconBox,
                          tx.type === 'received' || tx.status === 'released'
                            ? { backgroundColor: colors.emeraldBg, borderColor: colors.emeraldBorder }
                            : tx.type === 'locked'
                              ? { backgroundColor: colors.blueBg, borderColor: colors.blueBorder }
                              : { backgroundColor: colors.accent, borderColor: colors.border },
                        ]}
                      >
                        {tx.type === 'received' || tx.status === 'released' ? (
                          <ArrowDownLeft size={16} color={colors.emerald} />
                        ) : tx.type === 'locked' ? (
                          <Shield size={16} color={colors.primary} />
                        ) : (
                          <ArrowUpRight size={16} color={colors.mutedForeground} />
                        )}
                      </View>
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text style={styles.txTitle} numberOfLines={1}>
                          {tx.title}
                        </Text>
                        <Text style={styles.txDate}>
                          {tx.date} · {tx.status === 'locked' ? 'Güvenceli Kilit' : 'Serbest Bırakıldı'}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={[
                        styles.txAmount,
                        tx.type === 'received' || tx.status === 'released'
                          ? { color: colors.emerald }
                          : tx.type === 'locked'
                            ? { color: colors.primary }
                            : { color: colors.mutedForeground },
                      ]}
                    >
                      {tx.type === 'sent' ? '-' : '+'}{tx.amount} SUI
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* ── CÜZDAN BAĞLANTISINI KES BUTONU ── */}
          {address ? (
            <View style={styles.disconnectBox}>
              <TouchableOpacity
                style={styles.disconnectBtn}
                onPress={handleDisconnect}
                activeOpacity={0.8}
              >
                <LogOut size={16} color="#ffffff" />
                <Text style={styles.disconnectText}>Cüzdan Bağlantısını Kes</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any, spacing: any, radius: any, fonts: any, shadow: any) =>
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
    titleAccent: { color: colors.primary },
    refreshBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.md,
      flexShrink: 1,
    },
    refreshBtnSpin: { opacity: 0.5 },
    refreshText: { 
      fontFamily: fonts.sans, 
      fontSize: 11, 
      color: colors.primary, 
      fontWeight: '700',
    },
    section: { padding: spacing['2xl'], gap: 20 },
    heroCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing['2xl'],
      borderRadius: radius.lg,
      gap: 24,
      ...shadow.primary,
    },
    heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    addressPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: radius.full,
    },
    addressText: { fontFamily: fonts.mono, fontSize: 11, color: colors.foreground, fontWeight: '700' },
    netBadge: { 
      backgroundColor: colors.emeraldBg, 
      borderWidth: 1, 
      borderColor: colors.emeraldBorder, 
      paddingHorizontal: 8, 
      paddingVertical: 4,
      borderRadius: radius.xs,
    },
    netText: { fontFamily: fonts.mono, fontSize: 9, color: colors.emerald, fontWeight: '700' },
    balanceBox: { alignItems: 'center', marginVertical: 12 },
    balanceLabel: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground, letterSpacing: 2, marginBottom: 8 },
    balanceValue: { fontFamily: fonts.sans, fontSize: 44, fontWeight: '900', color: colors.foreground, letterSpacing: -1 },
    balanceUnit: { fontSize: 22, color: colors.primary, fontWeight: '400' },
    usdValue: { fontFamily: fonts.mono, fontSize: 13, color: colors.mutedForeground, marginTop: 4 },
    actionsGrid: { 
      flexDirection: 'row', 
      justifyContent: 'space-around', 
      paddingTop: 20, 
      borderTopWidth: 1, 
      borderTopColor: colors.border,
    },
    actionBtn: { alignItems: 'center', gap: 8 },
    actionIconBox: {
      width: 48,
      height: 48,
      backgroundColor: colors.primary,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconReceive: { 
      backgroundColor: colors.accent, 
      borderWidth: 1, 
      borderColor: colors.border,
    },
    actionLabel: { fontFamily: fonts.sans, fontSize: 12, color: colors.foreground, fontWeight: '700' },
    subGrid: { flexDirection: 'row', gap: 16 },
    escrowStatCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.xl,
      borderRadius: radius.lg,
      gap: 10,
    },
    statTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    statSub: { fontFamily: fonts.mono, fontSize: 8, color: colors.mutedForeground, letterSpacing: 1 },
    statVal: { fontFamily: fonts.mono, fontSize: 20, fontWeight: '900' },
    statUnit: { fontSize: 12, color: colors.mutedForeground, fontWeight: '400' },
    historyCard: { 
      borderWidth: 1, 
      borderColor: colors.border, 
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      overflow: 'hidden',
    },
    historyHeader: { padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
    historyTitle: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground, letterSpacing: 2, marginBottom: 4 },
    historySub: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedForeground },
    historyList: {},
    historyItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1 },
    txIconBox: { 
      width: 40, 
      height: 40, 
      borderWidth: 1, 
      alignItems: 'center', 
      justifyContent: 'center',
      borderRadius: radius.md,
    },
    txTitle: { fontFamily: fonts.sans, fontSize: 15, fontWeight: '700', color: colors.foreground, marginBottom: 4 },
    txDate: { fontFamily: fonts.mono, fontSize: 11, color: colors.mutedForeground },
    txAmount: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '700' },
    emptyContainer: { padding: 40, alignItems: 'center' },
    emptyText: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedForeground, textAlign: 'center' },
    disconnectBox: { marginTop: 12, width: '100%', marginBottom: 20 },
    disconnectBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#ef4444',
      paddingVertical: 16,
      borderRadius: radius.md,
      gap: 10,
    },
    disconnectText: { fontFamily: fonts.sans, fontSize: 14, fontWeight: '700', color: '#ffffff', letterSpacing: 0.5 },
  });
