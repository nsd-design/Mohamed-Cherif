import React from 'react';
import { Text, View } from 'react-native';

import { fr } from '@/i18n';
import { useTheme, whiteOverlays } from '@/theme';

type Props = {
  planLabel: string;
  /** Libellé de statut déjà traduit (ACTIF / EXPIRÉ). */
  statut: string;
  renouvellement: string;
};

/** Carte d'abonnement du profil : fond primary, cercle décoratif, badge statut (DESIGN-SYSTEM.md §3). */
export function SubscriptionCard({ planLabel, statut, renouvellement }: Props) {
  const { colors, radii, fontFamily, spacing } = useTheme();

  return (
    <View
      style={{
        backgroundColor: colors.primary,
        borderRadius: radii.card,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md + 2,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          position: 'absolute',
          right: -20,
          top: -20,
          width: 110,
          height: 110,
          borderRadius: radii.pill,
          backgroundColor: whiteOverlays.subtle,
        }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 13, fontFamily: fontFamily.bold, color: colors.onPrimary, opacity: 0.85 }}>
          {fr.profile.subscription}
        </Text>
        <View
          style={{
            backgroundColor: whiteOverlays.medium,
            borderRadius: radii.pill,
            paddingVertical: 3,
            paddingHorizontal: 10,
          }}
        >
          <Text style={{ fontSize: 11, fontFamily: fontFamily.extrabold, color: colors.onPrimary }}>
            {statut}
          </Text>
        </View>
      </View>
      <Text style={{ fontSize: 18, fontFamily: fontFamily.extrabold, color: colors.onPrimary, marginTop: spacing.sm }}>
        {planLabel}
      </Text>
      <Text style={{ fontSize: 12.5, fontFamily: fontFamily.semibold, color: colors.onPrimary, opacity: 0.85, marginTop: 4 }}>
        {renouvellement}
      </Text>
    </View>
  );
}
