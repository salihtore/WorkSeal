/**
 * Akıllı Sözleşme Detay ve Escrow Yönetim Ekranı
 * app/contracts/[id].tsx
 */

import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import {
  ChevronLeft,
  CheckCircle,
  Clock,
  Send,
  Shield,
  User,
  AlertTriangle,
  Upload,
  XCircle,
  DollarSign,
  FileText,
  Lock,
} from 'lucide-react-native';
import { useWalletStore } from '@/lib/wallet-store';
import { useContracts } from '@/hooks/use-contracts';
import { useTransaction } from '@/hooks/use-transaction';
import AppBackground from '@/components/AppBackground';
import {
  ContractStatus,
  Milestone,
  mistToSui,
  getStatusColor,
  formatAddress,
  formatTimestamp,
  Message,
  getStatusLabelKey,
} from '@/types';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/hooks/use-translation';

export default function ContractDetailScreen() {
  const { colors, spacing, radius, fonts } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  const { id } = useLocalSearchParams<{ id: string }>();
  const { address } = useWalletStore();
  const { contracts, loading, error, fetchAllContracts } = useContracts(address);
  const {
    fundContract,
    cancelContract,
    takeJob,
    submitMilestone,
    approveAndRelease,
    rejectMilestone,
    raiseDispute,
    sendMessage,
    sendPrivateMessage,
    isPending,
  } = useTransaction();

  const { t, language } = useTranslation();

  const contract = contracts.find((c) => c.id === id) || null;
  const [refreshing, setRefreshing] = useState(false);

  // Milestone Teslim Formu
  const [activeSubmitIndex, setActiveSubmitIndex] = useState<number | null>(null);
  const [proofLink, setProofLink] = useState('');
  const [proofNotes, setProofNotes] = useState('');

  // Milestone Red (Revizyon) Formu
  const [activeRejectIndex, setActiveRejectIndex] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Anlaşmazlık Formu
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeReasonText, setDisputeReasonText] = useState('');

  // Sohbet Formu
  const [msgContent, setMsgContent] = useState('');
  const [activeTab, setActiveTab] = useState<'general' | 'client_arb' | 'freelancer_arb'>('general');

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAllContracts();
    setRefreshing(false);
  }, [fetchAllContracts]);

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
          <Text style={styles.loadingText}>{t('det_loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !contract) {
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
          <AlertTriangle size={48} color={colors.destructive} />
          <Text style={styles.errorTitle}>{t('det_not_found_title')}</Text>
          <Text style={styles.errorSub}>{error || t('det_not_found_desc')}</Text>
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

  const statusColors = getStatusColor(contract.status);
  const statusLabel = t(getStatusLabelKey(contract.status) as any);

  const handleFund = async () => {
    try {
      await fundContract(contract.id, contract.total_budget);
      Alert.alert(t('det_alert_fund_success_title'), t('det_alert_fund_success_desc'));
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert(t('det_alert_fund_fail'), e.message);
    }
  };

  const handleCancel = async () => {
    Alert.alert(t('det_alert_cancel_title'), t('det_alert_cancel_confirm'), [
      { text: language === 'tr' ? 'Vazgeç' : 'Cancel', style: 'cancel' },
      {
        text: t('det_btn_cancel'),
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelContract(contract.id);
            Alert.alert(t('det_alert_cancelled_title'), t('det_alert_cancelled_desc'));
            fetchAllContracts();
          } catch (e: any) {
            Alert.alert(t('det_alert_fund_fail'), e.message);
          }
        },
      },
    ]);
  };

  const handleTakeJob = async () => {
    try {
      await takeJob(contract.id);
      Alert.alert(t('new_alert_success_title'), t('det_alert_take_job_success'));
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert(t('det_alert_fund_fail'), e.message);
    }
  };

  const handleSubmitMilestone = async (index: number) => {
    if (!proofLink.trim() && !proofNotes.trim()) {
      Alert.alert(t('new_alert_missing_info'), t('det_alert_proof_missing'));
      return;
    }
    try {
      await submitMilestone(contract.id, index, proofLink, proofNotes);
      Alert.alert(t('det_ms_delivered'), `${index + 1}. ${t('det_alert_delivered_desc')}`);
      setActiveSubmitIndex(null);
      setProofLink('');
      setProofNotes('');
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert(t('det_alert_fund_fail'), e.message);
    }
  };

  const handleApproveMilestone = async (index: number) => {
    Alert.alert(t('det_alert_approve_title'), `${index + 1}. ${t('det_alert_approve_confirm')}`, [
      { text: language === 'tr' ? 'Vazgeç' : 'Cancel', style: 'cancel' },
      {
        text: language === 'tr' ? 'Öde' : 'Pay',
        onPress: async () => {
          try {
            await approveAndRelease(contract.id, index);
            Alert.alert(t('det_alert_fund_success_title'), t('det_alert_approve_success'));
            fetchAllContracts();
          } catch (e: any) {
            Alert.alert(t('det_alert_fund_fail'), e.message);
          }
        },
      },
    ]);
  };

  const handleRejectMilestone = async (index: number) => {
    if (!rejectReason.trim()) {
      Alert.alert(t('new_alert_missing_info'), t('det_alert_reject_reason'));
      return;
    }
    try {
      await rejectMilestone(contract.id, index, rejectReason);
      Alert.alert(t('det_alert_rejected_title'), t('det_alert_rejected_desc'));
      setActiveRejectIndex(null);
      setRejectReason('');
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert(t('det_alert_fund_fail'), e.message);
    }
  };

  const handleRaiseDispute = async () => {
    if (!disputeReasonText.trim()) {
      Alert.alert(t('new_alert_missing_info'), t('det_alert_dispute_missing'));
      return;
    }
    try {
      await raiseDispute(contract.id, disputeReasonText);
      Alert.alert(t('det_alert_dispute_success_title'), t('det_alert_dispute_success_desc'));
      setShowDisputeForm(false);
      setDisputeReasonText('');
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert(t('det_alert_fund_fail'), e.message);
    }
  };

  const handleSendMessage = async () => {
    if (!msgContent.trim()) return;
    try {
      if (activeTab === 'general') {
        await sendMessage(contract.id, msgContent);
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
          <View style={[styles.statusBadge, { backgroundColor: statusColors.bg, borderColor: statusColors.border }]}>
            <Text style={[styles.statusBadgeText, { color: statusColors.text }]}>{statusLabel}</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          showsVerticalScrollIndicator={false}
        >
          {/* Bölüm 2: Sözleşme Bilgileri */}
          <View style={styles.section}>
            <Text style={styles.title}>{contract.title}</Text>
            <Text style={styles.description}>{contract.description}</Text>
          </View>

          {/* Bölüm 3: Escrow Kartı */}
          <View style={styles.escrowCard}>
            <View style={styles.escrowTop}>
              <View style={styles.escrowLeft}>
                <Text style={styles.escrowLabel}>{t('det_escrow_label')}</Text>
                <Text style={styles.escrowAmount}>{mistToSui(contract.total_budget, language)} SUI</Text>
              </View>
              <Shield size={28} color={colors.primary} />
            </View>

            {isClient && contract.status === ContractStatus.Created && (
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.btnPrimary, isPending && styles.btnDisabled]}
                  onPress={handleFund}
                  disabled={isPending}
                >
                  {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Text style={styles.btnPrimaryText}>{t('det_btn_fund')}</Text>}
                </TouchableOpacity>

                {contract.freelancer === null && (
                  <TouchableOpacity
                    style={[styles.btnDestructiveOutline, isPending && styles.btnDisabled]}
                    onPress={handleCancel}
                    disabled={isPending}
                  >
                    <Text style={styles.btnDestructiveOutlineText}>{t('det_btn_cancel')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* Bölüm 4: İş Al Butonu */}
          {contract.freelancer === null && contract.status === ContractStatus.Active && !isClient && (
            <View style={styles.takeJobCard}>
              <Text style={styles.takeJobTitle}>{t('det_open_job_title')}</Text>
              <Text style={styles.takeJobDesc}>{t('det_open_job_desc')}</Text>
              <TouchableOpacity
                style={[styles.btnPrimary, { marginTop: 12 }, isPending && styles.btnDisabled]}
                onPress={handleTakeJob}
                disabled={isPending}
              >
                {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Text style={styles.btnPrimaryText}>{t('det_btn_take_job')}</Text>}
              </TouchableOpacity>
            </View>
          )}

          {/* Bölüm 5: Taraflar */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('det_sec_parties')}</Text>
            <View style={styles.partiesGrid}>
              <View style={styles.partyItem}>
                <Text style={styles.partyLabel}>{t('det_label_client')}</Text>
                <View style={styles.partyRow}>
                  <Text style={styles.partyValue}>{formatAddress(contract.client)}</Text>
                  {isClient && <View style={styles.meBadge}><Text style={styles.meBadgeText}>{t('det_me_badge')}</Text></View>}
                </View>
              </View>

              <View style={styles.partyItem}>
                <Text style={styles.partyLabel}>{t('det_label_freelancer')}</Text>
                <View style={styles.partyRow}>
                  <Text style={styles.partyValue}>
                    {contract.freelancer ? formatAddress(contract.freelancer) : t('det_label_freelancer_unassigned')}
                  </Text>
                  {isFreelancer && <View style={styles.meBadge}><Text style={styles.meBadgeText}>{t('det_me_badge')}</Text></View>}
                </View>
              </View>

              {!!contract.arbitrator && (
                <View style={[styles.partyItem, { width: '100%' }]}>
                  <Text style={styles.partyLabel}>{t('det_label_arbitrator')}</Text>
                  <Text style={styles.partyValue}>{t('det_label_arbitrator_sys')}</Text>
                </View>
              )}

              <View style={[styles.partyItem, { width: '100%' }]}>
                <Text style={styles.partyLabel}>{t('det_label_deadline')}</Text>
                <Text style={styles.partyValue}>{formatTimestamp(contract.deadline, language)}</Text>
              </View>
            </View>
          </View>

          {/* Bölüm 6: Milestone Listesi */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('det_sec_milestones')} ({contract.milestones.length})</Text>

            {contract.milestones.map((ms: Milestone, index: number) => {
              const msStatusText = ms.is_paid ? t('det_ms_paid') : ms.is_completed ? t('det_ms_delivered') : t('det_ms_pending');
              const msStatusColor = ms.is_paid ? colors.primary : ms.is_completed ? colors.foreground : colors.mutedForeground;

              return (
                <View key={index} style={[styles.milestoneCard, ms.is_paid && styles.milestonePaid]}>
                  <View style={styles.msTop}>
                    <View style={styles.msLeft}>
                      {ms.is_paid ? (
                        <CheckCircle size={20} color={colors.primary} />
                      ) : (
                        <Clock size={20} color={ms.is_completed ? colors.foreground : colors.mutedForeground} />
                      )}
                      <Text style={styles.msTitle}>{ms.title}</Text>
                    </View>
                    <Text style={styles.msAmount}>{mistToSui(ms.amount, language)} SUI</Text>
                  </View>

                  <View style={styles.msMetaRow}>
                    <View style={[styles.msBadge, { borderColor: msStatusColor, backgroundColor: 'rgba(255,255,255,0.03)' }]}>
                      <Text style={[styles.msBadgeText, { color: msStatusColor }]}>{msStatusText}</Text>
                    </View>
                  </View>

                  {ms.proof_link ? <Text style={styles.proofLink}>{t('det_ms_proof_link')}: {ms.proof_link}</Text> : null}
                  {ms.proof_notes ? <Text style={styles.proofNotes}>" {ms.proof_notes} "</Text> : null}

                  {/* Freelancer İş Kanıtı Yükleme */}
                  {isFreelancer && !ms.is_completed && contract.status === ContractStatus.Active && (
                    <View style={styles.msActions}>
                      <TouchableOpacity
                        style={styles.btnOutline}
                        onPress={() => setActiveSubmitIndex(activeSubmitIndex === index ? null : index)}
                        disabled={isPending}
                      >
                        <Upload size={16} color={colors.foreground} />
                        <Text style={styles.btnOutlineText}>{t('det_btn_deliver')}</Text>
                      </TouchableOpacity>

                      {activeSubmitIndex === index && (
                        <View style={styles.inlineForm}>
                          <TextInput
                            style={styles.inlineInput}
                            value={proofLink}
                            onChangeText={setProofLink}
                            placeholder={t('det_placeholder_proof_url')}
                            placeholderTextColor={colors.mutedForeground}
                          />
                          <TextInput
                            style={[styles.inlineInput, { height: 70 }]}
                            value={proofNotes}
                            onChangeText={setProofNotes}
                            placeholder={t('det_placeholder_proof_notes')}
                            placeholderTextColor={colors.mutedForeground}
                            multiline
                          />
                          <TouchableOpacity
                            style={[styles.btnPrimary, isPending && styles.btnDisabled]}
                            onPress={() => handleSubmitMilestone(index)}
                            disabled={isPending}
                          >
                            {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Text style={styles.btnPrimaryText}>{t('det_btn_send_proof')}</Text>}
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  )}

                  {/* Müşteri Onay ve Red Butonları */}
                  {isClient && ms.is_completed && !ms.is_paid && contract.status === ContractStatus.Active && (
                    <View style={styles.msActions}>
                      <View style={styles.btnRow}>
                        <TouchableOpacity
                          style={[styles.btnSuccess, { flex: 1 }, isPending && styles.btnDisabled]}
                          onPress={() => handleApproveMilestone(index)}
                          disabled={isPending}
                        >
                          <CheckCircle size={16} color={colors.background} />
                          <Text style={styles.btnSuccessText}>{t('det_btn_approve')}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.btnDestructiveOutline, { flex: 1 }, isPending && styles.btnDisabled]}
                          onPress={() => setActiveRejectIndex(activeRejectIndex === index ? null : index)}
                          disabled={isPending}
                        >
                          <Text style={styles.btnDestructiveOutlineText}>{t('det_btn_reject')}</Text>
                        </TouchableOpacity>
                      </View>

                      {activeRejectIndex === index && (
                        <View style={styles.inlineForm}>
                          <TextInput
                            style={styles.inlineInput}
                            value={rejectReason}
                            onChangeText={setRejectReason}
                            placeholder={t('det_placeholder_reject_reason')}
                            placeholderTextColor={colors.mutedForeground}
                          />
                          <TouchableOpacity
                            style={[styles.btnDestructive, isPending && styles.btnDisabled]}
                            onPress={() => handleRejectMilestone(index)}
                            disabled={isPending}
                          >
                            {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Text style={styles.btnDestructiveText}>{t('det_btn_reject_submit')}</Text>}
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* Bölüm 7: İLETİŞİM MERKEZİ (3-SEKMELİ) */}
          {(contract.status === ContractStatus.Active || contract.status === ContractStatus.Disputed) && (
            <View style={styles.section}>
              <View style={styles.chatSectionHeader}>
                <Text style={styles.sectionTitle}>{t('det_chat_title')}</Text>
                {contract.status === ContractStatus.Disputed && (
                  <View style={styles.arbNoticeBadge}>
                    <Text style={styles.arbNoticeText}>{t('det_dispute_active_badge')}</Text>
                  </View>
                )}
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

              <View style={styles.chatContainer}>
                {currentMessages.length === 0 ? (
                  <Text style={styles.emptyChat}>
                    {activeTab === 'general' ? t('det_chat_empty_general') : t('det_chat_empty_private')}
                  </Text>
                ) : (
                  currentMessages.map((msg, idx) => {
                    const isMe = msg.sender.toLowerCase() === userAddr;
                    const isArbMsg = msg.content.startsWith('[HAKEM HEYETİ]') || msg.sender.toLowerCase() === contract.arbitrator?.toLowerCase();

                    return (
                      <View key={idx} style={[styles.msgRow, isMe && styles.msgRowMe]}>
                        <View style={[styles.msgBubble, isMe && styles.msgBubbleMe, isArbMsg && { borderColor: colors.primary, borderWidth: 1 }]}>
                          <Text style={[styles.msgSender, isArbMsg && { color: colors.primary }]}>
                            {isArbMsg ? t('det_chat_sender_arb') : isMe ? t('det_chat_sender_me') : formatAddress(msg.sender)}
                          </Text>
                          <Text style={styles.msgContent}>{msg.content.replace(/^\[.*?\]\s*/, '')}</Text>
                          <Text style={styles.msgTime}>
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
                <View style={styles.chatInputRow}>
                  <TextInput
                    style={styles.chatInput}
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
                    onPress={handleSendMessage}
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
          )}

          {/* Bölüm 8: Anlaşmazlık Bölümü */}
          {contract.status === ContractStatus.Active && (isClient || isFreelancer) && (
            <View style={styles.disputeSection}>
              {!showDisputeForm ? (
                <TouchableOpacity
                  style={styles.btnDestructiveOutline}
                  onPress={() => setShowDisputeForm(true)}
                  disabled={isPending}
                >
                  <AlertTriangle size={18} color={colors.destructive} />
                  <Text style={styles.btnDestructiveOutlineText}>{t('det_btn_dispute_raise')}</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.disputeBox}>
                  <Text style={styles.disputeTitle}>{t('det_dispute_title')}</Text>
                  <TextInput
                    style={styles.input}
                    value={disputeReasonText}
                    onChangeText={setDisputeReasonText}
                    placeholder={t('det_placeholder_dispute')}
                    placeholderTextColor={colors.mutedForeground}
                    multiline
                  />
                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={[styles.btnDestructive, { flex: 1 }, isPending && styles.btnDisabled]}
                      onPress={handleRaiseDispute}
                      disabled={isPending}
                    >
                      {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Text style={styles.btnDestructiveText}>{t('det_btn_dispute_submit')}</Text>}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.btnOutline, { flex: 0.5 }]}
                      onPress={() => setShowDisputeForm(false)}
                      disabled={isPending}
                    >
                      <Text style={styles.btnOutlineText}>{language === 'tr' ? 'Vazgeç' : 'Cancel'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}

          {contract.status === ContractStatus.Disputed && (
            <View style={styles.disputeActiveCard}>
              <AlertTriangle size={28} color={colors.primary} />
              <Text style={styles.disputeActiveTitle}>{t('det_dispute_active_title')}</Text>
              <Text style={styles.disputeActiveDesc}>
                {t('det_dispute_active_desc')}
              </Text>

              <TouchableOpacity
                style={styles.btnDisputeRoom}
                onPress={() => router.push(`/contracts/dispute/${contract.id}`)}
              >
                <Shield size={20} color={colors.background} />
                <Text style={styles.btnDisputeRoomText}>{t('det_btn_dispute_room')}</Text>
              </TouchableOpacity>
            </View>
          )}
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
    errorSub: { fontFamily: fonts.sans, fontSize: 14, color: colors.mutedForeground, textAlign: 'center' },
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
    statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1 },
    statusBadgeText: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '900' },
    scroll: { flex: 1 },
    scrollContent: { paddingBottom: 80 },
    section: { paddingHorizontal: 20, paddingTop: 24, gap: 12 },
    title: { fontFamily: fonts.sans, fontSize: 24, fontWeight: '900', color: colors.foreground, lineHeight: 30, letterSpacing: -0.5 },
    description: { fontFamily: fonts.sans, fontSize: 14, color: colors.mutedForeground, lineHeight: 22 },
    escrowCard: {
      marginHorizontal: 20,
      marginTop: 20,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      gap: 20,
      borderRadius: radius.lg,
    },
    escrowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    escrowLeft: { gap: 4 },
    escrowLabel: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '700', color: colors.mutedForeground, letterSpacing: 1 },
    escrowAmount: { fontFamily: fonts.mono, fontSize: 28, fontWeight: '900', color: colors.primary },
    actionRow: { flexDirection: 'row', gap: 12 },
    btnPrimary: {
      borderRadius: radius.md,
      flex: 1,
      height: 50,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    btnPrimaryText: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '800', color: colors.primaryForeground },
    btnDestructiveOutline: {
      borderRadius: radius.md,
      height: 50,
      borderWidth: 1,
      borderColor: colors.destructive,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
      backgroundColor: 'rgba(248,113,113,0.05)',
    },
    btnDestructiveOutlineText: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '800', color: colors.destructive },
    btnDisabled: { opacity: 0.5 },
    takeJobCard: {
      marginHorizontal: 20,
      marginTop: 20,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.primary,
      padding: 20,
      borderRadius: radius.lg,
    },
    takeJobTitle: { fontFamily: fonts.sans, fontSize: 18, fontWeight: '900', color: colors.primary, marginBottom: 6 },
    takeJobDesc: { fontFamily: fonts.sans, fontSize: 13, color: colors.foreground, lineHeight: 20 },
    sectionTitle: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '700', color: colors.mutedForeground, letterSpacing: 1.5 },
    partiesGrid: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderColor: colors.border, overflow: 'hidden', borderRadius: radius.md },
    partyItem: { width: '50%', padding: 16, backgroundColor: colors.card, borderWidth: 0.5, borderColor: colors.border, gap: 6 },
    partyLabel: { fontFamily: fonts.mono, fontSize: 10, fontWeight: '700', color: colors.mutedForeground, letterSpacing: 1 },
    partyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    partyValue: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '700', color: colors.foreground },
    meBadge: { backgroundColor: 'rgba(79,195,247,0.1)', borderWidth: 0.5, borderColor: colors.primary, paddingHorizontal: 6, paddingVertical: 2 },
    meBadgeText: { fontFamily: fonts.mono, fontSize: 10, fontWeight: '900', color: colors.primary },
    milestoneCard: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 18, gap: 12, borderRadius: radius.lg, marginBottom: 12 },
    milestonePaid: { borderColor: colors.primary, backgroundColor: 'rgba(79,195,247,0.03)' },
    msTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    msLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
    msTitle: { fontFamily: fonts.sans, fontSize: 15, fontWeight: '800', color: colors.foreground, flex: 1 },
    msAmount: { fontFamily: fonts.mono, fontSize: 16, fontWeight: '900', color: colors.primary },
    msMetaRow: { flexDirection: 'row' },
    msBadge: { paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderRadius: radius.xs },
    msBadgeText: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
    proofLink: { fontFamily: fonts.sans, fontSize: 13, color: colors.primary, marginTop: 4 },
    proofNotes: { fontFamily: fonts.sans, fontSize: 13, fontStyle: 'italic', color: colors.mutedForeground, marginTop: 2 },
    msActions: { paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border, gap: 12 },
    btnOutline: {
      borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
    btnOutlineText: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '800', color: colors.foreground },
    inlineForm: { gap: 10, padding: 14, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
    inlineInput: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 12, color: colors.foreground, fontSize: 13, fontFamily: fonts.sans, borderRadius: radius.md },
    btnRow: { flexDirection: 'row', gap: 12 },
    btnSuccess: {
      borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, backgroundColor: colors.primary },
    btnSuccessText: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '900', color: colors.background },
    btnDestructive: {
      borderRadius: radius.md, height: 48, backgroundColor: colors.destructive, alignItems: 'center', justifyContent: 'center' },
    btnDestructiveText: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '800', color: colors.background },
    input: {
      borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 14, color: colors.foreground, fontSize: 14, fontFamily: fonts.sans },
    chatContainer: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 16, minHeight: 200, gap: 12, borderRadius: radius.lg },
    emptyChat: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, textAlign: 'center', marginTop: 40 },
    msgRow: { flexDirection: 'row', justifyContent: 'flex-start' },
    msgRowMe: { justifyContent: 'flex-end' },
    msgBubble: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, padding: 12, maxWidth: '80%', gap: 4, borderRadius: radius.md },
    msgBubbleMe: { backgroundColor: 'rgba(79,195,247,0.08)', borderWidth: 1, borderColor: colors.primary },
    msgSender: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '900', color: colors.primary },
    msgContent: { fontFamily: fonts.sans, fontSize: 14, color: colors.foreground, lineHeight: 20 },
    msgTime: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground, alignSelf: 'flex-end' },
    chatInputRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
    chatInput: { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, height: 50, color: colors.foreground, fontSize: 14, fontFamily: fonts.sans, borderRadius: radius.md },
    sendBtn: {
      borderRadius: radius.md, width: 50, height: 50, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
    disputeSection: { marginHorizontal: 20, marginTop: 20, marginBottom: 40 },
    disputeBox: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 20, gap: 16, borderRadius: radius.lg },
    disputeTitle: { fontFamily: fonts.sans, fontSize: 16, fontWeight: '900', color: colors.foreground },
    disputeActiveCard: { marginHorizontal: 20, marginTop: 20, marginBottom: 40, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primary, padding: 20, alignItems: 'center', gap: 10, borderRadius: radius.lg },
    disputeActiveTitle: { fontFamily: fonts.sans, fontSize: 18, fontWeight: '900', color: colors.primary },
    disputeActiveDesc: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, textAlign: 'center', lineHeight: 20 },
    btnDisputeRoom: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.primary,
      paddingHorizontal: 20,
      paddingVertical: 14,
      marginTop: 16,
      width: '100%',
      borderRadius: radius.md,
    },
    btnDisputeRoomText: {
      fontFamily: fonts.mono,
      fontSize: 14,
      fontWeight: '900',
      color: colors.background,
      letterSpacing: 0.5,
    },
    chatSectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    arbNoticeBadge: { backgroundColor: 'rgba(79,195,247,0.1)', borderWidth: 1, borderColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.xs },
    arbNoticeText: { fontFamily: fonts.mono, fontSize: 10, fontWeight: '900', color: colors.primary, letterSpacing: 0.5 },
    tabContainer: { flexDirection: 'row', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, overflow: 'hidden', marginBottom: 12 },
    tabBtn: {
      flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
    tabBtnActive: { backgroundColor: colors.primary },
    tabBtnText: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '700', color: colors.mutedForeground },
    tabBtnTextActive: { color: colors.background, fontWeight: '900' },
    lockBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
    lockText: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, fontStyle: 'italic' },
  });
