import { Image } from 'expo-image';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { cheickPhoto } from '@/data/mock';
import { fr } from '@/i18n';
import { useTheme } from '@/theme';

import { NextTrack, Pause } from './Icon';

type Props = {
  titre: string;
  progression: number; // 0..1
  onPress?: () => void;
  onTogglePlay?: () => void;
  onNext?: () => void;
};

/**
 * Mini-lecteur persistant : barre sombre #17201B dans les deux thèmes
 * (DESIGN-SYSTEM.md §3). Tap → ouvre l'écran Lecture.
 */
export function MiniPlayer({ titre, progression, onPress, onTogglePlay, onNext }: Props) {
  const { colors, radii, fontFamily, spacing, shadows } = useTheme();
  const pct = `${Math.max(0, Math.min(1, progression)) * 100}%` as const;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${fr.player.nowPlaying} : ${titre}`}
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
        source={cheickPhoto}
        style={{ width: 40, height: 40, borderRadius: 10 }}
        contentFit="cover"
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontSize: 13, fontFamily: fontFamily.bold, color: '#FFFFFF' }}>
          {titre}
        </Text>
        <View
          style={{
            height: 3,
            borderRadius: radii.pill,
            backgroundColor: 'rgba(255,255,255,0.2)',
            marginTop: 6,
            overflow: 'hidden',
          }}
        >
          <View style={{ height: 3, width: pct, borderRadius: radii.pill, backgroundColor: '#35A46C' }} />
        </View>
      </View>
      <Pressable
        onPress={onTogglePlay}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={fr.player.pause}
      >
        <Pause size={22} color="#FFFFFF" />
      </Pressable>
      <Pressable onPress={onNext} hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.player.next}>
        <NextTrack size={22} color="#FFFFFF" />
      </Pressable>
    </Pressable>
  );
}
