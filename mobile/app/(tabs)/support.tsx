/**
 * Support screen — Destek & Yardım Merkezi
 * Designed with dynamic themes, premium design tokens, glassmorphism, and soft rounded corners.
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  LayoutAnimation,
  Platform,
  UIManager,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';
import AppBackground from '@/components/AppBackground';
import Button from '@/components/ui/Button';
import {
  ArrowLeft,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Headphones,
  Shield,
  Zap,
} from 'lucide-react-native';

// Enable layout animation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface FAQItem {
  q: string;
  a: string;
  icon: React.ElementType;
}

const FAQS: FAQItem[] = [
  {
    q: 'WorkSeal güvence escrow havuzu nedir?',
    a: 'Müşteri işi başlattığında, belirlenen bütçe Sui Blockchain ağı üzerindeki güvenli bir akıllı sözleşmede kilitlenir. Proje teslim edilip müşteri onay verdiğinde fonlar otomatik olarak uzmanın cüzdanına aktarılır.',
    icon: Shield,
  },
  {
    q: 'Uyuşmazlık (Dispute) durumunda ne olur?',
    a: 'Eğer teslim edilen iş üzerinde mutabakata varılamazsa, taraflardan biri uyuşmazlık davası açabilir. Bu durumda sözleşme kilitlenir ve WorkSeal havuzundaki bağımsız hakemler kanıtları on-chain olarak inceleyip nihai kararı verir.',
    icon: HelpCircle,
  },
  {
    q: 'ZkLogin kullanarak giriş yapmanın avantajları nedir?',
    a: 'WorkSeal, Zero-Knowledge Proof (Sıfır-Bilgi Kanıtı) kullanarak Google hesabınızla şifre veya kelime grupları (seed phrases) olmadan, tamamen güvenli bir blokzincir cüzdanı oluşturmanızı sağlar. Kimliğiniz gizli kalır.',
    icon: Zap,
  },
  {
    q: 'İşlemler için gaz ücreti (Gas Fee) öder miyim?',
    a: 'Evet, Sui ağındaki her akıllı sözleşme işlemi için çok küçük miktarda (0.01 SUI\'den az) MIST gaz ücreti ödenir. Cüzdanınızda yeterli bakiye bulunduğundan emin olun.',
    icon: Headphones,
  },
];

export default function SupportCenterScreen() {
  const { colors, spacing, radius, fonts } = useTheme();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketBody, setTicketBody] = useState('');

  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  const toggleFaq = (index: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenFaq(openFaq === index ? null : index);
  };

  const handleSubmitTicket = () => {
    if (!ticketSubject.trim() || !ticketBody.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen destek talebi başlığı ve detaylı açıklama girin.');
      return;
    }
    Alert.alert(
      'Talep Gönderildi',
      'Destek talebiniz ve cüzdan imzanız başarıyla uyuşmazlık hakemleri havuzuna iletilmiştir. Talep Kodu: #WSL-SUP-' + Math.floor(1000 + Math.random() * 9000),
      [{ text: 'Tamam' }]
    );
    setTicketSubject('');
    setTicketBody('');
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
            <Text style={styles.headerSubtitle}>AKTİF ÇÖZÜM & YARDIM ORTAKLIĞI</Text>
            <Text style={styles.title}>Destek Merkezi</Text>
          </View>
        </View>

        <View style={styles.section}>
          {/* FAQ Accordion */}
          <View style={styles.card}>
            <Text style={styles.sectionHeaderTitle}>SIKÇA SORULAN SORULAR</Text>
            <View style={{ gap: 12, marginTop: 12 }}>
              {FAQS.map((faq, index) => {
                const isOpen = openFaq === index;
                const Icon = faq.icon;
                return (
                  <View key={index} style={[styles.faqRow, isOpen && styles.faqRowActive]}>
                    <TouchableOpacity
                      style={styles.faqHeader}
                      onPress={() => toggleFaq(index)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.faqTitleBox}>
                        <Icon size={16} color={colors.primary} />
                        <Text style={styles.faqQuestion}>{faq.q}</Text>
                      </View>
                      {isOpen ? (
                        <ChevronUp size={16} color={colors.mutedForeground} />
                      ) : (
                        <ChevronDown size={16} color={colors.mutedForeground} />
                      )}
                    </TouchableOpacity>
                    {isOpen && (
                      <View style={styles.faqAnswerBox}>
                        <Text style={styles.faqAnswer}>{faq.a}</Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </View>


          {/* Contact Support Ticket Form */}
          <View style={styles.card}>
            <Text style={styles.sectionHeaderTitle}>DESTEK TALEBİ OLUŞTUR</Text>
            <Text style={styles.cardSub}>Sorun giderilemedi mi? Sui imzanızı ekleyerek doğrudan teknik hakem heyetine bilet gönderin.</Text>

            <View style={styles.form}>
              <TextInput
                value={ticketSubject}
                onChangeText={setTicketSubject}
                placeholder="Talep Konusu veya Başlığı"
                placeholderTextColor={colors.mutedForeground}
                style={styles.input}
              />
              <TextInput
                value={ticketBody}
                onChangeText={setTicketBody}
                placeholder="Lütfen yaşadığınız teknik aksaklığı, sözleşme ID numarasını ve detayları açıklayın..."
                placeholderTextColor={colors.mutedForeground}
                multiline
                numberOfLines={4}
                style={[styles.input, styles.textarea]}
              />

              <Button
                onPress={handleSubmitTicket}
                size="md"
                fullWidth
                style={{ marginTop: 8 }}
              >
                Destek Talebini İmzala & İlet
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
    section: { padding: spacing['2xl'], gap: 20 },
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: spacing.xl,
      gap: 12,
    },
    sectionHeaderTitle: {
      fontFamily: fonts.mono,
      fontSize: 11,
      fontWeight: '900',
      color: colors.primary,
      letterSpacing: 1.5,
    },
    cardSub: {
      fontFamily: fonts.sans,
      fontSize: 12,
      color: colors.mutedForeground,
      lineHeight: 18,
    },
    faqRow: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      backgroundColor: colors.background,
      overflow: 'hidden',
    },
    faqRowActive: {
      borderColor: colors.primary,
    },
    faqHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    faqTitleBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
      marginRight: 12,
    },
    faqQuestion: {
      fontFamily: fonts.sans,
      fontSize: 13,
      fontWeight: '700',
      color: colors.foreground,
      flex: 1,
    },
    faqAnswerBox: {
      paddingHorizontal: 16,
      paddingBottom: 14,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 10,
    },
    faqAnswer: {
      fontFamily: fonts.sans,
      fontSize: 12,
      color: colors.mutedForeground,
      lineHeight: 18,
    },
    form: {
      gap: 12,
      marginTop: 8,
    },
    input: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: colors.foreground,
      fontFamily: fonts.sans,
      fontSize: 13,
    },
    textarea: {
      height: 100,
      textAlignVertical: 'top',
    },
  });
