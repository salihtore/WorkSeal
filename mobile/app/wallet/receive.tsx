/**
 * Slush Wallet Receive SUI / Live Dynamically Generated QR Code
 */

import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import { router } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { useWalletStore } from '@/lib/wallet-store';
import AppBackground from '@/components/AppBackground';
import Button from '@/components/ui/Button';
import { ChevronLeft, Copy, Share2, Check } from 'lucide-react-native';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/hooks/use-translation';

export default function WalletReceiveScreen() {
  const { colors, spacing, radius, fonts } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  const { address } = useWalletStore();
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!address) return;
    Alert.alert(t('wallet_receive_alert_title'), t('wallet_receive_alert_desc') + address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShare = async () => {
    if (!address) return;
    try {
      await Share.share({
        message: `${t('wallet_receive_share_msg')}${address}`,
        title: t('wallet_receive_share_title'),
      });
    } catch (error: any) {
      Alert.alert(t('wallet_receive_share_err'), error?.message);
    }
  };

  const qrValue = address || 'https://workseal.xyz/wallet';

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
            <Text style={styles.title}>{t('wallet_receive_title')}</Text>
          </View>
        </View>

        <View style={styles.section}>
          {/* QR Kod Kartı */}
          <View style={styles.qrCard}>
            <View style={styles.qrHeader}>
              <Text style={styles.qrTitle}>{t('wallet_receive_qr_title')}</Text>
              <Text style={styles.qrSub}>{t('wallet_receive_qr_sub')}</Text>
            </View>

            <View style={styles.qrBoxOuter}>
              <View style={styles.qrBoxInner}>
                <QRCode
                  value={qrValue}
                  size={200}
                  color={colors.primary}
                  backgroundColor={colors.card}
                />
                <View style={styles.qrCenterLogo}>
                  <Text style={styles.qrLogoText}>SUI</Text>
                </View>
              </View>
            </View>

            <View style={styles.addressBox}>
              <Text style={styles.addressLabel}>{t('wallet_receive_wallet_label')}</Text>
              <Text style={styles.addressValue} selectable>
                {address || t('wallet_receive_not_connected')}
              </Text>
            </View>

            <View style={styles.buttonsRow}>
              <Button
                onPress={handleCopy}
                variant="outline"
                style={styles.btnHalf as any}
              >
                {copied ? (
                  <>
                    <Check size={16} color={colors.emerald} />
                    <Text style={[styles.btnText, { color: colors.emerald }]}>{t('wallet_receive_btn_copied')}</Text>
                  </>
                ) : (
                  <>
                    <Copy size={16} color={colors.foreground} />
                    <Text style={styles.btnText}>{t('wallet_receive_btn_copy')}</Text>
                  </>
                )}
              </Button>

              <Button onPress={handleShare} style={styles.btnHalf as any}>
                <Share2 size={16} color={colors.background} />
                <Text style={styles.btnTextPrimary}>{t('wallet_receive_btn_share')}</Text>
              </Button>
            </View>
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
    section: { padding: spacing['2xl'], alignItems: 'center' },
    qrCard: {
      borderRadius: radius.lg,
      width: '100%',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing['2xl'],
      alignItems: 'center',
      gap: 28,
    },
    qrHeader: { alignItems: 'center', gap: 6 },
    qrTitle: { fontFamily: fonts.mono, fontSize: 11, color: colors.primary, letterSpacing: 2, fontWeight: '700' },
    qrSub: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedForeground },
    qrBoxOuter: {
      borderRadius: radius.md,
      padding: 20,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    qrBoxInner: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
    qrCenterLogo: {
      borderRadius: radius.md,
      position: 'absolute',
      width: 48,
      height: 48,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    qrLogoText: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '900', color: colors.primary },
    addressBox: { width: '100%', alignItems: 'center', gap: 8, paddingHorizontal: 10 },
    addressLabel: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground, letterSpacing: 2 },
    addressValue: { fontFamily: fonts.mono, fontSize: 11, color: colors.foreground, textAlign: 'center', lineHeight: 18 },
    buttonsRow: { flexDirection: 'row', gap: 12, width: '100%', marginTop: 8 },
    btnHalf: {
      borderRadius: radius.md, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    btnText: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '700', color: colors.foreground },
    btnTextPrimary: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '700', color: colors.background },
  });
