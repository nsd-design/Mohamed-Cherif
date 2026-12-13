import { Image } from 'expo-image';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { formatDate, formatDuree, fr } from '@/i18n';
import { useTheme } from '@/theme';
import { cheickPhoto } from '@/theme/brand';
import type { Preche } from '@/types';

import { Check, Play } from './Icon';

type Props = {
  preche: Preche;
  telecharge?: boolean;
  /** Progression 0..1 d'un téléchargement en cours. */
  progression?: number | null;
  onPress?: () => void;
};

/** Ligne de liste d'un prêche (DESIGN-SYSTEM.md §3). Cible tactile ≥ 64. */
export function PrecheRow({ preche, telecharge, progression, onPress }: Props) {
  const { colors, radii, typography, spacing } = useTheme();
  const duree = formatDuree(Math.max(1, Math.round(preche.dureeSec / 60)));
  const meta = [preche.date ? formatDate(preche.date) : null, duree].filter(Boolean).join(' · ');
  const reserve = !preche.autorise;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[preche.titre, meta, reserve ? fr.prayers.premium : null, telecharge ? fr.prayers.downloadedA11y : null]
        .filter(Boolean)
        .join(', ')}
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
        source={preche.couvertureUrl ? { uri: preche.couvertureUrl } : cheickPhoto}
        placeholder={cheickPhoto}
        style={{ width: 52, height: 52, borderRadius: radii.thumb, backgroundColor: colors.border }}
        contentFit="cover"
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[typography.rowTitle, { color: colors.text }]}>
          {preche.titre}
        </Text>
        <Text numberOfLines={1} style={[typography.meta, { color: colors.textMuted, marginTop: 3 }]}>
          {meta}
          {reserve ? ` · ${fr.prayers.premium}` : ''}
        </Text>
        {progression != null ? (
          <View style={{ height: 3, borderRadius: radii.pill, backgroundColor: colors.border, marginTop: 6, overflow: 'hidden' }}>
            <View style={{ height: 3, width: `${Math.round(progression * 100)}%`, backgroundColor: colors.primary }} />
          </View>
        ) : null}
      </View>

      {telecharge ? <Check size={18} color={colors.primary} /> : null}

      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: radii.pill,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: reserve ? 0.5 : 1,
        }}
      >
        <Play size={14} color={colors.primary} />
      </View>
    </Pressable>
  );
}
