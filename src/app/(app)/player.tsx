import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ChevronDown,
  DotsVertical,
  Heart,
  NextTrack,
  Pause,
  PlayLarge,
  PrevTrack,
  SkipBack15,
  SkipForward15,
  Volume,
} from '@/components/Icon';
import { cheickPhoto, precheEnCours } from '@/data/mock';
import { useSecureScreen } from '@/hooks/useSecureScreen';
import { fr } from '@/i18n';
import type { VitesseLecture } from '@/services/audio/player';
import { useTheme } from '@/theme';

const VITESSES: VitesseLecture[] = [1, 1.25, 1.5, 2];

export default function PlayerScreen() {
  const { colors, typography, fontFamily, spacing, radii, shadows, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [enLecture, setEnLecture] = useState(true);
  const [favori, setFavori] = useState(true);
  const [vitesseIndex, setVitesseIndex] = useState(0);

  // Écran sensible : blocage capture d'écran (CLAUDE.md §8).
  useSecureScreen();

  const vitesse = VITESSES[vitesseIndex];
  const cycleVitesse = () => setVitesseIndex((i) => (i + 1) % VITESSES.length);
  const coverSize = Math.min(width * 0.8, 320);
  const progression = 0.38;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        paddingTop: insets.top + spacing.s10,
        paddingBottom: insets.bottom + spacing.s10,
        paddingHorizontal: spacing.screen,
      }}
    >
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.common.close}>
          <ChevronDown size={22} color={colors.text} />
        </Pressable>
        <Text style={{ fontSize: 15, fontFamily: fontFamily.extrabold, color: colors.text }}>{fr.player.nowPlaying}</Text>
        <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.common.more}>
          <DotsVertical size={22} color={colors.text} />
        </Pressable>
      </View>

      {/* Onglets */}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, paddingTop: spacing.sm, paddingBottom: spacing.s14 }}>
        <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.text, borderBottomWidth: 2, borderBottomColor: colors.primary, paddingBottom: 4 }}>
          {fr.player.tabPreche}
        </Text>
        <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textFaint }}>{fr.player.tabDetails}</Text>
      </View>

      {/* Pochette */}
      <View style={{ alignItems: 'center' }}>
        <View style={[{ width: coverSize, height: coverSize, borderRadius: radii.cover, overflow: 'hidden', backgroundColor: colors.border }, shadows.cover]}>
          <Image source={cheickPhoto} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        </View>
      </View>

      {/* Titre */}
      <View style={{ alignItems: 'center', marginTop: spacing.md }}>
        <Text style={[typography.contentTitle, { color: colors.text }]}>{precheEnCours.titre}</Text>
        <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: 4 }}>
          {fr.player.subtitle}
        </Text>
      </View>

      {/* Rangée secondaire */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.s14, paddingHorizontal: 4 }}>
        <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.player.volume}>
          <Volume size={20} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={cycleVitesse}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={`${fr.player.speed} ${vitesse}×`}
          style={{ borderWidth: 1.5, borderColor: colors.text, borderRadius: 8, paddingVertical: 2, paddingHorizontal: 7 }}
        >
          <Text style={{ fontSize: 12, fontFamily: fontFamily.extrabold, color: colors.text }}>{vitesse}×</Text>
        </Pressable>
        <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.player.back15}>
          <SkipBack15 size={22} color={colors.text} />
        </Pressable>
        <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.player.forward15}>
          <SkipForward15 size={22} color={colors.text} />
        </Pressable>
        <Pressable onPress={() => setFavori((f) => !f)} hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.player.favorite}>
          <Heart size={21} color={colors.primary} filled={favori} />
        </Pressable>
      </View>

      {/* Progression */}
      <View style={{ marginTop: spacing.s14 }}>
        <View style={{ height: 4, backgroundColor: colors.border, borderRadius: radii.pill }}>
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${progression * 100}%`, backgroundColor: colors.primary, borderRadius: radii.pill }} />
          <View
            style={{
              position: 'absolute',
              left: `${progression * 100}%`,
              top: '50%',
              width: 14,
              height: 14,
              marginLeft: -7,
              marginTop: -7,
              backgroundColor: colors.primary,
              borderRadius: radii.pill,
            }}
          />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm }}>
          <Text style={{ fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textMuted }}>12:34</Text>
          <Text style={{ fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textMuted }}>−45:12</Text>
        </View>
      </View>

      {/* Contrôles principaux */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 36, marginTop: 'auto', paddingBottom: spacing.s10 }}>
        <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.player.previous}>
          <PrevTrack size={34} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={() => setEnLecture((p) => !p)}
          accessibilityRole="button"
          accessibilityLabel={enLecture ? fr.player.pause : fr.player.play}
          style={[
            {
              width: 76,
              height: 76,
              borderRadius: radii.pill,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            },
            shadows.cta,
          ]}
        >
          {enLecture ? <Pause size={26} color={colors.onPrimary} /> : <PlayLarge size={30} color={colors.onPrimary} />}
        </Pressable>
        <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.player.next}>
          <NextTrack size={34} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}
