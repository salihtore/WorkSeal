/**
 * On-Chain Hakem Heyeti ve Anlaşmazlık Çözüm Odası
 * app/contracts/dispute/[id].tsx
 */

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { useWalletStore } from '@/lib/wallet-store';
import { useContracts } from '@/hooks/use-contracts';
import { useTransaction } from '@/hooks/use-transaction';
import AppBackground from '@/components/AppBackground';
import {
  ChevronLeft,
  Gavel,
  CheckCircle2,
  Send,
  Scale,
  Award,
  AlertOctagon,
  MessageSquare,
  Lock,
  Brain,
  RefreshCw,
  XCircle,
} from 'lucide-react-native';
import { useTheme } from '@/hooks/use-theme';
import { mistToSui, formatAddress, Message } from '@/types';
import { useTranslation } from '@/hooks/use-translation';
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

interface AiAnalysis {
  status: 'not_started' | 'analyzing' | 'completed' | 'error';
  decision: 'RESUME' | 'FREELANCER_WINS' | 'CLIENT_WINS' | null;
  reasoning: string | null;
  txDigest: string | null;
  analyzedAt: string | null;
  error: string | null;
}

const DECISION_META = {
  RESUME: {
    label: "Contract Resumed",
    labelTr: "Sözleşme Devam Ediyor",
    color: "#60A5FA",
    bg: "rgba(59,130,246,0.1)",
    borderColor: "rgba(59,130,246,0.2)",
  },
  FREELANCER_WINS: {
    label: "Freelancer Won",
    labelTr: "Freelancer Haklı",
    color: "#34D399",
    bg: "rgba(52,211,153,0.1)",
    borderColor: "rgba(52,211,153,0.2)",
  },
  CLIENT_WINS: {
    label: "Client Won",
    labelTr: "Müşteri Haklı",
    color: "#FBBF24",
    bg: "rgba(251,191,36,0.1)",
    borderColor: "rgba(251,191,36,0.2)",
  },
};

