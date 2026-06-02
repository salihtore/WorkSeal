/**
 * Profile and Settings Screen — Profesyonel Kimlik
 * Fully refactored to support dynamic themes, premium design tokens, and corporate Turkish terminology.
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import {
  User,
  Wallet,
  ExternalLink,
  Eye,
  EyeOff,
  Trophy,
  Shield,
  CheckCircle2,
  Receipt,
  Sun,
  Moon,
  Monitor,
  HelpCircle,
  Globe,
} from 'lucide-react-native';
import { useWalletStore } from '@/lib/wallet-store';
import { useContracts } from '@/hooks/use-contracts';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/hooks/use-translation';
import AppBackground from '@/components/AppBackground';
import Input, { Textarea } from '@/components/ui/Input';
import { mistToSui, ContractStatus } from '@/types';

export default function ProfileScreen() {
  const { address } = useWalletStore();
  const { contracts, loading, isArbitrator } = useContracts(address);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: 'Salih Töre', bio: 'Senior Blockchain & Mobile Frontend Engineer. Building premium decentralized solutions on Sui network.', title: 'Lead Architect' });
  const { colors, spacing, radius, fonts, themeMode, setThemeMode } = useTheme();
  const { t, language, setLanguage } = useTranslation();

  const styles = useMemo(
    () => createStyles(colors, spacing, radius, fonts),
    [colors, spacing, radius, fonts]
  );

  const completedAsFreelancer = contracts.filter(
    (c) => c.status === ContractStatus.Completed && c.freelancer === address
  );
  const successfulJobs = completedAsFreelancer.length;
  const totalEarned = completedAsFreelancer.reduce(
    (acc, c) => acc + BigInt(c.total_budget),
    0n
  );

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
          <View>
            <Text style={styles.headerLabel}>{t('prof_header_label')}</Text>
            <Text style={styles.title}>{t('prof_title')}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.editBtn, editing && styles.editBtnActive]}
              onPress={() => setEditing(!editing)}
              activeOpacity={0.7}
            >
              <Text style={[styles.editBtnText, editing && styles.editBtnTextActive]}>
                {editing ? t('prof_save') : t('prof_edit_btn')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Identity Card */}
        <View style={styles.identityCard}>
          {/* Avatar */}
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              {isAnonymous ? (
                <Text style={styles.avatarText}>?</Text>
              ) : form.name ? (
                <Text style={styles.avatarText}>{form.name[0].toUpperCase()}</Text>
              ) : (
                <User size={32} color={colors.mutedForeground} />
              )}
            </View>
            {!isAnonymous && form.name && (
              <View style={styles.verifiedBadge}>
                <CheckCircle2 size={14} color={colors.primary} />
              </View>
            )}
          </View>

          {/* Name / Title */}
          {editing && !isAnonymous ? (
            <View style={styles.editFields}>
              <Input
                value={form.name}
                onChangeText={(v) => setForm((p) => ({ ...p, name: v }))}
                placeholder={t('prof_placeholder_name')}
                style={styles.centeredInput as any}
              />
              <Input
                value={form.title}
                onChangeText={(v) => setForm((p) => ({ ...p, title: v }))}
                placeholder={t('prof_placeholder_title')}
                style={styles.centeredInput as any}
              />
            </View>
          ) : (
            <View style={styles.nameContainer}>
              <Text style={styles.nameText}>
                {isAnonymous ? t('prof_anonymous_user') : form.name || t('prof_no_name')}
              </Text>
              {!isAnonymous && form.title && (
                <View style={styles.titleBadge}>
                  <Text style={styles.titleBadgeText}>{form.title.toUpperCase()}</Text>
                </View>
              )}
            </View>
          )}

          {/* Wallet Row */}
          <TouchableOpacity
            style={styles.walletRow}
            onPress={() => router.push('/wallet' as any)}
            activeOpacity={0.7}
          >
            <View style={styles.walletInfo}>
              <Wallet size={12} color={colors.primary} />
              <View>
                <Text style={styles.walletLabel}>{t('prof_wallet_protocol')}</Text>
                <Text style={styles.walletAddress}>
                  {address
                    ? `${address.slice(0, 8)}...${address.slice(-6)}`
                    : t('not_connected')}
                </Text>
              </View>
            </View>
            {address && (
              <ExternalLink size={14} color={colors.mutedForeground} />
            )}
          </TouchableOpacity>

          {/* Invoices Row */}
          <TouchableOpacity
            style={styles.walletRow}
            onPress={() => router.push('/(tabs)/invoices' as any)}
            activeOpacity={0.7}
          >
            <View style={styles.walletInfo}>
              <Receipt size={12} color={colors.emerald} />
              <View>
                <Text style={styles.walletLabel}>{t('prof_document_archive')}</Text>
                <Text style={styles.walletAddress}>{t('prof_doc_sub')}</Text>
              </View>
            </View>
            <ExternalLink size={14} color={colors.mutedForeground} />
          </TouchableOpacity>

          {/* Support Row */}
          <TouchableOpacity
            style={styles.walletRow}
            onPress={() => router.push('/(tabs)/support' as any)}
            activeOpacity={0.7}
          >
            <View style={styles.walletInfo}>
              <HelpCircle size={12} color={colors.primary} />
              <View>
                <Text style={styles.walletLabel}>{t('prof_support_center')}</Text>
                <Text style={styles.walletAddress}>{t('prof_support_sub')}</Text>
              </View>
            </View>
            <ExternalLink size={14} color={colors.mutedForeground} />
          </TouchableOpacity>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>{t('prof_successful_jobs')}</Text>
              <Text style={styles.statValue}>
                {loading ? '—' : successfulJobs}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>{t('prof_earnings')}</Text>
              <Text style={[styles.statValue, styles.statValueAccent]}>
                {loading ? '—' : mistToSui(totalEarned, language)}
              </Text>
            </View>
          </View>

          {/* Anonymous Toggle */}
          <View style={styles.anonymousRow}>
            <View style={styles.anonymousLeft}>
              {isAnonymous ? (
                <EyeOff size={16} color={colors.mutedForeground} />
              ) : (
                <Eye size={16} color={colors.primary} />
              )}
              <Text style={styles.anonymousLabel}>
                {isAnonymous ? t('prof_anonymous') : t('prof_public')}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.toggle, isAnonymous ? styles.toggleOff : styles.toggleOn]}
              onPress={() => setIsAnonymous(!isAnonymous)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.toggleThumb,
                  isAnonymous ? styles.toggleThumbOff : styles.toggleThumbOn,
                ]}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── TEMA SEÇİM MODÜLÜ (NEW & HIGH UX) ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Monitor size={13} color={colors.primary} /> {t('prof_theme_title')}
          </Text>
          <View style={styles.themeSelectorContainer}>
            {[
              { mode: 'system', label: t('prof_theme_system'), Icon: Monitor },
              { mode: 'light', label: t('prof_theme_light'), Icon: Sun },
              { mode: 'dark', label: t('prof_theme_dark'), Icon: Moon },
            ].map(({ mode, label, Icon }) => {
              const isActive = themeMode === mode;
              return (
                <TouchableOpacity
                  key={mode}
                  style={[
                    styles.themeBtn,
                    isActive && styles.themeBtnActive,
                  ]}
                  onPress={() => setThemeMode(mode as any)}
                  activeOpacity={0.7}
                >
                  <Icon 
                    size={14} 
                    color={isActive ? colors.primaryForeground : colors.mutedForeground} 
                  />
                  <Text style={[
                    styles.themeBtnText,
                    isActive && styles.themeBtnTextActive,
                  ]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── DİL SEÇİM MODÜLÜ (NEW & HIGH UX) ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Globe size={13} color={colors.primary} /> {t('prof_lang_title')}
          </Text>
          <View style={styles.themeSelectorContainer}>
            {[
              { lang: 'tr', label: 'Türkçe (TR)' },
              { lang: 'en', label: 'English (EN)' },
            ].map(({ lang, label }) => {
              const isActive = language === lang;
              return (
                <TouchableOpacity
                  key={lang}
                  style={[
                    styles.themeBtn,
                    isActive && styles.themeBtnActive,
                  ]}
                  onPress={() => setLanguage(lang as any)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.themeBtnText,
                    isActive && styles.themeBtnTextActive,
                  ]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Bio */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <User size={13} color={colors.primary} /> {t('prof_bio_title')}
          </Text>
          {editing && !isAnonymous ? (
            <Textarea
              value={form.bio}
              onChangeText={(v) => setForm((p) => ({ ...p, bio: v }))}
              placeholder={t('prof_placeholder_bio')}
              rows={4}
            />
          ) : (
            <Text style={styles.bioText}>
              {isAnonymous
                ? t('prof_bio_anonymous')
                : form.bio || t('prof_bio_empty')}
            </Text>
          )}
        </View>

        {/* Achievements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Trophy size={13} color={colors.primary} /> {t('prof_achieve_title')}
          </Text>
          <View style={styles.achievementBox}>
            {successfulJobs > 0 ? (
              <>
                <View style={styles.trophyIcon}>
                  <Trophy size={24} color={colors.primary} />
                </View>
                <Text style={styles.achievementTitle}>{t('prof_achieve_tier')}</Text>
                <Text style={styles.achievementDesc}>
                  {successfulJobs} {t('prof_achieve_desc')}
                </Text>
              </>
            ) : (
              <>
                <View style={[styles.trophyIcon, styles.trophyIconEmpty]}>
                  <Trophy size={24} color={colors.mutedForeground} />
                </View>
                <Text style={styles.achievementDescEmpty}>
                  {t('prof_achieve_empty')}
                </Text>
              </>
            )}
          </View>
        </View>

        {/* Arbitrator Admin Panel */}
        {isArbitrator && (
          <View style={[styles.section, styles.adminSection]}>
            <Text style={[styles.sectionTitle, styles.adminTitle]}>
              <Shield size={13} color={colors.primary} /> {t('prof_admin_title')}
            </Text>
            <Text style={styles.adminDesc}>
              {t('prof_admin_desc')}
            </Text>
          </View>
        )}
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
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      paddingHorizontal: spacing['2xl'],
      paddingTop: 56,
      paddingBottom: spacing['2xl'],
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerLabel: {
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
      lineHeight: 40,
    },
    headerActions: { flexDirection: 'row', gap: 8 },
    editBtn: {
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 16,
      paddingVertical: 8,
      backgroundColor: colors.card,
      borderRadius: radius.md,
    },
    editBtnActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    editBtnText: {
      fontFamily: fonts.sans,
      fontSize: 12,
      color: colors.foreground,
      fontWeight: '700',
    },
    editBtnTextActive: { color: colors.primaryForeground },
    identityCard: {
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      padding: spacing['2xl'],
      alignItems: 'center',
      gap: 16,
    },
    avatarContainer: { position: 'relative' },
    avatar: {
      width: 80,
      height: 80,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.full,
    },
    avatarText: {
      fontFamily: fonts.mono,
      fontSize: 28,
      fontWeight: '700',
      color: colors.foreground,
    },
    verifiedBadge: {
      position: 'absolute',
      bottom: -4,
      right: -4,
      width: 24,
      height: 24,
      backgroundColor: colors.emeraldBg,
      borderWidth: 1,
      borderColor: colors.emeraldBorder,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.full,
    },
    editFields: { width: '100%', gap: 8 },
    centeredInput: { textAlign: 'center' },
    nameContainer: { alignItems: 'center', gap: 8 },
    nameText: {
      fontFamily: fonts.sans,
      fontSize: 22,
      fontWeight: '700',
      color: colors.foreground,
    },
    titleBadge: {
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.xs,
      backgroundColor: colors.accent,
    },
    titleBadgeText: {
      fontFamily: fonts.mono,
      fontSize: 9,
      color: colors.primary,
      letterSpacing: 1.5,
    },
    walletRow: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.base,
      borderRadius: radius.md,
    },
    walletInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    walletLabel: {
      fontFamily: fonts.mono,
      fontSize: 8,
      color: colors.mutedForeground,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
    },
    walletAddress: {
      fontFamily: fonts.mono,
      fontSize: 11,
      fontWeight: '700',
      color: colors.foreground,
    },
    statsRow: {
      width: '100%',
      flexDirection: 'row',
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      overflow: 'hidden',
    },
    statItem: {
      flex: 1,
      backgroundColor: colors.background,
      padding: spacing.base,
      alignItems: 'center',
    },
    statDivider: { width: 1, backgroundColor: colors.border },
    statLabel: {
      fontFamily: fonts.mono,
      fontSize: 8,
      color: colors.mutedForeground,
      textTransform: 'uppercase',
      letterSpacing: 1,
      marginBottom: 8,
    },
    statValue: {
      fontFamily: fonts.mono,
      fontSize: 20,
      fontWeight: '900',
      color: colors.foreground,
    },
    statValueAccent: { color: colors.primary },
    anonymousRow: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    anonymousLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    anonymousLabel: {
      fontFamily: fonts.sans,
      fontSize: 12,
      color: colors.foreground,
      fontWeight: '700',
    },
    toggle: {
      width: 44,
      height: 24,
      borderRadius: radius.full,
      borderWidth: 1,
      padding: 2,
      justifyContent: 'center',
    },
    toggleOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    toggleOff: { backgroundColor: colors.background, borderColor: colors.border },
    toggleThumb: {
      width: 18,
      height: 18,
      borderRadius: radius.full,
    },
    toggleThumbOn: { alignSelf: 'flex-end', backgroundColor: colors.primaryForeground },
    toggleThumbOff: { alignSelf: 'flex-start', backgroundColor: colors.mutedForeground },
    themeSelectorContainer: {
      flexDirection: 'column',
      gap: 8,
      width: '100%',
      marginTop: 4,
    },
    themeBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingVertical: 14,
      borderRadius: radius.md,
    },
    themeBtnActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    themeBtnText: {
      fontFamily: fonts.sans,
      fontSize: 13,
      fontWeight: '700',
      color: colors.foreground,
    },
    themeBtnTextActive: {
      color: colors.primaryForeground,
    },
    section: {
      padding: spacing['2xl'],
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: 12,
    },
    sectionTitle: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.foreground,
      textTransform: 'uppercase',
      letterSpacing: 2,
      fontWeight: '700',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    bioText: {
      fontFamily: fonts.sans,
      fontSize: 13,
      color: colors.mutedForeground,
      lineHeight: 20,
    },
    achievementBox: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing['2xl'],
      alignItems: 'center',
      minHeight: 140,
      justifyContent: 'center',
      borderRadius: radius.md,
    },
    trophyIcon: {
      width: 56,
      height: 56,
      backgroundColor: colors.blueBg,
      borderWidth: 1,
      borderColor: colors.blueBorder,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.full,
      marginBottom: 12,
    },
    trophyIconEmpty: {
      backgroundColor: colors.accent,
      borderColor: colors.border,
    },
    achievementTitle: {
      fontFamily: fonts.sans,
      fontSize: 14,
      fontWeight: '700',
      color: colors.foreground,
      marginBottom: 6,
    },
    achievementDesc: {
      fontFamily: fonts.sans,
      fontSize: 12,
      color: colors.mutedForeground,
      textAlign: 'center',
      lineHeight: 18,
    },
    achievementDescEmpty: {
      fontFamily: fonts.sans,
      fontSize: 12,
      color: colors.mutedForeground,
      textAlign: 'center',
      lineHeight: 18,
    },
    adminSection: {
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
    },
    adminTitle: {
      color: colors.primary,
    },
    adminDesc: {
      fontFamily: fonts.sans,
      fontSize: 12,
      color: colors.mutedForeground,
      lineHeight: 18,
    },
  });
