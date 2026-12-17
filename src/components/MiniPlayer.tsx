import { Image } from 'expo-image';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { fr } from '@/i18n';
import { basculerLecture, suivant } from '@/services/audio/player';
import { aSuivant, useLecteur } from '@/stores/lecteur';
import { darkColors, lightColors, useTheme, whiteOverlays } from '@/theme';
import { cheickPhoto } from '@/theme/brand';

import { NextTrack, Pause, PlayLarge } from './Icon';

type Props = {
  onPress?: () => void;
};

/**
 * Mini-lecteur persistant : barre sombre dans les deux thèmes (DESIGN-SYSTEM.md §3),
 * synchronisé avec le service audio unique. Tap → ouvre l'écran Lecture.
 */
export function MiniPlayer({ onPress }: Props) {
  const { radii, fontFamily, spacing, shadows, colors } = useTheme();
  const preche = useLecteur((s) => s.preche);
  const statut = useLecteur((s) => s.statut);
  const positionSec = useLecteur((s) => s.positionSec);
  const dureeSec = useLecteur((s) => s.dureeSec);
  const suivantDisponible = useLecteur(aSuivant);

  if (!preche) return null;

  const progression = dureeSec > 0 ? Math.max(0, Math.min(1, positionSec / dureeSec)) : 0;
  const enLecture = statut === 'lecture' || statut === 'chargement';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${fr.player.nowPlaying} : ${preche.titre}`}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.s12,
          marginHorizontal: spacing.md,
          backgroundColor: colors.playerBar,
          borderRadius: radii.card,
          paddingVertical: spacing.s10,
          paddingHorizontal: spacing.s14,
        },
        shadows.miniPlayer,
      ]}
    >
      <Image
        source={preche.couvertureUrl ? { uri: preche.couvertureUrl } : cheickPhoto}
        placeholder={cheickPhoto}
        style={{ width: 40, height: 40, borderRadius: 10 }}
        contentFit="cover"
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontSize: 13, fontFamily: fontFamily.bold, color: lightColors.onPrimary }}>
          {preche.titre}
        </Text>
        <View
          style={{
            height: 3,
            borderRadius: radii.pill,
            backgroundColor: whiteOverlays.track,
            marginTop: 6,
            overflow: 'hidden',
          }}
        >
          <View style={{ height: 3, width: `${progression * 100}%`, borderRadius: radii.pill, backgroundColor: darkColors.primary }} />
        </View>
      </View>
      <Pressable
        onPress={() => void basculerLecture()}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={enLecture ? fr.player.pause : fr.player.play}
      >
        {enLecture ? <Pause size={22} color={lightColors.onPrimary} /> : <PlayLarge size={22} color={lightColors.onPrimary} />}
      </Pressable>
      {/* DESIGN-SYSTEM.md : mini-lecteur = pause + suivant. */}
      <Pressable
        onPress={() => void suivant()}
        disabled={!suivantDisponible}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={fr.player.next}
        accessibilityState={{ disabled: !suivantDisponible }}
        style={{ opacity: suivantDisponible ? 1 : 0.4 }}
      >
        <NextTrack size={22} color={lightColors.onPrimary} />
      </Pressable>
    </Pressable>
  );
}