export default function DisputeRoomScreen() {
  const { colors, spacing, radius, fonts } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  const { id } = useLocalSearchParams<{ id: string }>();
  const { address } = useWalletStore();
  const { contracts, loading, fetchAllContracts } = useContracts(address);
  const { resolveDispute, sendMessage, sendPrivateMessage, isPending } = useTransaction();
  const { t, language } = useTranslation();

  const contract = contracts.find((c) => c.id === id) || null;
  const [msgContent, setMsgContent] = useState('');
  const [activeTab, setActiveTab] = useState<'general' | 'client_arb' | 'freelancer_arb'>('general');

  // AI analysis state
  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysis>({
    status: 'not_started',
    decision: null,
    reasoning: null,
    txDigest: null,
    analyzedAt: null,
    error: null,
  });
  const [aiPolling, setAiPolling] = useState(false);

  const fetchAiAnalysis = useCallback(async () => {
    try {
      const res = await fetch(`${AI_BACKEND_URL}/api/dispute-analysis?contractId=${id}`);
      if (!res.ok) return;
      const data: AiAnalysis = await res.json();
      setAiAnalysis(data);
      return data;
    } catch (err) {
      console.warn('[DisputeRoom] Failed to fetch AI analysis:', err);
    }
  }, [id]);

  useEffect(() => {
    if (contract?.status === 3) {
      fetchAiAnalysis();
    }
  }, [contract?.status, fetchAiAnalysis]);

  useEffect(() => {
    if (contract?.status !== 3 || aiAnalysis.status !== 'analyzing') return;

    setAiPolling(true);
    const interval = setInterval(async () => {
      const data = await fetchAiAnalysis();
      if (data && data.status !== 'analyzing') {
        clearInterval(interval);
        setAiPolling(false);
      }
    }, 4000);

    return () => {
      clearInterval(interval);
      setAiPolling(false);
    };
  }, [contract?.status, aiAnalysis.status, fetchAiAnalysis]);

  if (loading && !contract) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <AppBackground />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <View style={styles.backIconBox}>
              <ChevronLeft size={16} color={colors.foreground} />
            </View>
            <Text style={styles.backText}>{t('back')}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>{t('dis_loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!contract) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <AppBackground />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <View style={styles.backIconBox}>
              <ChevronLeft size={16} color={colors.foreground} />
            </View>
            <Text style={styles.backText}>{t('back')}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.center}>
          <AlertOctagon size={48} color={colors.destructive} />
          <Text style={styles.errorTitle}>{t('dis_not_found')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const userAddr = address?.toLowerCase() || '';
  const isClient = userAddr === contract.client.toLowerCase();
  const isFreelancer = !!contract.freelancer && userAddr === contract.freelancer.toLowerCase();
  const isArbitrator = !!contract.arbitrator && userAddr === contract.arbitrator.toLowerCase();

  let currentMessages: Message[] = [];
  if (activeTab === 'general') currentMessages = contract.messages || [];
  if (activeTab === 'client_arb') currentMessages = contract.client_arbitrator_messages || [];
  if (activeTab === 'freelancer_arb') currentMessages = contract.freelancer_arbitrator_messages || [];

  // Tab'a göre yetki kontrolü
  let canPost = false;
  let disabledReason = '';
  if (activeTab === 'general') {
    canPost = isClient || isFreelancer || isArbitrator;
    if (!canPost) disabledReason = t('det_chat_lock_general');
  } else if (activeTab === 'client_arb') {
    canPost = isClient || isArbitrator;
    if (!canPost) disabledReason = t('det_chat_lock_client_arb');
  } else if (activeTab === 'freelancer_arb') {
    canPost = isFreelancer || isArbitrator;
    if (!canPost) disabledReason = t('det_chat_lock_freelancer_arb');
  }

  const handleResolve = (winner: 'client' | 'freelancer') => {
    const winnerAddr = winner === 'client' ? contract.client : contract.freelancer;
    if (!winnerAddr) return;

    const confirmMsg = winner === 'client'
      ? t('dis_alert_confirm_client')
      : t('dis_alert_confirm_freelancer');

    Alert.alert(t('dis_alert_confirm_title'), `${confirmMsg}${t('dis_alert_confirm_suffix')}`, [
      { text: language === 'tr' ? 'Vazgeç' : 'Cancel', style: 'cancel' },
      {
        text: language === 'tr' ? 'Kararı İlet' : 'Submit Decision',
        style: 'destructive',
        onPress: async () => {
          try {
            await resolveDispute(contract.id, winnerAddr);
            Alert.alert(t('dis_alert_success_title'), t('dis_alert_success_desc'));
            router.back();
          } catch (e: any) {
            Alert.alert(t('wallet_send_alert_error'), e.message);
          }
        },
      },
    ]);
  };

  const handleSendMsg = async () => {
    if (!msgContent.trim()) return;
    try {
      if (activeTab === 'general') {
        const tag = isArbitrator ? '[HAKEM HEYETİ] ' : isClient ? '[MÜŞTERİ] ' : isFreelancer ? '[UZMAN] ' : '';
        await sendMessage(contract.id, tag + msgContent);
      } else if (activeTab === 'client_arb') {
        await sendPrivateMessage(contract.id, msgContent, 0); // 0: Client
      } else if (activeTab === 'freelancer_arb') {
        await sendPrivateMessage(contract.id, msgContent, 1); // 1: Freelancer
      }
      setMsgContent('');
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert(t('det_chat_err_send'), e.message);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppBackground />
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} disabled={isPending}>
            <View style={styles.backIconBox}>
              <ChevronLeft size={16} color={colors.foreground} />
            </View>
            <Text style={styles.backText}>{t('back')}</Text>
          </TouchableOpacity>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{t('dis_badge')}</Text>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Anlaşmazlık Özeti */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <View style={styles.summaryLeft}>
                <Text style={styles.summaryLabel}>{t('dis_summary_escrow')}</Text>
                <Text style={styles.summaryAmount}>{mistToSui(contract.total_budget, language)} SUI</Text>
              </View>
              <Gavel size={32} color={colors.primary} />
            </View>

            <View style={styles.reasonBox}>
              <Text style={styles.reasonLabel}>{t('dis_reason_label')}</Text>
              <Text style={styles.reasonText}>
                {contract.dispute_history?.[contract.dispute_history.length - 1]?.reason || t('con_dispute_reason_default')}
              </Text>
            </View>
          </View>

          {/* Taraflar Grid */}
          <View style={styles.partiesGrid}>
            <View style={styles.partyPill}>
              <Text style={styles.partyRole}>{t('dis_party_client')}</Text>
              <Text style={styles.partyAddr}>{formatAddress(contract.client)}</Text>
              {isClient && <Text style={styles.meTag}>{t('dis_me_tag')}</Text>}
            </View>

            <View style={styles.partyPill}>
              <Text style={styles.partyRole}>{t('dis_party_freelancer')}</Text>
              <Text style={styles.partyAddr}>{contract.freelancer ? formatAddress(contract.freelancer) : t('dis_party_freelancer_unassigned')}</Text>
              {isFreelancer && <Text style={styles.meTag}>{t('dis_me_tag')}</Text>}
            </View>

            <View style={[styles.partyPill, styles.partyPillArb]}>
              <View style={styles.arbHeader}>
                <Text style={styles.partyRoleArb}>{t('dis_party_arb')}</Text>
                <Award size={16} color={colors.primary} />
              </View>
              <Text style={styles.partyAddrArb}>
                {contract.arbitrator ? t('dis_party_arb_sys') : t('dis_party_arb_unassigned')}
              </Text>
              {isArbitrator && <Text style={styles.meTagArb}>{t('dis_me_tag_arb')}</Text>}
            </View>
          </View>

          {/* AI Arbitrator Analysis Card */}
          {contract.status === 3 && (
            <View style={styles.aiCard}>
              <View style={styles.aiHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Brain size={16} color="#4FC3F7" />
                  <Text style={styles.aiTitle}>
                    {language === 'tr' ? 'AI ARBITRATOR UYUŞMAZLIK RAPORU' : 'AI ARBITRATOR DISPUTE REPORT'}
                  </Text>
                </View>
                {aiPolling && <ActivityIndicator size="small" color="#4FC3F7" />}
              </View>

              {aiAnalysis.status === 'not_started' && (
                <Text style={styles.aiText}>
                  {language === 'tr' ? 'Yapay zeka uyuşmazlık analizi bekleniyor...' : 'Awaiting AI dispute analysis...'}
                </Text>
              )}

              {aiAnalysis.status === 'analyzing' && (
                <View style={styles.aiLoadingBox}>
                  <ActivityIndicator size="large" color="#4FC3F7" />
                  <Text style={styles.aiLoadingText}>
                    {language === 'tr' ? 'UYUŞMAZLIK ANALİZ EDİLİYOR...' : 'ANALYZING DISPUTE...'}
                  </Text>
                  <Text style={styles.aiSubText}>
                    {language === 'tr' 
                      ? 'Sözleşme detayları, yüklenen kanıtlar ve mesaj geçmişi Gemini yapay zekası tarafından inceleniyor.'
                      : 'Contract details, uploaded proofs, and chat history are being analyzed by Gemini AI.'}
                  </Text>
                </View>
              )}

              {aiAnalysis.status === 'completed' && (
                <View style={styles.aiCompletedBox}>
                  <View style={styles.aiRecommendationRow}>
                    <Text style={styles.aiRecLabel}>
                      {language === 'tr' ? 'AI KARAR TAVSİYESİ:' : 'AI DECISION RECOMMENDATION:'}
                    </Text>
                    {aiAnalysis.decision && DECISION_META[aiAnalysis.decision] && (
                      <View style={[
                        styles.aiDecisionBadge, 
                        { 
                          backgroundColor: DECISION_META[aiAnalysis.decision].bg,
                          borderColor: DECISION_META[aiAnalysis.decision].borderColor
                        }
                      ]}>
                        <Text style={[styles.aiDecisionText, { color: DECISION_META[aiAnalysis.decision].color }]}>
                          {language === 'tr' ? DECISION_META[aiAnalysis.decision].labelTr : DECISION_META[aiAnalysis.decision].label}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.aiReportBox}>
                    <Text style={styles.aiReportLabel}>
                      {language === 'tr' ? 'Gerekçeli Rapor:' : 'Reasoned Report:'}
                    </Text>
                    <View style={styles.aiReasoningContainer}>
                      <Text style={styles.aiReasoningText}>
                        {aiAnalysis.reasoning}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.aiFooter}>
                    <Text style={styles.aiFooterText}>
                      {language === 'tr' 
                        ? '* Rapor yapay zeka tavsiyesidir. Nihai karar insan hakem tarafından verilir.'
                        : '* Report is an AI recommendation. Final decision is made by the human arbiter.'}
                    </Text>
                    {aiAnalysis.analyzedAt && (
                      <Text style={styles.aiFooterDate}>
                        {new Date(aiAnalysis.analyzedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    )}
                  </View>
                </View>
              )}

              {aiAnalysis.status === 'error' && (
                <View style={styles.aiErrorBox}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <XCircle size={16} color={colors.destructive} />
                    <Text style={styles.aiErrorTitle}>
                      {language === 'tr' ? 'ANALİZ TAMAMLANAMADI' : 'ANALYSIS FAILED'}
                    </Text>
                  </View>
                  <Text style={styles.aiErrorText}>{aiAnalysis.error}</Text>
                  <TouchableOpacity style={styles.aiRetryBtn} onPress={fetchAiAnalysis}>
                    <RefreshCw size={14} color={colors.foreground} />
                    <Text style={styles.aiRetryBtnText}>
                      {language === 'tr' ? 'ANALİZİ YENİLE' : 'RETRY ANALYSIS'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {/* Hakem Aksiyon Paneli (Sadece Kullanıcı Hakem İse) */}
          {isArbitrator ? (
            <View style={styles.arbitrationPanel}>
              <Text style={styles.panelTitle}>{t('dis_panel_title')}</Text>
              <Text style={styles.panelDesc}>{t('dis_panel_desc')}</Text>

              <View style={styles.actionGrid}>
                <TouchableOpacity
                  style={[styles.btnAction, isPending && styles.btnDisabled]}
                  onPress={() => handleResolve('client')}
                  disabled={isPending}
                >
                  <CheckCircle2 size={18} color={colors.foreground} />
                  <Text style={styles.btnActionText}>{t('dis_btn_resolve_client')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.btnAction, isPending && styles.btnDisabled]}
                  onPress={() => handleResolve('freelancer')}
                  disabled={isPending}
                >
                  <CheckCircle2 size={18} color={colors.foreground} />
                  <Text style={styles.btnActionText}>{t('dis_btn_resolve_freelancer')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.waitingNotice}>
              <AlertOctagon size={18} color={colors.primary} />
              <Text style={styles.waitingNoticeText}>
                {t('dis_waiting_notice')}
              </Text>
            </View>
          )}

          {/* 3-SEKMELİ (TABBED) İLETİŞİM MERKEZİ */}
          <View style={styles.chatSection}>
            <View style={styles.chatHeader}>
              <MessageSquare size={16} color={colors.mutedForeground} />
              <Text style={styles.chatHeaderTitle}>{t('det_chat_title')}</Text>
            </View>

            {/* Sekme Butonları */}
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tabBtn, activeTab === 'general' && styles.tabBtnActive]}
                onPress={() => setActiveTab('general')}
              >
                <Text style={[styles.tabBtnText, activeTab === 'general' && styles.tabBtnTextActive]}>{t('det_chat_tab_general')}</Text>
              </TouchableOpacity>
              {(isClient || isArbitrator) && (
                <TouchableOpacity
                  style={[styles.tabBtn, activeTab === 'client_arb' && styles.tabBtnActive]}
                  onPress={() => setActiveTab('client_arb')}
                >
                  <Text style={[styles.tabBtnText, activeTab === 'client_arb' && styles.tabBtnTextActive]}>{t('det_chat_tab_client_arb')}</Text>
                </TouchableOpacity>
              )}
              {(isFreelancer || isArbitrator) && (
                <TouchableOpacity
                  style={[styles.tabBtn, activeTab === 'freelancer_arb' && styles.tabBtnActive]}
                  onPress={() => setActiveTab('freelancer_arb')}
                >
                  <Text style={[styles.tabBtnText, activeTab === 'freelancer_arb' && styles.tabBtnTextActive]}>{t('det_chat_tab_freelancer_arb')}</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.chatBox}>
              {currentMessages.length === 0 ? (
                <Text style={styles.emptyChatText}>
                  {activeTab === 'general' ? t('det_chat_empty_general') : t('det_chat_empty_private')}
                </Text>
              ) : (
                currentMessages.map((msg, idx) => {
                  const isMe = msg.sender.toLowerCase() === userAddr;
                  const isArbMsg = msg.content.startsWith('[HAKEM HEYETİ]') || msg.sender.toLowerCase() === contract.arbitrator?.toLowerCase();
                  const isClientMsg = msg.content.startsWith('[MÜŞTERİ]') || msg.sender.toLowerCase() === contract.client.toLowerCase();
                  const isFreelancerMsg = msg.content.startsWith('[UZMAN]') || msg.sender.toLowerCase() === contract.freelancer?.toLowerCase();

                  let bubbleStyle = styles.bubbleDefault;
                  let senderName = formatAddress(msg.sender);
                  let senderColor = colors.primary;

                  if (isArbMsg) {
                    bubbleStyle = styles.bubbleArb;
                    senderName = t('det_chat_sender_arb');
                    senderColor = colors.primary;
                  } else if (isClientMsg) {
                    bubbleStyle = styles.bubbleClient;
                    senderName = isMe ? t('dis_chat_sender_client_me') : t('dis_chat_sender_client');
                    senderColor = colors.foreground;
                  } else if (isFreelancerMsg) {
                    bubbleStyle = styles.bubbleFreelancer;
                    senderName = isMe ? t('dis_chat_sender_freelancer_me') : t('dis_chat_sender_freelancer');
                    senderColor = colors.foreground;
                  } else if (isMe) {
                    senderName = t('det_chat_sender_me');
                  }

                  const cleanContent = msg.content.replace(/^\[.*?\]\s*/, '');

                  return (
                    <View key={idx} style={[styles.msgContainer, isArbMsg ? styles.msgAlignCenter : isMe ? styles.msgAlignRight : styles.msgAlignLeft]}>
                      <View style={[styles.bubbleBase, bubbleStyle]}>
                        <Text style={[styles.bubbleSender, { color: senderColor }]}>{senderName}</Text>
                        <Text style={styles.bubbleText}>{cleanContent}</Text>
                        <Text style={styles.bubbleTime}>
                          {new Date(Number(msg.timestamp)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            {/* Mesaj Gönderme Çubuğu */}
            {canPost ? (
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  value={msgContent}
                  onChangeText={setMsgContent}
                  placeholder={
                    activeTab === 'general' ? t('det_chat_placeholder_general') : t('det_chat_placeholder_private')
                  }
                  placeholderTextColor={colors.mutedForeground}
                  editable={!isPending}
                />
                <TouchableOpacity
                  style={[styles.sendBtn, (!msgContent.trim() || isPending) && styles.btnDisabled]}
                  onPress={handleSendMsg}
                  disabled={!msgContent.trim() || isPending}
                >
                  {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Send size={18} color={colors.background} />}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.lockBox}>
                <Lock size={16} color={colors.mutedForeground} />
                <Text style={styles.lockText}>{disabledReason}</Text>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: any, spacing: any, radius: any, fonts: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
    loadingText: { fontFamily: fonts.sans, fontSize: 16, fontWeight: '600', color: colors.foreground },
    errorTitle: { fontFamily: fonts.sans, fontSize: 24, fontWeight: '900', color: colors.destructive },
    backBtnBox: {
      borderRadius: radius.md, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
    backBtnText: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '700', color: colors.foreground },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    backBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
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
    badge: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.xs },
    badgeText: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '900', color: colors.primary },
    scroll: { flex: 1 },
    scrollContent: { padding: 20, gap: 24, paddingBottom: 60 },
    summaryCard: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 20, gap: 16, borderRadius: radius.lg },
    summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    summaryLeft: { gap: 4 },
    summaryLabel: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '700', color: colors.mutedForeground, letterSpacing: 1 },
    summaryAmount: { fontFamily: fonts.mono, fontSize: 28, fontWeight: '900', color: colors.primary },
    reasonBox: { backgroundColor: 'rgba(255,255,255,0.02)', borderWidth: 1, borderColor: colors.border, padding: 14, gap: 6, borderRadius: radius.md },
    reasonLabel: { fontFamily: fonts.mono, fontSize: 10, fontWeight: '900', color: colors.mutedForeground },
    reasonText: { fontFamily: fonts.sans, fontSize: 14, color: colors.foreground, lineHeight: 20 },
    partiesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    partyPill: { flex: 1, minWidth: '45%', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 6, borderRadius: radius.md },
    partyPillArb: { width: '100%', borderColor: colors.primary, backgroundColor: 'rgba(79,195,247,0.03)' },
    partyRole: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '800', color: colors.mutedForeground },
    partyRoleArb: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '900', color: colors.primary },
    partyAddr: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '700', color: colors.foreground },
    partyAddrArb: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '700', color: colors.primary },
    arbHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    meTag: { alignSelf: 'flex-start', fontFamily: fonts.mono, fontSize: 10, fontWeight: '900', backgroundColor: colors.primary, color: colors.background, paddingHorizontal: 6, paddingVertical: 2, marginTop: 4, borderRadius: radius.xs },
    meTagArb: { alignSelf: 'flex-start', fontFamily: fonts.mono, fontSize: 10, fontWeight: '900', backgroundColor: colors.primary, color: colors.background, paddingHorizontal: 6, paddingVertical: 2, marginTop: 4, borderRadius: radius.xs },
    arbitrationPanel: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 20, gap: 16, borderRadius: radius.lg },
    panelTitle: { fontFamily: fonts.sans, fontSize: 18, fontWeight: '900', color: colors.foreground },
    panelDesc: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, lineHeight: 20 },
    actionGrid: { gap: 12 },
    btnAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 48, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
    btnActionText: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '900', color: colors.foreground },
    btnDisabled: { opacity: 0.5 },
    waitingNotice: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 16, borderRadius: radius.md },
    waitingNoticeText: { flex: 1, fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, lineHeight: 18 },
    chatSection: { gap: 12, marginTop: 10 },
    chatHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    chatHeaderTitle: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '700', color: colors.mutedForeground, letterSpacing: 1 },
    tabContainer: { flexDirection: 'row', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, overflow: 'hidden' },
    tabBtn: {
      flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
    tabBtnActive: { backgroundColor: colors.primary },
    tabBtnText: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '700', color: colors.mutedForeground },
    tabBtnTextActive: { color: colors.background, fontWeight: '900' },
    chatBox: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 16, minHeight: 250, gap: 14, borderRadius: radius.lg },
    emptyChatText: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, textAlign: 'center', marginTop: 50 },
    msgContainer: { width: '100%', marginVertical: 2 },
    msgAlignLeft: { alignItems: 'flex-start' },
    msgAlignRight: { alignItems: 'flex-end' },
    msgAlignCenter: { alignItems: 'center' },
    bubbleBase: { borderWidth: 1, padding: 14, maxWidth: '85%', minWidth: '60%', gap: 6, borderRadius: radius.md },
    bubbleDefault: { backgroundColor: colors.background, borderColor: colors.border },
    bubbleClient: { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: colors.border },
    bubbleFreelancer: { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: colors.border },
    bubbleArb: { backgroundColor: 'rgba(79,195,247,0.05)', borderColor: colors.primary, borderWidth: 1, width: '95%' },
    bubbleSender: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '900' },
    bubbleText: { fontFamily: fonts.sans, fontSize: 14, color: colors.foreground, lineHeight: 20 },
    bubbleTime: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground, alignSelf: 'flex-end' },
    inputRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
    input: {
      borderRadius: radius.md, flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, height: 50, paddingHorizontal: 16, fontFamily: fonts.sans, fontSize: 14, color: colors.foreground },
    sendBtn: {
      borderRadius: radius.md, width: 50, height: 50, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
    lockBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
    lockText: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, fontStyle: 'italic' },
    aiCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: 'rgba(79, 195, 247, 0.3)',
      padding: 16,
      borderRadius: radius.md,
      marginTop: 16,
      marginBottom: 16,
    },
    aiHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(79, 195, 247, 0.2)',
      paddingBottom: 10,
      marginBottom: 12,
    },
    aiTitle: {
      fontFamily: fonts.mono,
      fontSize: 11,
      fontWeight: '900',
      color: '#4FC3F7',
      letterSpacing: 1.2,
    },
    aiText: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: colors.mutedForeground,
      lineHeight: 18,
    },
    aiLoadingBox: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 16,
      gap: 10,
    },
    aiLoadingText: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: '#4FC3F7',
      fontWeight: '700',
      letterSpacing: 1,
    },
    aiSubText: {
      fontFamily: fonts.sans,
      fontSize: 11,
      color: colors.mutedForeground,
      textAlign: 'center',
      lineHeight: 16,
      paddingHorizontal: 16,
    },
    aiCompletedBox: {
      gap: 12,
    },
    aiRecommendationRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: 'rgba(0, 0, 0, 0.2)',
      padding: 10,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.05)',
      borderRadius: radius.sm,
    },
    aiRecLabel: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.mutedForeground,
    },
    aiDecisionBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.xs,
      borderWidth: 1,
    },
    aiDecisionText: {
      fontFamily: fonts.mono,
      fontSize: 10,
      fontWeight: '700',
    },
    aiReportBox: {
      gap: 6,
    },
    aiReportLabel: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.mutedForeground,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    aiReasoningContainer: {
      padding: 12,
      backgroundColor: 'rgba(5, 8, 16, 0.4)',
      borderWidth: 1,
      borderColor: 'rgba(79, 195, 247, 0.1)',
      borderRadius: radius.sm,
    },
    aiReasoningText: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: 'rgba(255, 255, 255, 0.8)',
      lineHeight: 18,
    },
    aiFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 4,
    },
    aiFooterText: {
      fontFamily: fonts.sans,
      fontSize: 9,
      color: colors.mutedForeground,
      flex: 1,
      marginRight: 8,
    },
    aiFooterDate: {
      fontFamily: fonts.mono,
      fontSize: 9,
      color: colors.mutedForeground,
    },
    aiErrorBox: {
      paddingVertical: 8,
    },
    aiErrorTitle: {
      fontFamily: fonts.mono,
      fontSize: 12,
      fontWeight: '700',
      color: colors.destructive,
    },
    aiErrorText: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.mutedForeground,
      marginBottom: 12,
      lineHeight: 16,
    },
    aiRetryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: 38,
      borderWidth: 1,
      borderColor: 'rgba(239, 68, 68, 0.2)',
      backgroundColor: 'rgba(239, 68, 68, 0.05)',
      borderRadius: radius.sm,
    },
    aiRetryBtnText: {
      fontFamily: fonts.mono,
      fontSize: 11,
      fontWeight: '700',
      color: colors.foreground,
    },
  });
