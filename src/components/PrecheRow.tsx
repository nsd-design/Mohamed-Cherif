import { Image } from 'expo-image';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { cheickPhoto } from '@/data/mock';
import { formatDate, formatDuree } from '@/i18n';
import { useTheme } from '@/theme';
import type { Preche } from '@/types';

import { Check, Play } from './Icon';

type Props = {
  preche: Preche;
  onPress?: () => void;
};

/** Ligne de liste d'un prêche (DESIGN-SYSTEM.md §3). Cible tactile ≥ 64. */
export function PrecheRow({ preche, onPress }: Props) {
  const { colors, radii, typography, spacing } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${preche.titre}, ${formatDate(preche.date)}, ${formatDuree(preche.dureeMinutes)}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.s14,
        paddingVertical: 13,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
      }}
    >
      <Image
        source={cheickPhoto}
        style={{ width: 52, height: 52, borderRadius: radii.thumb, backgroundColor: colors.border }}
        contentFit="cover"
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[typography.rowTitle, { color: colors.text }]}>
          {preche.titre}
        </Text>
        <Text style={[typography.meta, { color: colors.textMuted, marginTop: 3 }]}>
          {formatDate(preche.date)} · {formatDuree(preche.dureeMinutes)}
        </Text>
      </View>

      {preche.telecharge ? <Check size={18} color={colors.primary} /> : null}

      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: radii.pill,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Play size={14} color={colors.primary} />
      </View>
    </Pressable>
  );
}
