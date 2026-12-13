import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { ChevronRight, Contrast, Download, Heart, Help } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Skeleton } from '@/components/Skeleton';
import { SubscriptionCard } from '@/components/SubscriptionCard';
import { useMoi, usePreches } from '@/hooks/useCatalogue';
import { formatDate, formatTelephoneGN, fr } from '@/i18n';
import { deconnecter } from '@/services/auth/deconnexion';
import { prechesTelecharges, useTelechargements } from '@/stores/telechargements';
import { useTheme } from '@/theme';
import type { SubscriptionInfo } from '@/types/api';

function libellePlan(planCode: string): string {
  if (planCode === 'ANNUAL') return fr.profile.yearlyPlan;
  if (planCode === 'MONTHLY') return fr.profile.monthlyPlan;
  return fr.profile.otherPlan;
}

function echeance(s: SubscriptionInfo): string {
  const date = new Date(s.expiresAt);
  if (Number.isNaN(date.getTime())) return '';
  return `${s.status === 'ACTIVE' ? fr.profile.renewalPrefix : fr.profile.expiredPrefix}${formatDate(date)}`;
}

function initiales(nom: string | null): string | undefined {
  const mots = (nom ?? '').trim().split(/\s+/).filter(Boolean);
  if (mots.length === 0) return undefined;
  return mots.slice(0, 2).map((m) => m[0].toLocaleUpperCase('fr')).join('');
}

export default function ProfileScreen() {
  const { colors, fontFamily, spacing, radii, scheme, toggle } = useTheme();
  const insets = useSafeAreaInsets();
  const moi = useMoi();
  const favoris = usePreches('favorites', '');
  const nbTelecharges = useTelechargements((s) => prechesTelecharges(s.parId).length);
  const nbFavoris = favoris.data?.pages[0]?.total;
  const abonnement = moi.data?.subscription ?? null;
  const telephone = moi.data ? `+224 ${formatTelephoneGN(moi.data.phone)}` : '';

  const iconColor = colors.primary;
  const lignes = [
    { id: 'downloads', titre: fr.profile.rowDownloads, valeur: String(nbTelecharges), icon: <Download size={16} color={iconColor} />, onPress: undefined as (() => void) | undefined },
    { id: 'favorites', titre: fr.profile.rowFavorites, valeur: nbFavoris != null ? String(nbFavoris) : '', icon: <Heart size={15} color={iconColor} />, onPress: undefined },
    { id: 'theme', titre: fr.profile.rowTheme, valeur: scheme === 'dark' ? fr.profile.themeDark : fr.profile.themeLight, icon: <Contrast size={16} color={iconColor} />, onPress: toggle },
    { id: 'help', titre: fr.profile.rowHelp, valeur: '', icon: <Help size={16} color={iconColor} />, onPress: undefined },
  ];

  const seDeconnecter = async () => {
    // Révocation serveur du refresh puis purge locale, même en cas d'échec réseau.
    await deconnecter();
    router.replace('/(auth)/connexion');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.s10,
          paddingHorizontal: spacing.screen,
          paddingBottom: insets.bottom + spacing.md,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={{ textAlign: 'center', fontSize: 15, fontFamily: fontFamily.extrabold, color: colors.text, paddingVertical: 6 }}>
          {fr.profile.title}
        </Text>

        <View style={{ alignItems: 'center', marginTop: spacing.sm }}>
          <Avatar size={80} initials={initiales(moi.data?.displayName ?? null)} />
          {moi.isPending ? (
            <View style={{ alignItems: 'center', gap: spacing.sm, marginTop: spacing.s14 }}>
              <Skeleton width={160} height={20} />
              <Skeleton width={120} height={13} />
            </View>
          ) : (
            <>
              <Text style={{ fontSize: 20, fontFamily: fontFamily.extrabold, color: colors.text, marginTop: spacing.s14 }}>
                {moi.data?.displayName || fr.profile.userFallback}
              </Text>
              {telephone ? (
                <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: 4 }}>
                  {telephone}
                </Text>
              ) : null}
            </>
          )}
        </View>

        <View style={{ marginTop: spacing.md + 2 }}>
          {moi.isPending ? (
            <Skeleton height={112} radius={radii.card} />
          ) : abonnement ? (
            <Pressable onPress={() => router.push('/(app)/subscription')} accessibilityRole="button" accessibilityLabel={fr.profile.subscription}>
              <SubscriptionCard
                planLabel={libellePlan(abonnement.planCode)}
                statut={abonnement.status === 'ACTIVE' ? fr.profile.statusActive : fr.profile.statusExpired}
                renouvellement={echeance(abonnement)}
              />
            </Pressable>
          ) : (
            <View
              style={{
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radii.card,
                padding: spacing.md,
                gap: spacing.s12,
              }}
            >
              <Text style={{ fontSize: 15, fontFamily: fontFamily.extrabold, color: colors.text }}>{fr.profile.noSubscription}</Text>
              <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted }}>{fr.profile.noSubscriptionHint}</Text>
              <PrimaryButton label={fr.profile.subscribe} onPress={() => router.push('/(app)/subscription')} />
            </View>
          )}
        </View>

        <View
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radii.card,
            marginTop: spacing.md,
            overflow: 'hidden',
          }}
        >
          {lignes.map((l, i) => (
            <Pressable
              key={l.id}
              onPress={l.onPress}
              accessibilityRole="button"
              accessibilityLabel={l.titre}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.s14,
                paddingVertical: 13,
                paddingHorizontal: spacing.md,
                borderBottomWidth: i < lignes.length - 1 ? 1 : 0,
                borderBottomColor: colors.divider,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: colors.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {l.icon}
              </View>
              <Text style={{ flex: 1, fontSize: 14.5, fontFamily: fontFamily.semibold, color: colors.text }}>{l.titre}</Text>
              {l.valeur ? (
                <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textFaint }}>{l.valeur}</Text>
              ) : null}
              <ChevronRight size={16} color={colors.textFaint} />
            </Pressable>
          ))}
        </View>

        <View style={{ marginTop: 'auto', alignItems: 'center' }}>
          <Pressable onPress={seDeconnecter} hitSlop={8} accessibilityRole="button" accessibilityLabel={fr.profile.logout} style={{ padding: spacing.s12 }}>
            <Text style={{ fontSize: 14, fontFamily: fontFamily.bold, color: colors.danger }}>{fr.profile.logout}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
