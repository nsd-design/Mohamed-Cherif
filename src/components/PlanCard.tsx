import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  titre: string;
  note: string;
  prix: string;
  periode: string;
  badge?: string;
  selected?: boolean;
  onPress?: () => void;
};

/** Carte de plan d'abonnement (DESIGN-SYSTEM.md §3). Sélection = bordure 1.5 px primary. */
export function PlanCard({ titre, note, prix, periode, badge, selected, onPress }: Props) {
  const { colors, radii, fontFamily, spacing } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={`${titre}, ${prix} ${periode}`}
      style={{
        backgroundColor: colors.surface,
        borderRadius: radii.card,
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? colors.primary : colors.border,
        paddingVertical: spacing.s14,
        paddingHorizontal: spacing.md + 2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.s14,
      }}
    >
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: -10,
            left: 18,
            backgroundColor: colors.primary,
            borderRadius: radii.pill,
            paddingVertical: 3,
            paddingHorizontal: 10,
          }}
        >
          <Text style={{ fontSize: 11, fontFamily: fontFamily.extrabold, color: colors.onPrimary }}>
            {badge}
          </Text>
        </View>
      ) : null}

      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontFamily: fontFamily.extrabold, color: colors.text }}>{titre}</Text>
        <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: 3 }}>
          {note}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ fontSize: 18, fontFamily: fontFamily.extrabold, color: colors.text }}>{prix}</Text>
        <Text style={{ fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textMuted }}>
          {periode}
        </Text>
      </View>
    </Pressable>
  );
}
