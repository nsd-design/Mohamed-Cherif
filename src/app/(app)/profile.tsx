import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { ChevronRight, Contrast, Download, Heart, Help } from '@/components/Icon';
import { SubscriptionCard } from '@/components/SubscriptionCard';
import { formatDate, fr } from '@/i18n';
import { logout } from '@/services/auth/session';
import { useTheme } from '@/theme';

export default function ProfileScreen() {
  const { colors, fontFamily, spacing, radii, scheme, toggle } = useTheme();
  const insets = useSafeAreaInsets();

  const iconColor = colors.primary;
  const lignes = [
    { id: 'downloads', titre: fr.profile.rowDownloads, valeur: '12', icon: <Download size={16} color={iconColor} />, onPress: undefined as (() => void) | undefined },
    { id: 'favorites', titre: fr.profile.rowFavorites, valeur: '8', icon: <Heart size={15} color={iconColor} />, onPress: undefined },
    { id: 'theme', titre: fr.profile.rowTheme, valeur: scheme === 'dark' ? fr.profile.themeDark : fr.profile.themeLight, icon: <Contrast size={16} color={iconColor} />, onPress: toggle },
    { id: 'help', titre: fr.profile.rowHelp, valeur: '', icon: <Help size={16} color={iconColor} />, onPress: undefined },
  ];

  const seDeconnecter = async () => {
    // Révocation serveur du refresh puis purge locale, même en cas d'échec réseau.
    await logout();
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
          <Avatar size={80} initials="AD" />
          <Text style={{ fontSize: 20, fontFamily: fontFamily.extrabold, color: colors.text, marginTop: spacing.s14 }}>
            Aïssata Diallo
          </Text>
          <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: 4 }}>
            +224 620 12 34 56
          </Text>
        </View>

        <View style={{ marginTop: spacing.md + 2 }}>
          <Pressable onPress={() => router.push('/(app)/subscription')} accessibilityRole="button" accessibilityLabel={fr.profile.subscription}>
            <SubscriptionCard
              planLabel={fr.profile.yearlyPlan}
              renouvellement={`${fr.profile.renewalPrefix}${formatDate(new Date(2027, 2, 12))}`}
            />
          </Pressable>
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
