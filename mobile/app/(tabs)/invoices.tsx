/**
 * Invoices screen — Dijital Fatura Arşivi & Ödeme Kanıtları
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
  Alert,
} from 'react-native';
import { useWalletStore } from '@/lib/wallet-store';
import { useContracts } from '@/hooks/use-contracts';
import { useTheme } from '@/hooks/use-theme';
import AppBackground from '@/components/AppBackground';
import Button from '@/components/ui/Button';
import { router } from 'expo-router';
import { Receipt, Search, Download, Copy, ArrowLeft } from 'lucide-react-native';
import { mistToSui, formatTimestamp } from '@/types';

export default function InvoicesScreen() {
  const { address } = useWalletStore();
  const { contracts, loading } = useContracts(address);
  const [search, setSearch] = useState('');
  const { colors, spacing, radius, fonts } = useTheme();

  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  const invoices = useMemo(() => {
    return contracts
      .flatMap((c) =>
        c.milestones
          .filter((m) => m.is_paid)
          .map((m, idx) => ({
            id: `WSL-${c.id.slice(0, 4)}-${idx + 1}`.toUpperCase(),
            contractId: c.id,
            contractTitle: `${c.title} - ${m.title}`,
            date: formatTimestamp(c.created_at),
            amount: `${mistToSui(m.amount)} SUI`,
            status: 'paid',
          }))
      )
      .filter(
        (inv) =>
          inv.id.includes(search.toUpperCase()) ||
          inv.contractTitle.toLowerCase().includes(search.toLowerCase())
      );
  }, [contracts, search]);

  const handleDownload = (id: string) => {
    Alert.alert('Fatura Arşivi', `${id} numaralı mutabakat faturası PDF formatında yerel depolamaya aktarılıyor...`);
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
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
            <ArrowLeft size={16} color={colors.foreground} />
            <Text style={styles.backText}>Geri Dön</Text>
          </TouchableOpacity>
          <View style={{ marginTop: 16 }}>
            <Text style={styles.headerSubtitle}>KRİPTOGRAFİK ÖDEME & BELGE KANITLARI</Text>
            <Text style={styles.title}>Arşiv</Text>
          </View>
        </View>

        <View style={styles.section}>
          {/* Subtitle & Search Bar */}
          <View style={styles.filterBar}>
            <Text style={styles.subtext}>
              Sui Blockchain üzerinde mutabakatı ve on-chain transferi başarıyla tamamlanmış sözleşmelere ait doğrulanmış makbuz arşiviniz.
            </Text>

            <View style={styles.searchBox}>
              <Search size={14} color={colors.mutedForeground} style={styles.searchIcon} />
              <TextInput
                placeholder="Fatura Numarası veya Başlık ile ara..."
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
              <Text style={styles.loadingSub}>BELGELER SENKRONİZE EDİLİYOR</Text>
            </View>
          ) : invoices.length > 0 ? (
            <View style={styles.tableCard}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View>
                  <View style={styles.tableHead}>
                    <Text style={[styles.thText, { width: 110 }]}>FATURA NO</Text>
                    <Text style={[styles.thText, { width: 160 }]}>MUTABAKAT ANLAŞMASI</Text>
                    <Text style={[styles.thText, { width: 100 }]}>ONAY TARİHİ</Text>
                    <Text style={[styles.thText, { width: 90, textAlign: 'right' }]}>TUTAR</Text>
                    <Text style={[styles.thText, { width: 80, textAlign: 'center' }]}>DURUM</Text>
                    <Text style={[styles.thText, { width: 90, textAlign: 'right' }]}>İŞLEM</Text>
                  </View>

                  {invoices.map((inv) => (
                    <View key={inv.id} style={styles.tableRow}>
                      <View style={[styles.tdIdBox, { width: 110 }]}>
                        <Receipt size={14} color={colors.mutedForeground} />
                        <Text style={styles.tdId}>{inv.id}</Text>
                        <TouchableOpacity onPress={() => Alert.alert('Kopyalandı', `${inv.id} kopyalandı.`)} activeOpacity={0.7}>
                          <Copy size={12} color={colors.mutedForeground} />
                        </TouchableOpacity>
                      </View>
                      <Text style={[styles.tdContract, { width: 160 }]} numberOfLines={1}>
                        {inv.contractTitle}
                      </Text>
                      <Text style={[styles.tdDate, { width: 100 }]}>{inv.date}</Text>
                      <Text style={[styles.tdAmount, { width: 90 }]}>{inv.amount}</Text>
                      <View style={[styles.tdStatusBox, { width: 80 }]}>
                        <View style={styles.badgePaid}>
                          <Text style={styles.badgePaidText}>ÖDENDİ</Text>
                        </View>
                      </View>
                      <View style={[styles.tdActionBox, { width: 90 }]}>
                        <TouchableOpacity
                          style={styles.downloadBtn}
                          onPress={() => handleDownload(inv.id)}
                          activeOpacity={0.7}
                        >
                          <Download size={12} color={colors.primary} />
                          <Text style={styles.downloadBtnText}>İndir</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>·</Text>
              <Text style={styles.emptyText}>Cüzdan adresinizle eşleşen onaylanmış bir ödeme makbuzu veya on-chain fatura kaydı bulunmuyor.</Text>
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
    backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
    backText: { fontFamily: fonts.sans, fontSize: 13, color: colors.foreground, fontWeight: '700' },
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
    section: { padding: spacing['2xl'], gap: 24 },
    filterBar: { gap: 16 },
    subtext: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, lineHeight: 20 },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      height: 40,
      paddingHorizontal: 12,
      borderRadius: radius.md,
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
    tableCard: { 
      borderWidth: 1, 
      borderColor: colors.border, 
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      overflow: 'hidden',
    },
    tableHead: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.background,
    },
    thText: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground },
    tableRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    tdIdBox: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    tdId: { fontFamily: fonts.mono, fontSize: 12, color: colors.foreground, fontWeight: '700' },
    tdContract: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedForeground },
    tdDate: { fontFamily: fonts.mono, fontSize: 11, color: colors.mutedForeground },
    tdAmount: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '700', color: colors.foreground, textAlign: 'right' },
    tdStatusBox: { alignItems: 'center', justifyContent: 'center' },
    badgePaid: { 
      backgroundColor: colors.emeraldBg, 
      borderWidth: 1, 
      borderColor: colors.emeraldBorder, 
      paddingHorizontal: 8, 
      paddingVertical: 4,
      borderRadius: radius.xs,
    },
    badgePaidText: { fontFamily: fonts.mono, fontSize: 9, color: colors.emerald, fontWeight: '700' },
    tdActionBox: { alignItems: 'flex-end', justifyContent: 'center' },
    downloadBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: radius.md,
    },
    downloadBtnText: { fontFamily: fonts.sans, fontSize: 10, color: colors.primary, fontWeight: '700' },
    emptyBox: { 
      borderWidth: 1, 
      borderColor: colors.border, 
      backgroundColor: colors.card, 
      paddingVertical: 80, 
      alignItems: 'center',
      borderRadius: radius.lg,
    },
    emptyIcon: { fontFamily: fonts.sans, fontSize: 48, fontWeight: '900', color: colors.border, marginBottom: 12 },
    emptyText: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedForeground, textAlign: 'center', paddingHorizontal: 20 },
  });
