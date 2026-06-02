import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { router, useRootNavigationState } from 'expo-router';
import { Shield, Zap, FileText, Lock } from 'lucide-react-native';

import AppBackground from '@/components/AppBackground';

import {
  GOOGLE_CLIENT_ID,
  prepareZkLoginSession,
  completeZkLogin,
  type ZkPreparedSession,
} from '@/lib/zklogin';
import { useWalletStore } from '@/lib/wallet-store';
import { useTheme } from '@/hooks/use-theme';

WebBrowser.maybeCompleteAuthSession();

const features = [
  { num: '01', title: 'Akıllı Mutabakat', desc: 'Blokzincire kazınmış, değiştirilemez sözleşmeler.', Icon: FileText },
  { num: '02', title: 'Güvenceli Escrow', desc: 'Ödemeler iş onaylanana kadar Sui ağında korunur.', Icon: Shield },
  { num: '03', title: 'Şeffaf İş Akışı', desc: 'Tüm aşamalar ve teslimatlar on-chain olarak belgelenir.', Icon: Zap },
  { num: '04', title: 'Anlık Hak Ediş', desc: 'İş onayı ile birlikte fonlar anında cüzdana aktarılır.', Icon: Lock },
];

export default function LoginScreen() {
  const rootNavigationState = useRootNavigationState();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState<string>('');
  const preparedRef = useRef<ZkPreparedSession | null>(null);
  const { setAddress, isConnected } = useWalletStore();
  const { colors, spacing, radius, fonts } = useTheme();

  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  useEffect(() => {
    if (!rootNavigationState?.key) return;

    const timer = setTimeout(() => {
      if (isConnected) {
        router.replace('/(tabs)/dashboard');
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [isConnected, rootNavigationState?.key]);

  useEffect(() => {
    if (preparedRef.current) return;
    prepareZkLoginSession()
      .then((prepared) => {
        preparedRef.current = prepared;
        setNonce(prepared.nonce);
        console.log('[Login] Nonce hazır (Raw):', prepared.nonce);
      })
      .catch((e) => {
        console.error('[Login] Nonce hazırlama hatası:', e);
        setError('Ağ hatası: Sui Testnet ağına bağlanılamadı.');
      });
  }, []);

  const handleLogin = async () => {
    if (!nonce || !preparedRef.current) {
      setError('Kriptografik anahtarlar hazırlanıyor, lütfen bekleyin...');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const returnUrl = Linking.createURL('auth');
      const redirectUri = `https://redirectmeto.com/${returnUrl}`;
      console.log('\n[Google Yönlendirme URI]:\n', redirectUri, '\n');

      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&response_type=id_token&redirect_uri=${encodeURIComponent(redirectUri)}&scope=openid%20email%20profile&nonce=${nonce}`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, returnUrl);

      if (result.type === 'success' && result.url) {
        const urlParts = result.url.split('#');
        if (urlParts.length > 1) {
          const fragment = urlParts[1];
          const match = fragment.match(/id_token=([^&]+)/);
          const jwt = match ? match[1] : null;

          if (jwt) {
            console.log('[Login] JWT alındı, ZkLogin Proof süreci başlatılıyor...');
            const address = await completeZkLogin(jwt, preparedRef.current);
            await setAddress(address);
            router.replace('/(tabs)/dashboard');
          } else {
            setError('Yetkilendirme sunucusundan id_token alınamadı.');
          }
        } else {
          setError('Sunucu yanıt biçimi geçersiz.');
        }
      } else {
        setError(result.type === 'cancel' ? 'Giriş işlemi iptal edildi.' : 'Giriş başarısız.');
      }
    } catch (e: any) {
      console.error('[Login] OAuth Hatası:', e);
      setError(e.message || 'Yetkilendirme sırasında bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  const buttonReady = !!nonce && !isLoading;

  return (
    <View style={styles.container}>
      <AppBackground />
      <ScrollView
        style={[styles.scroll, { zIndex: 10 }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View style={styles.header}>
          <Text style={styles.logo}>
            Work<Text style={{ color: colors.primary }}>Seal</Text>
          </Text>
          <View style={styles.liveDot}>
            <View style={styles.dot} />
            <Text style={styles.liveText}>Sui Testnet · Aktif</Text>
          </View>
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>
            Freelance projelerinizi{'\n'}
            <Text style={styles.heroTitleAccent}>güvenceye alın.</Text>
          </Text>
          <Text style={styles.heroSub}>
            Sui Blockchain altyapısı üzerinde sıfır-bilgi kanıtı (zkLogin) korumalı cüzdan entegrasyonu, otomatik akıllı hak ediş sistemleri.
          </Text>
        </View>

        {/* Google Giriş Butonu */}
        <TouchableOpacity
          style={[styles.googleButton, !buttonReady && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={!buttonReady}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <>
              <ActivityIndicator color={colors.primaryForeground} size="small" />
              <Text style={styles.buttonText}>Proof Oluşturuluyor...</Text>
            </>
          ) : !nonce ? (
            <>
              <ActivityIndicator color={colors.primaryForeground} size="small" />
              <Text style={styles.buttonText}>Oturum Hazırlanıyor...</Text>
            </>
          ) : (
            <>
              <Text style={styles.googleIcon}>G</Text>
              <Text style={styles.buttonText}>Google ile Güvenli Giriş</Text>
            </>
          )}
        </TouchableOpacity>

        {isLoading && (
          <Text style={styles.hint}>
            Sıfır-Bilgi Kanıtı (Zero-Knowledge Proof) arka planda güvenle üretiliyor...
          </Text>
        )}

        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : null}

        <View style={styles.zkBadge}>
          <Text style={styles.zkBadgeText}>
            ZK-Login · Google Auth · Sui Smart Contracts
          </Text>
        </View>

        <View style={styles.divider} />

        {/* Özellikler */}
        <View style={styles.featuresSection}>
          <Text style={styles.sectionLabel}>NASIL ÇALIŞIR</Text>
          <Text style={styles.sectionTitle}>
            Kusursuz ve Şeffaf{'\n'}
            <Text style={styles.sectionTitleMuted}>güvence protokolü.</Text>
          </Text>
          <View style={styles.featuresGrid}>
            {features.map(({ num, title, desc, Icon }) => (
              <View key={num} style={styles.featureCard}>
                <Text style={styles.featureNum}>{num}</Text>
                <Icon
                  size={20}
                  color={colors.primary}
                  style={{ marginTop: 8, marginBottom: 6 }}
                />
                <Text style={styles.featureTitle}>{title}</Text>
                <Text style={styles.featureDesc}>{desc}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>© 2025 WorkSeal · Sui Protocol</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any, spacing: any, radius: any, fonts: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    scroll: {
      flex: 1,
    },
    content: {
      paddingTop: 60,
      paddingBottom: 40,
    },
    header: {
      alignItems: 'center',
      paddingHorizontal: 24,
      marginBottom: 32,
    },
    logo: {
      fontFamily: fonts.sans,
      fontSize: 32,
      fontWeight: '900',
      color: colors.foreground,
      letterSpacing: -1,
      marginBottom: 12,
    },
    liveDot: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.emerald,
    },
    liveText: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.emerald,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      fontWeight: '700',
    },
    hero: {
      alignItems: 'center',
      paddingHorizontal: 24,
      marginBottom: 40,
    },
    heroTitle: {
      fontFamily: fonts.sans,
      fontSize: 36,
      fontWeight: '900',
      color: colors.foreground,
      letterSpacing: -1.5,
      lineHeight: 42,
      textAlign: 'center',
      marginBottom: 16,
    },
    heroTitleAccent: {
      color: colors.primary,
      fontWeight: '300',
    },
    heroSub: {
      fontFamily: fonts.sans,
      fontSize: 13,
      color: colors.mutedForeground,
      textAlign: 'center',
      lineHeight: 20,
      maxWidth: 340,
    },
    googleButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      marginHorizontal: 24,
      backgroundColor: colors.primary,
      height: 52,
      borderRadius: radius.md,
      marginBottom: 12,
    },
    buttonDisabled: {
      opacity: 0.5,
    },
    googleIcon: {
      fontFamily: fonts.sans,
      fontSize: 18,
      fontWeight: '900',
      color: colors.primaryForeground,
    },
    buttonText: {
      fontFamily: fonts.sans,
      fontSize: 15,
      fontWeight: '700',
      color: colors.primaryForeground,
      letterSpacing: 0.3,
    },
    hint: {
      fontFamily: fonts.sans,
      fontSize: 11,
      color: colors.mutedForeground,
      textAlign: 'center',
      lineHeight: 16,
      paddingHorizontal: 24,
      marginBottom: 8,
    },
    errorText: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.destructive,
      textAlign: 'center',
      paddingHorizontal: 24,
      marginBottom: 8,
    },
    zkBadge: {
      alignItems: 'center',
      marginTop: 8,
      marginBottom: 4,
    },
    zkBadgeText: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.mutedForeground,
      letterSpacing: 0.5,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 40,
    },
    featuresSection: {
      paddingHorizontal: 24,
    },
    sectionLabel: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.primary,
      letterSpacing: 3,
      textTransform: 'uppercase',
      marginBottom: 12,
      fontWeight: '700',
    },
    sectionTitle: {
      fontFamily: fonts.sans,
      fontSize: 28,
      fontWeight: '900',
      color: colors.foreground,
      letterSpacing: -1,
      lineHeight: 34,
      marginBottom: 28,
    },
    sectionTitleMuted: {
      color: colors.mutedForeground,
      fontWeight: '300',
    },
    featuresGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 0,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      overflow: 'hidden',
    },
    featureCard: {
      width: '50%',
      backgroundColor: colors.card,
      padding: 20,
      borderWidth: 0.5,
      borderColor: colors.border,
    },
    featureNum: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.primary,
      letterSpacing: 2,
      fontWeight: '700',
    },
    featureTitle: {
      fontFamily: fonts.sans,
      fontSize: 14,
      fontWeight: '700',
      color: colors.foreground,
      marginBottom: 6,
    },
    featureDesc: {
      fontFamily: fonts.sans,
      fontSize: 12,
      color: colors.mutedForeground,
      lineHeight: 16,
    },
    footer: {
      alignItems: 'center',
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 8,
    },
    footerText: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.mutedForeground,
    },
  });