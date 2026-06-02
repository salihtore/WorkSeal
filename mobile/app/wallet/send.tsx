/**
 * Slush Wallet Send SUI screen
 */

import React, { useMemo, useState } from 'react';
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
import { router } from 'expo-router';
import { useWalletStore } from '@/lib/wallet-store';
import AppBackground from '@/components/AppBackground';
import Button from '@/components/ui/Button';
import { ChevronLeft, Send, Wallet, AlertTriangle } from 'lucide-react-native';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/hooks/use-translation';

export default function WalletSendScreen() {
  const { colors, spacing, radius, fonts } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  const { address, balance, transferSui } = useWalletStore();
  const { t } = useTranslation();
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const handleMax = () => {
    // Gaz için küçük bir miktar (0.01) bırak
    const curr = Number(balance.replace(',', '.'));
    const maxVal = Math.max(0, curr - 0.01).toFixed(2);
    setAmount(maxVal);
  };

  const handleSend = async () => {
    if (!recipient || recipient.length < 10) {
      Alert.alert(t('wallet_send_alert_error'), t('wallet_send_err_recipient'));
      return;
    }
    if (!amount || Number(amount.replace(',', '.')) <= 0) {
      Alert.alert(t('wallet_send_alert_error'), t('wallet_send_err_amount'));
      return;
    }

    setLoading(true);
    const success = await transferSui(recipient, amount);
    setLoading(false);

    if (success) {
      router.back();
    }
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
            <View style={styles.backIconBox}>
              <ChevronLeft size={16} color={colors.foreground} />
            </View>
            <Text style={styles.backText}>{t('back')}</Text>
          </TouchableOpacity>
          <View style={{ marginTop: 16 }}>
            <Text style={styles.title}>{t('wallet_send_title')}</Text>
          </View>
        </View>

        <View style={styles.section}>
          {/* Bakiye Özeti */}
          <View style={styles.balancePill}>
            <Wallet size={16} color={colors.primary} />
            <Text style={styles.balancePillText}>
              {t('wallet_send_available')}: <Text style={styles.balanceHighlight}>{balance} SUI</Text>
            </Text>
          </View>

          {/* Form Kartı */}
          <View style={styles.card}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t('wallet_send_recipient_label')}</Text>
              <TextInput
                style={styles.input}
                placeholder="0x..."
                placeholderTextColor={colors.mutedForeground}
                value={recipient}
                onChangeText={setRecipient}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.amountHeader}>
                <Text style={styles.label}>{t('wallet_send_amount_label')}</Text>
                <TouchableOpacity onPress={handleMax}>
                  <Text style={styles.maxText}>MAX</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.amountInputBox}>
                <TextInput
                  style={styles.amountInput}
                  placeholder="0.00"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="numeric"
                  value={amount}
                  onChangeText={setAmount}
                />
                <Text style={styles.unitText}>SUI</Text>
              </View>
            </View>

            <View style={styles.feeBox}>
              <View style={styles.feeRow}>
                <Text style={styles.feeLabel}>{t('wallet_send_fee_gas')}</Text>
                <Text style={styles.feeValue}>0.003 SUI</Text>
              </View>
              <View style={styles.feeRow}>
                <Text style={styles.feeLabel}>{t('wallet_send_fee_net')}</Text>
                <Text style={styles.feeValueNet}>Sui Testnet</Text>
              </View>
            </View>

            <Button
              onPress={handleSend}
              disabled={loading}
              style={{ marginTop: 12 }}
            >
              {loading ? (
                <ActivityIndicator color={colors.background} />
              ) : (
                <>
                  <Send size={16} color={colors.background} />
                  <Text style={styles.sendBtnText}>{t('wallet_send_btn_submit')}</Text>
                </>
              )}
            </Button>
          </View>

          {/* Uyarı Kutusu */}
          <View style={styles.warnBox}>
            <AlertTriangle size={20} color={colors.primary} />
            <Text style={styles.warnText}>
              {t('wallet_send_warn_desc')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any, spacing: any, radius: any, fonts: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { flex: 1 },
    scrollContent: { paddingBottom: 40 },
    header: {
      paddingHorizontal: spacing['2xl'],
      paddingTop: 56,
      paddingBottom: spacing['2xl'],
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    backBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      alignSelf: 'flex-start',
      marginBottom: 12,
    },
    backIconBox: {
      width: 32,
      height: 32,
      borderRadius: radius.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backText: {
      fontFamily: fonts.mono,
      fontSize: 11,
      fontWeight: '700',
      color: colors.mutedForeground,
      textTransform: 'uppercase',
      letterSpacing: 1.5,
    },
    title: {
      fontFamily: fonts.sans,
      fontSize: 36,
      fontWeight: '900',
      color: colors.foreground,
      letterSpacing: -1,
    },
    section: { padding: spacing['2xl'], gap: 20 },
    balancePill: {
      borderRadius: radius.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 12,
    },
    balancePillText: { fontFamily: fonts.mono, fontSize: 12, color: colors.mutedForeground },
    balanceHighlight: { color: colors.primary, fontWeight: '700' },
    card: {
      borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: spacing['2xl'], gap: 24 },
    inputGroup: { gap: 8 },
    label: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground, letterSpacing: 1.5 },
    input: {
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: 16,
      height: 48,
      fontFamily: fonts.mono,
      fontSize: 13,
      color: colors.foreground,
    },
    amountHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    maxText: { fontFamily: fonts.mono, fontSize: 11, color: colors.primary, fontWeight: '700' },
    amountInputBox: {
      borderRadius: radius.md,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: 16,
      height: 56,
    },
    amountInput: { flex: 1, fontFamily: fonts.sans, fontSize: 24, fontWeight: '700', color: colors.foreground },
    unitText: { fontFamily: fonts.mono, fontSize: 16, fontWeight: '700', color: colors.primary, marginLeft: 12 },
    feeBox: {
      borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(255,255,255,0.02)', padding: 16, gap: 8 },
    feeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    feeLabel: { fontFamily: fonts.mono, fontSize: 11, color: colors.mutedForeground },
    feeValue: { fontFamily: fonts.mono, fontSize: 11, color: colors.foreground, fontWeight: '700' },
    feeValueNet: { fontFamily: fonts.mono, fontSize: 11, color: colors.emerald, fontWeight: '700' },
    sendBtnText: { fontFamily: fonts.sans, fontSize: 14, fontWeight: '700', color: colors.background },
    warnBox: {
      borderRadius: radius.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      borderWidth: 1,
      borderColor: 'rgba(79,195,247,0.3)',
      backgroundColor: 'rgba(79,195,247,0.05)',
      padding: 16,
    },
    warnText: { flex: 1, fontFamily: fonts.mono, fontSize: 11, color: colors.foreground, lineHeight: 16 },
  });
