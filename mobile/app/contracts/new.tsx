import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Shield,
  FileText,
  AlertCircle,
  Calendar,
} from 'lucide-react-native';
import { useWalletStore } from '@/lib/wallet-store';
import { useTransaction } from '@/hooks/use-transaction';
import AppBackground from '@/components/AppBackground';
import { suiToMist } from '@/types';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/hooks/use-translation';

interface MilestoneItem {
  title: string;
  amount: string;
  deadlineDate: Date;
}

const STEPS_CONFIG = [
  'new_step_1',
  'new_step_2',
  'new_step_3',
  'new_step_4',
] as const;

export default function NewContractScreen() {
  const { colors, spacing, radius, fonts } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  const { address } = useWalletStore();
  const { createContract, isPending } = useTransaction();
  const { t, language } = useTranslation();

  const [step, setStep] = useState(0);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [identityPreference, setIdentityPreference] = useState<'any' | 'verified' | 'anonymous'>('any');

  // Ana Sözleşme Teslim Tarihi State
  const [deadlineDate, setDeadlineDate] = useState<Date>(new Date(Date.now() + 30 * 86400000));
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);

  // Milestone Aşamaları
  const [milestones, setMilestones] = useState<MilestoneItem[]>([
    { title: '', amount: '', deadlineDate: new Date(Date.now() + 30 * 86400000) },
  ]);
  const [activeMilestonePicker, setActiveMilestonePicker] = useState<number | null>(null);

  const totalSuiStr = useMemo(() => {
    const sum = milestones.reduce((acc, curr) => {
      const val = parseFloat(curr.amount) || 0;
      return acc + val;
    }, 0);
    return sum.toFixed(4);
  }, [milestones]);

  const addMilestone = () => {
    setMilestones((prev) => [
      ...prev,
      { title: '', amount: '', deadlineDate: new Date(Date.now() + 30 * 86400000) },
    ]);
  };

  const removeMilestone = (index: number) => {
    if (milestones.length <= 1) {
      Alert.alert(t('new_alert_missing_info'), t('new_alert_ms_limit'));
      return;
    }
    setMilestones((prev) => prev.filter((_, i) => i !== index));
  };

  const updateMilestone = (index: number, field: keyof MilestoneItem, val: any) => {
    setMilestones((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: val } : m))
    );
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getDaysDifference = (targetDate: Date) => {
    const diffTime = targetDate.getTime() - Date.now();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const handleNextStep = () => {
    if (step === 0) {
      if (!title.trim() || title.length < 5) {
        Alert.alert(t('new_alert_missing_info'), t('new_alert_min_title'));
        return;
      }
      if (!description.trim() || description.length < 10) {
        Alert.alert(t('new_alert_missing_info'), t('new_alert_min_desc'));
        return;
      }
      if (getDaysDifference(deadlineDate) <= 0) {
        Alert.alert(t('new_alert_invalid_date'), t('new_alert_future_date'));
        return;
      }
    } else if (step === 1) {
      for (let i = 0; i < milestones.length; i++) {
        const ms = milestones[i];
        if (!ms.title.trim()) {
          Alert.alert(t('new_alert_missing_info'), `${i + 1}. ` + t('new_alert_ms_title'));
          return;
        }
        const num = parseFloat(ms.amount);
        if (isNaN(num) || num <= 0) {
          Alert.alert(t('new_alert_invalid_amount'), `${i + 1}. ` + t('new_alert_ms_amount'));
          return;
        }
        if (getDaysDifference(ms.deadlineDate) <= 0) {
          Alert.alert(t('new_alert_invalid_date'), `${i + 1}. ` + t('new_alert_ms_future_date'));
          return;
        }
      }
    }
    setStep((prev) => Math.min(prev + 1, STEPS_CONFIG.length - 1));
  };

  const handleSubmit = async () => {
    if (!address) {
      Alert.alert(t('new_alert_no_wallet'), t('new_alert_login_first'));
      return;
    }

    const deadline_ms = deadlineDate.getTime();
    const milestone_titles = milestones.map((m) => m.title);
    const milestone_amounts = milestones.map((m) => suiToMist(parseFloat(m.amount)));

    try {
      await createContract({
        title,
        description,
        client: address,
        deadline_ms,
        milestone_titles,
        milestone_amounts,
      });

      Alert.alert(t('new_alert_success_title'), t('new_alert_success_desc'), [
        { text: language === 'tr' ? 'Tamam' : 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      console.error('[NewContract] İşlem Hatası:', err);
      Alert.alert(t('new_alert_fail_title'), err.message || t('new_alert_fail_desc'));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppBackground />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} disabled={isPending} activeOpacity={0.7}>
            <View style={styles.backIconBox}>
              <ChevronLeft size={16} color={colors.foreground} />
            </View>
            <Text style={styles.backText}>{t('back')}</Text>
          </TouchableOpacity>
          <View style={{ marginTop: 16 }}>
            <Text style={styles.title}>{t('new_title')}</Text>
          </View>
        </View>

        {/* Adım Göstergesi Barı */}
        <View style={styles.stepsBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stepsScroll}>
            {STEPS_CONFIG.map((stepKey, i) => {
              const isActive = i === step;
              const isPast = i < step;
              return (
                <TouchableOpacity
                  key={stepKey}
                  style={[
                    styles.stepBadge,
                    isActive && styles.stepBadgeActive,
                    isPast && styles.stepBadgePast,
                  ]}
                  onPress={() => i <= step && setStep(i)}
                  disabled={i > step || isPending}
                >
                  {isPast ? <CheckCircle2 size={14} color={colors.emerald} /> : <Text style={[styles.stepNum, isActive && styles.stepNumActive]}>{i + 1}</Text>}
                  <Text style={[styles.stepText, isActive && styles.stepTextActive, isPast && styles.stepTextPast]}>
                    {t(stepKey)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Adım 0: Temel Bilgiler */}
          {step === 0 && (
            <View style={styles.stepContainer}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t('new_sec_details_title')}</Text>
                <Text style={styles.sectionSub}>{t('new_sec_details_sub')}</Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>{t('new_label_title')}</Text>
                <TextInput
                  style={styles.input}
                  value={title}
                  onChangeText={setTitle}
                  placeholder={t('new_placeholder_title')}
                  placeholderTextColor={colors.mutedForeground}
                  editable={!isPending}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>{t('new_label_desc')}</Text>
                <TextInput
                  style={[styles.input, styles.textarea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder={t('new_placeholder_desc')}
                  placeholderTextColor={colors.mutedForeground}
                  multiline
                  numberOfLines={4}
                  editable={!isPending}
                />
              </View>

              {/* Takvimden Tarih Seçimi */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>{t('new_label_deadline')}</Text>
                <TouchableOpacity
                  style={styles.datePickerBtn}
                  onPress={() => setShowDeadlinePicker(true)}
                  disabled={isPending}
                >
                  <Calendar size={18} color={colors.primary} />
                  <Text style={styles.datePickerText}>
                    {formatDate(deadlineDate)} <Text style={styles.daysDiffText}>({getDaysDifference(deadlineDate)} {t('new_days_suffix')})</Text>
                  </Text>
                </TouchableOpacity>
                {showDeadlinePicker && (
                  <DateTimePicker
                    value={deadlineDate}
                    mode="date"
                    display="default"
                    minimumDate={new Date()}
                    onChange={(event, selectedDate) => {
                      setShowDeadlinePicker(false);
                      if (selectedDate) setDeadlineDate(selectedDate);
                    }}
                  />
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>{t('new_label_pref')}</Text>
                <View style={styles.identityRow}>
                  {[
                    { val: 'any', label: t('new_pref_any') },
                    { val: 'verified', label: t('new_pref_verified') },
                    { val: 'anonymous', label: t('new_pref_anonymous') },
                  ].map((item) => {
                    const isSelected = identityPreference === item.val;
                    return (
                      <TouchableOpacity
                        key={item.val}
                        style={[styles.identityBtn, isSelected && styles.identityBtnSelected]}
                        onPress={() => setIdentityPreference(item.val as any)}
                        disabled={isPending}
                      >
                        <Text style={[styles.identityBtnText, isSelected && styles.identityBtnTextSelected]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          )}

          {/* Adım 1: Maddeler (Milestones) */}
          {step === 1 && (
            <View style={styles.stepContainer}>
              <View style={styles.milestoneHeaderRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.sectionTitle}>{t('new_sec_ms_title')}</Text>
                  <Text style={styles.sectionSub}>{t('new_sec_ms_sub')}</Text>
                </View>
                <TouchableOpacity style={styles.addBtn} onPress={addMilestone} disabled={isPending}>
                  <Plus size={16} color={colors.primary} />
                  <Text style={styles.addBtnText}>{t('new_btn_add_ms')}</Text>
                </TouchableOpacity>
              </View>

              {milestones.map((ms, index) => (
                <View key={index} style={styles.milestoneCard}>
                  <View style={styles.milestoneTop}>
                    <View style={styles.milestoneBadge}>
                      <Text style={styles.milestoneBadgeText}>{t('new_ms_badge')} #{index + 1}</Text>
                    </View>
                    {milestones.length > 1 && (
                      <TouchableOpacity onPress={() => removeMilestone(index)} disabled={isPending}>
                        <Trash2 size={18} color={colors.red} />
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>{t('new_ms_label_title')}</Text>
                    <TextInput
                      style={styles.input}
                      value={ms.title}
                      onChangeText={(val) => updateMilestone(index, 'title', val)}
                      placeholder={t('new_ms_placeholder_title')}
                      placeholderTextColor={colors.mutedForeground}
                      editable={!isPending}
                    />
                  </View>

                  <View style={styles.gridRow}>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={styles.label}>{t('new_ms_label_amount')}</Text>
                      <TextInput
                        style={styles.input}
                        value={ms.amount}
                        onChangeText={(val) => updateMilestone(index, 'amount', val)}
                        placeholder="10.5"
                        placeholderTextColor={colors.mutedForeground}
                        keyboardType="decimal-pad"
                        editable={!isPending}
                      />
                    </View>

                    {/* Milestone Takvim Seçimi */}
                    <View style={[styles.inputGroup, { flex: 1.2 }]}>
                      <Text style={styles.label}>{t('new_ms_label_date')}</Text>
                      <TouchableOpacity
                        style={styles.msDatePickerBtn}
                        onPress={() => setActiveMilestonePicker(index)}
                        disabled={isPending}
                      >
                        <Calendar size={15} color={colors.primary} />
                        <Text style={styles.msDatePickerText} numberOfLines={1}>
                          {formatDate(ms.deadlineDate)}
                        </Text>
                      </TouchableOpacity>
                      {activeMilestonePicker === index && (
                        <DateTimePicker
                          value={ms.deadlineDate}
                          mode="date"
                          display="default"
                          minimumDate={new Date()}
                          onChange={(event, selectedDate) => {
                            setActiveMilestonePicker(null);
                            if (selectedDate) updateMilestone(index, 'deadlineDate', selectedDate);
                          }}
                        />
                      )}
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Adım 2: Ödeme Özeti */}
          {step === 2 && (
            <View style={styles.stepContainer}>
              <View style={styles.summaryTopCard}>
                <Text style={styles.summarySub}>{t('new_sec_summary_title')}</Text>
                <Text style={styles.summaryTotal}>{parseFloat(totalSuiStr) > 0 ? totalSuiStr : "0.0000"} <Text style={styles.summaryUnit}>SUI</Text></Text>
              </View>

              <View style={styles.escrowBox}>
                <View style={styles.escrowBoxHeader}>
                  <View style={styles.escrowShield}>
                    <Shield size={20} color={colors.emerald} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.escrowTitle}>{t('new_sec_escrow_title')}</Text>
                    <Text style={styles.escrowDesc}>{t('new_sec_escrow_desc')}</Text>
                  </View>
                </View>

                <View style={styles.milestoneList}>
                  {milestones.map((m, i) => m.title ? (
                    <View key={i} style={styles.milestoneListItem}>
                      <Text style={styles.msListItemText} numberOfLines={1}>#{i + 1} {m.title}</Text>
                      <Text style={styles.msListItemVal}>{m.amount || "0"} SUI</Text>
                    </View>
                  ) : null)}
                </View>
              </View>
            </View>
          )}

          {/* Adım 3: Önizleme */}
          {step === 3 && (
            <View style={styles.stepContainer}>
              <View style={styles.previewTop}>
                <View style={styles.previewIcon}>
                  <FileText size={24} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.previewTitle}>{title || "Untitled Contract"}</Text>
                  <View style={styles.liveBadgeRow}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveText}>{t('new_preview_draft')}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.previewGrid}>
                <View style={styles.previewBox}>
                  <Text style={styles.previewBoxLabel}>{t('new_preview_label_client')}</Text>
                  <Text style={styles.previewBoxVal} numberOfLines={1} ellipsizeMode="middle">{address || "No Wallet Connected"}</Text>
                </View>
                <View style={styles.previewBox}>
                  <Text style={styles.previewBoxLabel}>{t('new_preview_label_duration')}</Text>
                  <Text style={styles.previewBoxVal}>{formatDate(deadlineDate)} ({getDaysDifference(deadlineDate)} {t('new_days_suffix')})</Text>
                </View>
              </View>

              <View style={styles.msSummarySection}>
                <Text style={styles.msSummaryTitle}>{t('new_preview_ms_summary')}</Text>
                {milestones.map((m, i) => (
                  <View key={i} style={styles.msSummaryRow}>
                    <Text style={styles.msSummaryName} numberOfLines={1}>{m.title || `${t('new_ms_badge')} #${i + 1}`}</Text>
                    <View style={styles.msSummaryBadge}>
                      <Text style={styles.msSummaryBadgeVal}>{m.amount || "0"} SUI</Text>
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.alertBox}>
                <AlertCircle size={20} color={colors.primary} />
                <Text style={styles.alertBoxText}>
                  {t('new_preview_alert_box')}
                </Text>
              </View>
            </View>
          )}

          {/* Navigasyon Butonları */}
          <View style={styles.navButtonsRow}>
            <TouchableOpacity
              style={[styles.navBtn, styles.navBtnBack, (step === 0 || isPending) && styles.navBtnDisabled]}
              onPress={() => step > 0 && setStep(step - 1)}
              disabled={step === 0 || isPending}
            >
              <ChevronLeft size={16} color={colors.mutedForeground} />
              <Text style={styles.navBtnBackText}>{t('new_btn_back')}</Text>
            </TouchableOpacity>

            {step < STEPS_CONFIG.length - 1 ? (
              <TouchableOpacity style={[styles.navBtn, styles.navBtnNext]} onPress={handleNextStep}>
                <Text style={styles.navBtnNextText}>{t('new_btn_next')}</Text>
                <ChevronRight size={16} color={colors.primaryForeground} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.navBtn, styles.submitBtnFinal, isPending && styles.submitBtnDisabled]}
                onPress={handleSubmit}
                disabled={isPending}
              >
                {isPending ? (
                  <ActivityIndicator color={colors.background} size="small" />
                ) : (
                  <>
                    <Text style={styles.submitBtnFinalText}>{t('new_btn_submit')}</Text>
                    <CheckCircle2 size={18} color={colors.background} />
                  </>
                )}
              </TouchableOpacity>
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
    header: {
      paddingHorizontal: 20,
      paddingVertical: 16,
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
    stepsBar: {
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.card,
    },
    stepsScroll: { paddingHorizontal: 20, gap: 10 },
    stepBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: radius.md,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    stepBadgeActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    stepBadgePast: {
      backgroundColor: colors.emeraldBg,
      borderColor: colors.emerald,
    },
    stepNum: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '900', color: colors.mutedForeground },
    stepNumActive: { color: colors.primaryForeground },
    stepText: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '600', color: colors.mutedForeground },
    stepTextActive: { color: colors.primaryForeground, fontWeight: '900' },
    stepTextPast: { color: colors.emerald, fontWeight: '700' },
    scroll: { flex: 1 },
    scrollContent: { padding: 20, paddingBottom: 40 },
    stepContainer: { gap: 20 },
    sectionHeader: { gap: 4 },
    sectionTitle: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '900', color: colors.foreground, letterSpacing: 0.5 },
    sectionSub: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground },
    inputGroup: { gap: 8 },
    label: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '700', color: colors.foreground },
    input: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: 16,
      paddingVertical: 14,
      color: colors.foreground,
      fontSize: 14,
      fontFamily: fonts.sans,
    },
    textarea: { height: 110, textAlignVertical: 'top' },
    datePickerBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    datePickerText: { fontFamily: fonts.sans, fontSize: 14, fontWeight: '700', color: colors.foreground },
    daysDiffText: { fontFamily: fonts.mono, fontSize: 13, color: colors.primary, fontWeight: '600' },
    msDatePickerBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: 12,
      paddingVertical: 14,
    },
    msDatePickerText: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '600', color: colors.foreground, flex: 1 },
    gridRow: { flexDirection: 'row', gap: 16 },
    identityRow: { flexDirection: 'row', gap: 10 },
    identityBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      alignItems: 'center',
    },
    identityBtnSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.blueBg,
    },
    identityBtnText: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '600', color: colors.mutedForeground },
    identityBtnTextSelected: { color: colors.primary, fontWeight: '900' },
    milestoneHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    addBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.primary,
      backgroundColor: colors.blueBg,
    },
    addBtnText: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '800', color: colors.primary },
    milestoneCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: 20,
      gap: 16,
    },
    milestoneTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    milestoneBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radius.md,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    milestoneBadgeText: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '800', color: colors.primary },
    summaryTopCard: {
      alignItems: 'center',
      padding: 24,
      borderRadius: radius.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    summarySub: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedForeground, marginBottom: 8 },
    summaryTotal: { fontSize: 36, fontWeight: '900', color: colors.primary, fontFamily: fonts.mono },
    summaryUnit: { fontSize: 20, color: colors.foreground, fontWeight: '700' },
    escrowBox: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: 20,
      gap: 16,
    },
    escrowBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 16 },
    escrowShield: { padding: 10, borderRadius: radius.md, backgroundColor: colors.emeraldBg, borderWidth: 1, borderColor: colors.emerald },
    escrowTitle: { fontFamily: fonts.sans, fontSize: 15, fontWeight: '800', color: colors.foreground },
    escrowDesc: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedForeground, marginTop: 2 },
    milestoneList: { gap: 10 },
    milestoneListItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, backgroundColor: colors.background, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
    msListItemText: { fontFamily: fonts.sans, fontSize: 14, color: colors.foreground, flex: 1, marginRight: 12 },
    msListItemVal: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '900', color: colors.primary },
    previewTop: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: colors.card, padding: 20, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
    previewIcon: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.blueBg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.primary },
    previewTitle: { fontFamily: fonts.sans, fontSize: 18, fontWeight: '900', color: colors.foreground },
    liveBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
    liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.emerald },
    liveText: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '800', color: colors.emerald },
    previewGrid: { flexDirection: 'row', gap: 16 },
    previewBox: { flex: 1, padding: 16, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
    previewBoxLabel: { fontFamily: fonts.mono, fontSize: 11, fontWeight: '700', color: colors.mutedForeground, marginBottom: 4 },
    previewBoxVal: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '800', color: colors.primary },
    msSummarySection: { gap: 12, backgroundColor: colors.card, padding: 20, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
    msSummaryTitle: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '800', color: colors.foreground, marginBottom: 4 },
    msSummaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    msSummaryName: { fontFamily: fonts.sans, fontSize: 14, color: colors.mutedForeground, flex: 1, marginRight: 12 },
    msSummaryBadge: { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.background, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
    msSummaryBadgeVal: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '900', color: colors.primary },
    alertBox: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.blueBg, padding: 16, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary },
    alertBoxText: { fontFamily: fonts.sans, fontSize: 12, color: colors.foreground, flex: 1, lineHeight: 18 },
    navButtonsRow: { flexDirection: 'row', gap: 16, marginTop: 32, paddingTop: 20, borderTopWidth: 1, borderTopColor: colors.border },
    navBtn: { height: 54, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
    navBtnBack: { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
    navBtnBackText: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '800', color: colors.mutedForeground },
    navBtnDisabled: { opacity: 0.5 },
    navBtnNext: { flex: 2, backgroundColor: colors.primary },
    navBtnNextText: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '900', color: colors.primaryForeground },
    submitBtnFinal: { flex: 2, backgroundColor: colors.emerald, borderWidth: 1, borderColor: colors.emerald },
    submitBtnFinalText: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '900', color: colors.background },
    submitBtnDisabled: { opacity: 0.5 },
  });
