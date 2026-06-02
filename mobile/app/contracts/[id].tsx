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
  getStatusLabel,
  getStatusColor,
  formatAddress,
  formatTimestamp,
  Message,
} from '@/types';
import { useTheme } from '@/hooks/use-theme';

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
      <View style={styles.center}>
        <AppBackground />
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Sözleşme Bilgileri Yükleniyor...</Text>
      </View>
    );
  }

  if (error || !contract) {
    return (
      <View style={styles.center}>
        <AppBackground />
        <AlertTriangle size={48} color={colors.destructive} />
        <Text style={styles.errorTitle}>Sözleşme Bulunamadı</Text>
        <Text style={styles.errorSub}>{error || 'Bu akıllı sözleşmeye erişim yetkiniz bulunmuyor veya on-chain kayıt bulunamadı.'}</Text>
        <TouchableOpacity style={styles.backBtnBox} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Geri Dön</Text>
        </TouchableOpacity>
      </View>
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
    if (!canPost) disabledReason = 'Genel odaya sadece sözleşme tarafları yazabilir.';
  } else if (activeTab === 'client_arb') {
    canPost = isClient || isArbitrator;
    if (!canPost) disabledReason = 'Bu özel odaya sadece Müşteri ve Hakem yazabilir.';
  } else if (activeTab === 'freelancer_arb') {
    canPost = isFreelancer || isArbitrator;
    if (!canPost) disabledReason = 'Bu özel odaya sadece Uzman ve Hakem yazabilir.';
  }

  const statusColors = getStatusColor(contract.status);
  const statusLabel = getStatusLabel(contract.status);

  const handleFund = async () => {
    try {
      await fundContract(contract.id, contract.total_budget);
      Alert.alert('Başarılı', 'Sözleşme fonlandı ve aktif duruma geçti!');
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert('Fonlama Başarısız', e.message);
    }
  };

  const handleCancel = async () => {
    Alert.alert('Sözleşmeyi İptal Et', 'Bu işlemi onaylıyor musunuz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'İptal Et',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelContract(contract.id);
            Alert.alert('İptal Edildi', 'Sözleşme başarıyla iptal edildi.');
            fetchAllContracts();
          } catch (e: any) {
            Alert.alert('Hata', e.message);
          }
        },
      },
    ]);
  };

  const handleTakeJob = async () => {
    try {
      await takeJob(contract.id);
      Alert.alert('Tebrikler!', 'İşi başarıyla üstlendiniz. Sözleşme aktif duruma geçti.');
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const handleSubmitMilestone = async (index: number) => {
    if (!proofLink.trim() && !proofNotes.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen iş kanıtı bağlantısı veya açıklaması girin.');
      return;
    }
    try {
      await submitMilestone(contract.id, index, proofLink, proofNotes);
      Alert.alert('Teslim Edildi', `${index + 1}. aşama işveren onayına sunuldu.`);
      setActiveSubmitIndex(null);
      setProofLink('');
      setProofNotes('');
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const handleApproveMilestone = async (index: number) => {
    Alert.alert('Onayla ve Öde', `${index + 1}. aşama için SUI ödemesini serbest bırakmak istediğinize emin misiniz?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Öde',
        onPress: async () => {
          try {
            await approveAndRelease(contract.id, index);
            Alert.alert('Ödeme Başarılı', 'Uzman ödemesi başarıyla cüzdanına gönderildi.');
            fetchAllContracts();
          } catch (e: any) {
            Alert.alert('Hata', e.message);
          }
        },
      },
    ]);
  };

  const handleRejectMilestone = async (index: number) => {
    if (!rejectReason.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen ret (revizyon) nedenini belirtin.');
      return;
    }
    try {
      await rejectMilestone(contract.id, index, rejectReason);
      Alert.alert('Reddedildi', 'Revizyon talebi uzman cüzdanına iletildi.');
      setActiveRejectIndex(null);
      setRejectReason('');
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const handleRaiseDispute = async () => {
    if (!disputeReasonText.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen uyuşmazlık gerekçesini detaylı yazın.');
      return;
    }
    try {
      await raiseDispute(contract.id, disputeReasonText);
      Alert.alert('Anlaşmazlık Başlatıldı', 'Sözleşme kilitlendi ve hakem heyeti incelemesine alındı.');
      setShowDisputeForm(false);
      setDisputeReasonText('');
      fetchAllContracts();
    } catch (e: any) {
      Alert.alert('Hata', e.message);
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
      Alert.alert('Gönderim Hatası', e.message);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppBackground />
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} disabled={isPending}>
            <ChevronLeft size={20} color={colors.foreground} />
            <Text style={styles.backText}>Geri</Text>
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
                <Text style={styles.escrowLabel}>ESCROW HESAP TUTARI</Text>
                <Text style={styles.escrowAmount}>{mistToSui(contract.total_budget)} SUI</Text>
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
                  {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Text style={styles.btnPrimaryText}>ESCROW YÜKLE</Text>}
                </TouchableOpacity>

                {contract.freelancer === null && (
                  <TouchableOpacity
                    style={[styles.btnDestructiveOutline, isPending && styles.btnDisabled]}
                    onPress={handleCancel}
                    disabled={isPending}
                  >
                    <Text style={styles.btnDestructiveOutlineText}>İPTAL ET</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* Bölüm 4: İş Al Butonu */}
          {contract.freelancer === null && contract.status === ContractStatus.Active && !isClient && (
            <View style={styles.takeJobCard}>
              <Text style={styles.takeJobTitle}>Bu Akıllı Sözleşme Uzman Bekliyor (Açık İlan)</Text>
              <Text style={styles.takeJobDesc}>Proje bütçesi Escrow havuzunda güvenceye alınmıştır. İşi üstlenerek on-chain teslimat sürecini hemen başlatabilirsiniz.</Text>
              <TouchableOpacity
                style={[styles.btnPrimary, { marginTop: 12 }, isPending && styles.btnDisabled]}
                onPress={handleTakeJob}
                disabled={isPending}
              >
                {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Text style={styles.btnPrimaryText}>İŞİ AL</Text>}
              </TouchableOpacity>
            </View>
          )}

          {/* Bölüm 5: Taraflar */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>TARAFLAR VE TESLİM</Text>
            <View style={styles.partiesGrid}>
              <View style={styles.partyItem}>
                <Text style={styles.partyLabel}>MÜŞTERİ</Text>
                <View style={styles.partyRow}>
                  <Text style={styles.partyValue}>{formatAddress(contract.client)}</Text>
                  {isClient && <View style={styles.meBadge}><Text style={styles.meBadgeText}>Sen</Text></View>}
                </View>
              </View>

              <View style={styles.partyItem}>
                <Text style={styles.partyLabel}>UZMAN</Text>
                <View style={styles.partyRow}>
                  <Text style={styles.partyValue}>
                    {contract.freelancer ? formatAddress(contract.freelancer) : 'Atanmadı (Açık İlan)'}
                  </Text>
                  {isFreelancer && <View style={styles.meBadge}><Text style={styles.meBadgeText}>Sen</Text></View>}
                </View>
              </View>

              {!!contract.arbitrator && (
                <View style={[styles.partyItem, { width: '100%' }]}>
                  <Text style={styles.partyLabel}>ATANAN HAKEM</Text>
                  <Text style={styles.partyValue}>Sistem Hakemi (Anonim)</Text>
                </View>
              )}

              <View style={[styles.partyItem, { width: '100%' }]}>
                <Text style={styles.partyLabel}>SON TESLİM TARİHİ</Text>
                <Text style={styles.partyValue}>{formatTimestamp(contract.deadline)}</Text>
              </View>
            </View>
          </View>

          {/* Bölüm 6: Milestone Listesi */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>AŞAMALAR ({contract.milestones.length})</Text>

            {contract.milestones.map((ms: Milestone, index: number) => {
              const msStatusText = ms.is_paid ? 'ÖDENDİ' : ms.is_completed ? 'TESLİM EDİLDİ' : 'BEKLIYOR';
              const msStatusColor = ms.is_paid ? colors.primary : ms.is_completed ? colors.foreground : colors.mutedForeground;

              return (
                <View key={index} style={[styles.milestoneCard, ms.is_paid && styles.milestonePaid]}>
                  <View style={styles.msTop}>
                    <View style={styles.msLeft}>
                      {ms.is_paid ? (
                        <CheckCircle size={20} color={colors.primary} />
                      ) : ms.is_completed ? (
                        <Clock size={20} color={colors.foreground} />
                      ) : (
                        <Clock size={20} color={colors.mutedForeground} />
                      )}
                      <Text style={styles.msTitle}>{ms.title}</Text>
                    </View>
                    <Text style={styles.msAmount}>{mistToSui(ms.amount)} SUI</Text>
                  </View>

                  <View style={styles.msMetaRow}>
                    <View style={[styles.msBadge, { borderColor: msStatusColor, backgroundColor: 'rgba(255,255,255,0.03)' }]}>
                      <Text style={[styles.msBadgeText, { color: msStatusColor }]}>{msStatusText}</Text>
                    </View>
                  </View>

                  {ms.proof_link ? <Text style={styles.proofLink}>Kanıt Bağlantısı: {ms.proof_link}</Text> : null}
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
                        <Text style={styles.btnOutlineText}>TESLİM ET</Text>
                      </TouchableOpacity>

                      {activeSubmitIndex === index && (
                        <View style={styles.inlineForm}>
                          <TextInput
                            style={styles.inlineInput}
                            value={proofLink}
                            onChangeText={setProofLink}
                            placeholder="Kanıt Bağlantısı (URL veya boş)"
                            placeholderTextColor={colors.mutedForeground}
                          />
                          <TextInput
                            style={[styles.inlineInput, { height: 70 }]}
                            value={proofNotes}
                            onChangeText={setProofNotes}
                            placeholder="Teslimat açıklaması veya notlarınız..."
                            placeholderTextColor={colors.mutedForeground}
                            multiline
                          />
                          <TouchableOpacity
                            style={[styles.btnPrimary, isPending && styles.btnDisabled]}
                            onPress={() => handleSubmitMilestone(index)}
                            disabled={isPending}
                          >
                            {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Text style={styles.btnPrimaryText}>GÖNDER</Text>}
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
                          <Text style={styles.btnSuccessText}>ONAYLA VE ÖDE</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.btnDestructiveOutline, { flex: 1 }, isPending && styles.btnDisabled]}
                          onPress={() => setActiveRejectIndex(activeRejectIndex === index ? null : index)}
                          disabled={isPending}
                        >
                          <Text style={styles.btnDestructiveOutlineText}>REDDET</Text>
                        </TouchableOpacity>
                      </View>

                      {activeRejectIndex === index && (
                        <View style={styles.inlineForm}>
                          <TextInput
                            style={styles.inlineInput}
                            value={rejectReason}
                            onChangeText={setRejectReason}
                            placeholder="Revizyon / Ret gerekçesi yazın..."
                            placeholderTextColor={colors.mutedForeground}
                          />
                          <TouchableOpacity
                            style={[styles.btnDestructive, isPending && styles.btnDisabled]}
                            onPress={() => handleRejectMilestone(index)}
                            disabled={isPending}
                          >
                            {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Text style={styles.btnDestructiveText}>REDDET VE REVİZE İSTE</Text>}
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
                <Text style={styles.sectionTitle}>İLETİŞİM MERKEZİ</Text>
                {contract.status === ContractStatus.Disputed && (
                  <View style={styles.arbNoticeBadge}>
                    <Text style={styles.arbNoticeText}>HAKEM MÜDAHALE EDİYOR</Text>
                  </View>
                )}
              </View>

              {/* Sekme Butonları */}
              <View style={styles.tabContainer}>
                <TouchableOpacity
                  style={[styles.tabBtn, activeTab === 'general' && styles.tabBtnActive]}
                  onPress={() => setActiveTab('general')}
                >
                  <Text style={[styles.tabBtnText, activeTab === 'general' && styles.tabBtnTextActive]}>GENEL SOHBET</Text>
                </TouchableOpacity>
                {(isClient || isArbitrator) && (
                  <TouchableOpacity
                    style={[styles.tabBtn, activeTab === 'client_arb' && styles.tabBtnActive]}
                    onPress={() => setActiveTab('client_arb')}
                  >
                    <Text style={[styles.tabBtnText, activeTab === 'client_arb' && styles.tabBtnTextActive]}>HAKEM & MÜŞTERİ</Text>
                  </TouchableOpacity>
                )}
                {(isFreelancer || isArbitrator) && (
                  <TouchableOpacity
                    style={[styles.tabBtn, activeTab === 'freelancer_arb' && styles.tabBtnActive]}
                    onPress={() => setActiveTab('freelancer_arb')}
                  >
                    <Text style={[styles.tabBtnText, activeTab === 'freelancer_arb' && styles.tabBtnTextActive]}>HAKEM & UZMAN</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.chatContainer}>
                {currentMessages.length === 0 ? (
                  <Text style={styles.emptyChat}>
                    {activeTab === 'general' ? 'Genel sohbette henüz mesaj paylaşılmadı.' : 'Bu özel odada henüz mesaj yok.'}
                  </Text>
                ) : (
                  currentMessages.map((msg, idx) => {
                    const isMe = msg.sender.toLowerCase() === userAddr;
                    const isArbMsg = msg.content.startsWith('[HAKEM HEYETİ]') || msg.sender.toLowerCase() === contract.arbitrator?.toLowerCase();

                    return (
                      <View key={idx} style={[styles.msgRow, isMe && styles.msgRowMe]}>
                        <View style={[styles.msgBubble, isMe && styles.msgBubbleMe, isArbMsg && { borderColor: colors.primary, borderWidth: 1 }]}>
                          <Text style={[styles.msgSender, isArbMsg && { color: colors.primary }]}>
                            {isArbMsg ? 'Hakem Heyeti' : isMe ? 'Sen' : formatAddress(msg.sender)}
                          </Text>
                          <Text style={styles.msgContent}>{msg.content.replace(/^\[.*?\]\s*/, '')}</Text>
                          <Text style={styles.msgTime}>
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
                      activeTab === 'general' ? 'Genel odaya mesaj yazın...' : 'Özel odaya gizli mesaj yazın...'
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
                  <Text style={styles.btnDestructiveOutlineText}>UYUŞMAZLIK BİLDİR</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.disputeBox}>
                  <Text style={styles.disputeTitle}>Uyuşmazlık Gerekçesi</Text>
                  <TextInput
                    style={styles.input}
                    value={disputeReasonText}
                    onChangeText={setDisputeReasonText}
                    placeholder="Lütfen uyuşmazlık nedenini, teslimat eksikliklerini ve hakem heyetinden talebinizi detaylıca belirtin..."
                    placeholderTextColor={colors.mutedForeground}
                    multiline
                  />
                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={[styles.btnDestructive, { flex: 1 }, isPending && styles.btnDisabled]}
                      onPress={handleRaiseDispute}
                      disabled={isPending}
                    >
                      {isPending ? <ActivityIndicator color={colors.background} size="small" /> : <Text style={styles.btnDestructiveText}>BİLDİR VE KİLİTLE</Text>}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.btnOutline, { flex: 0.5 }]}
                      onPress={() => setShowDisputeForm(false)}
                      disabled={isPending}
                    >
                      <Text style={styles.btnOutlineText}>Vazgeç</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}

          {contract.status === ContractStatus.Disputed && (
            <View style={styles.disputeActiveCard}>
              <AlertTriangle size={28} color={colors.primary} />
              <Text style={styles.disputeActiveTitle}>Hakem Heyeti İncelemesinde</Text>
              <Text style={styles.disputeActiveDesc}>
                Bu akıllı sözleşme uyuşmazlık protokolü gereği kilitlenmiştir. Atanan bağımsız hakem, tarafların sunduğu kriptografik kanıtları ve teslimat geçmişini inceleyerek nihai kararı on-chain olarak verecektir.
              </Text>

              <TouchableOpacity
                style={styles.btnDisputeRoom}
                onPress={() => router.push(`/contracts/dispute/${contract.id}`)}
              >
                <Shield size={20} color={colors.background} />
                <Text style={styles.btnDisputeRoomText}>Uyuşmazlık Çözüm Odasına Git</Text>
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
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { fontFamily: fonts.sans, fontSize: 15, fontWeight: '700', color: colors.foreground },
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
  },
  takeJobTitle: { fontFamily: fonts.sans, fontSize: 18, fontWeight: '900', color: colors.primary, marginBottom: 6 },
  takeJobDesc: { fontFamily: fonts.sans, fontSize: 13, color: colors.foreground, lineHeight: 20 },
  sectionTitle: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '700', color: colors.mutedForeground, letterSpacing: 1.5 },
  partiesGrid: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  partyItem: { width: '50%', padding: 16, backgroundColor: colors.card, borderWidth: 0.5, borderColor: colors.border, gap: 6 },
  partyLabel: { fontFamily: fonts.mono, fontSize: 10, fontWeight: '700', color: colors.mutedForeground, letterSpacing: 1 },
  partyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  partyValue: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '700', color: colors.foreground },
  meBadge: { backgroundColor: 'rgba(79,195,247,0.1)', borderWidth: 0.5, borderColor: colors.primary, paddingHorizontal: 6, paddingVertical: 2 },
  meBadgeText: { fontFamily: fonts.mono, fontSize: 10, fontWeight: '900', color: colors.primary },
  milestoneCard: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 18, gap: 12 },
  milestonePaid: { borderColor: colors.primary, backgroundColor: 'rgba(79,195,247,0.03)' },
  msTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  msLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  msTitle: { fontFamily: fonts.sans, fontSize: 15, fontWeight: '800', color: colors.foreground, flex: 1 },
  msAmount: { fontFamily: fonts.mono, fontSize: 16, fontWeight: '900', color: colors.primary },
  msMetaRow: { flexDirection: 'row' },
  msBadge: { paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1 },
  msBadgeText: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  proofLink: { fontFamily: fonts.sans, fontSize: 13, color: colors.primary, marginTop: 4 },
  proofNotes: { fontFamily: fonts.sans, fontSize: 13, fontStyle: 'italic', color: colors.mutedForeground, marginTop: 2 },
  msActions: { paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border, gap: 12 },
  btnOutline: {
      borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  btnOutlineText: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '800', color: colors.foreground },
  inlineForm: { gap: 10, padding: 14, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  inlineInput: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 12, color: colors.foreground, fontSize: 13, fontFamily: fonts.sans },
  btnRow: { flexDirection: 'row', gap: 12 },
  btnSuccess: {
      borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, backgroundColor: colors.primary },
  btnSuccessText: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '900', color: colors.background },
  btnDestructive: {
      borderRadius: radius.md, height: 48, backgroundColor: colors.destructive, alignItems: 'center', justifyContent: 'center' },
  btnDestructiveText: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '800', color: colors.background },
  input: {
      borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 14, color: colors.foreground, fontSize: 14, fontFamily: fonts.sans },
  chatContainer: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 16, minHeight: 200, gap: 12 },
  emptyChat: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, textAlign: 'center', marginTop: 40 },
  msgRow: { flexDirection: 'row', justifyContent: 'flex-start' },
  msgRowMe: { justifyContent: 'flex-end' },
  msgBubble: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, padding: 12, maxWidth: '80%', gap: 4 },
  msgBubbleMe: { backgroundColor: 'rgba(79,195,247,0.08)', borderWidth: 1, borderColor: colors.primary },
  msgSender: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '900', color: colors.primary },
  msgContent: { fontFamily: fonts.sans, fontSize: 14, color: colors.foreground, lineHeight: 20 },
  msgTime: { fontFamily: fonts.mono, fontSize: 10, color: colors.mutedForeground, alignSelf: 'flex-end' },
  chatInputRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  chatInput: { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, height: 50, color: colors.foreground, fontSize: 14, fontFamily: fonts.sans },
  sendBtn: {
      borderRadius: radius.md, width: 50, height: 50, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  disputeSection: { marginHorizontal: 20, marginTop: 20, marginBottom: 40 },
  disputeBox: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, padding: 20, gap: 16 },
  disputeTitle: { fontFamily: fonts.sans, fontSize: 16, fontWeight: '900', color: colors.foreground },
  disputeActiveCard: { marginHorizontal: 20, marginTop: 20, marginBottom: 40, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primary, padding: 20, alignItems: 'center', gap: 10 },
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
  },
  btnDisputeRoomText: {
    fontFamily: fonts.mono,
    fontSize: 14,
    fontWeight: '900',
    color: colors.background,
    letterSpacing: 0.5,
  },
  chatSectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  arbNoticeBadge: { backgroundColor: 'rgba(79,195,247,0.1)', borderWidth: 1, borderColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4 },
  arbNoticeText: { fontFamily: fonts.mono, fontSize: 10, fontWeight: '900', color: colors.primary, letterSpacing: 0.5 },
  tabContainer: { flexDirection: 'row', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  tabBtn: {
      borderRadius: radius.md, flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  tabBtnActive: { backgroundColor: colors.primary },
  tabBtnText: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '700', color: colors.mutedForeground },
  tabBtnTextActive: { color: colors.background, fontWeight: '900' },
  lockBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  lockText: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, fontStyle: 'italic' },
});
