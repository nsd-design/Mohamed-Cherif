import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Check, ChevronDown, Download, Heart, NextTrack, Pause, PlayLarge, PrevTrack, SkipBack15, SkipForward15 } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useBasculerFavori, usePreche } from '@/hooks/useCatalogue';
import { useSecureScreen } from '@/hooks/useSecureScreen';
import { formatChrono, fr, messageErreur } from '@/i18n';
import {
  allerA,
  basculerLecture,
  definirVitesse,
  precedent,
  SAUT_SEC,
  sauter,
  suivant,
  vitesseSuivante,
} from '@/services/audio/player';
import { aSuivant, useLecteur } from '@/stores/lecteur';
import { useTelechargements } from '@/stores/telechargements';
import { useTheme } from '@/theme';
import { cheickPhoto } from '@/theme/brand';

type Onglet = 'preche' | 'details';

export default function PlayerScreen() {
  const { colors, typography, fontFamily, spacing, radii, shadows, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [onglet, setOnglet] = useState<Onglet>('preche');
  const [largeurBarre, setLargeurBarre] = useState(0);

  // Écran sensible : blocage capture d'écran (CLAUDE.md §9).
  useSecureScreen();

  const preche = useLecteur((s) => s.preche);
  const statut = useLecteur((s) => s.statut);
  const positionSec = useLecteur((s) => s.positionSec);
  const dureeSec = useLecteur((s) => s.dureeSec);
  const vitesse = useLecteur((s) => s.vitesse);
  const erreur = useLecteur((s) => s.erreur);
  const suivantDisponible = useLecteur(aSuivant);

  const detail = usePreche(preche?.id);
  const favori = detail.data?.favori ?? preche?.favori ?? false;
  const basculerFavori = useBasculerFavori();

  const telechargement = useTelechargements((s) => (preche ? s.parId[preche.id] : undefined));
  const lancerTelechargement = useTelechargements((s) => s.lancer);
  const annulerTelechargement = useTelechargements((s) => s.annuler);
  const supprimerTelechargement = useTelechargements((s) => s.supprimer);

  if (!preche) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  const coverSize = Math.min(width * 0.72, 300);
  const duree = dureeSec > 0 ? dureeSec : preche.dureeSec;
  const progression = duree > 0 ? Math.max(0, Math.min(1, positionSec / duree)) : 0;
  const enLecture = statut === 'lecture' || statut === 'chargement';
  const abonnementRequis = erreur === 'subscription-required';

  const surLayoutBarre = (e: LayoutChangeEvent) => setLargeurBarre(e.nativeEvent.layout.width);
  const chercher = (x: number) => {
    if (largeurBarre > 0 && duree > 0) void allerA((Math.max(0, Math.min(x, largeurBarre)) / largeurBarre) * duree);
  };

  const actionTelechargement = () => {
    if (!telechargement || telechargement.statut === 'erreur') void lancerTelechargement({ ...preche, favori });
    else if (telechargement.statut === 'en-cours') annulerTelechargement(preche.id);
    else void supprimerTelechargement(preche.id);
  };
  const libelleTelechargement =
    telechargement?.statut === 'en-cours'
      ? fr.player.downloadCancel
      : telechargement?.statut === 'termine'
        ? fr.player.downloadRemove
        : fr.player.download;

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

      {/* En-tête */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.common.close}>
          <ChevronDown size={22} color={colors.text} />
        </Pressable>
        <Text style={{ fontSize: 15, fontFamily: fontFamily.extrabold, color: colors.text }}>{fr.player.nowPlaying}</Text>
        <View style={{ width: 22 }} />
      </View>

      {/* Onglets */}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, paddingTop: spacing.sm, paddingBottom: spacing.s14 }}>
        {(['preche', 'details'] as const).map((o) => (
          <Pressable
            key={o}
            onPress={() => setOnglet(o)}
            hitSlop={12}
            accessibilityRole="tab"
            accessibilityState={{ selected: onglet === o }}
            accessibilityLabel={o === 'preche' ? fr.player.tabPreche : fr.player.tabDetails}
          >
            <Text
              style={{
                fontSize: 13,
                fontFamily: fontFamily.semibold,
                color: onglet === o ? colors.text : colors.textFaint,
                borderBottomWidth: 2,
                borderBottomColor: onglet === o ? colors.primary : 'transparent',
                paddingBottom: 4,
              }}
            >
              {o === 'preche' ? fr.player.tabPreche : fr.player.tabDetails}
            </Text>
          </Pressable>
        ))}
      </View>

      {onglet === 'preche' ? (
        <View style={{ alignItems: 'center' }}>
          <View style={[{ width: coverSize, height: coverSize, borderRadius: radii.cover, overflow: 'hidden', backgroundColor: colors.border }, shadows.cover]}>
            <Image
              source={preche.couvertureUrl ? { uri: preche.couvertureUrl } : cheickPhoto}
              placeholder={cheickPhoto}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
            />
          </View>
        </View>
      ) : (
        <ScrollView style={{ maxHeight: coverSize }} contentContainerStyle={{ paddingVertical: spacing.sm }}>
          <Text style={[typography.bodyRegular, { color: colors.text }]}>
            {detail.data?.description || fr.player.noDescription}
          </Text>
        </ScrollView>
      )}

      {/* Titre */}
      <View style={{ alignItems: 'center', marginTop: spacing.md }}>
        <Text numberOfLines={2} style={[typography.contentTitle, { color: colors.text, textAlign: 'center' }]}>
          {preche.titre}
        </Text>
        <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: 4 }}>
          {preche.theme ? `${fr.player.artist} · ${preche.theme}` : fr.player.artist}
        </Text>
      </View>

      {/* Rangée secondaire (DESIGN-SYSTEM.md) : téléchargement, vitesse, ±15 s, favori */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.s14, paddingHorizontal: 4 }}>
        <Pressable
          onPress={actionTelechargement}
          disabled={!preche.autorise && telechargement?.statut !== 'termine'}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={libelleTelechargement}
          accessibilityState={{ disabled: !preche.autorise && telechargement?.statut !== 'termine' }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, opacity: preche.autorise || telechargement ? 1 : 0.4 }}
        >
          {telechargement?.statut === 'termine' ? <Check size={20} color={colors.primary} /> : <Download size={20} color={colors.text} />}
          {telechargement?.statut === 'en-cours' ? (
            <Text style={{ fontSize: 12, fontFamily: fontFamily.bold, color: colors.textMuted }}>
              {`${Math.round(telechargement.progression * 100)} %`}
            </Text>
          ) : null}
        </Pressable>
        <Pressable
          onPress={() => void definirVitesse(vitesseSuivante(vitesse))}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={`${fr.player.speed} ${vitesse}×`}
          style={{ borderWidth: 1.5, borderColor: colors.text, borderRadius: 8, paddingVertical: 2, paddingHorizontal: 7 }}
        >
          <Text style={{ fontSize: 12, fontFamily: fontFamily.extrabold, color: colors.text }}>{vitesse}×</Text>
        </Pressable>
        <Pressable onPress={() => void sauter(-SAUT_SEC)} hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.player.back15}>
          <SkipBack15 size={22} color={colors.text} />
        </Pressable>
        <Pressable onPress={() => void sauter(SAUT_SEC)} hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.player.forward15}>
          <SkipForward15 size={22} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={() => basculerFavori.mutate({ id: preche.id, favori: !favori })}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={favori ? fr.player.favoriteRemove : fr.player.favorite}
          accessibilityState={{ selected: favori }}
        >
          <Heart size={21} color={colors.primary} filled={favori} />
        </Pressable>
      </View>

      {telechargement?.statut === 'erreur' ? (
        <Text style={{ fontSize: 12, fontFamily: fontFamily.semibold, color: colors.danger, marginTop: spacing.sm }}>
          {messageErreur(telechargement.code)}
        </Text>
      ) : telechargement?.statut === 'termine' ? (
        <Text style={{ fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: spacing.sm }}>
          {fr.player.downloaded}
        </Text>
      ) : null}

      {/* Progression (toucher pour se déplacer) */}
      <View style={{ marginTop: spacing.s14 }}>
        <Pressable
          onLayout={surLayoutBarre}
          onPress={(e) => chercher(e.nativeEvent.locationX)}
          accessibilityRole="adjustable"
          accessibilityLabel={fr.player.seek}
          accessibilityValue={{ min: 0, max: Math.round(duree), now: Math.round(positionSec), text: formatChrono(positionSec) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => void sauter(e.nativeEvent.actionName === 'increment' ? SAUT_SEC : -SAUT_SEC)}
          style={{ paddingVertical: spacing.s10 }}
        >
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
        </Pressable>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textMuted }}>{formatChrono(positionSec)}</Text>
          <Text style={{ fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textMuted }}>
            {`−${formatChrono(Math.max(0, duree - positionSec))}`}
          </Text>
        </View>
      </View>

      {erreur && !abonnementRequis ? (
        <Text accessibilityLiveRegion="polite" style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.danger, textAlign: 'center', marginTop: spacing.md }}>
          {messageErreur(erreur)}
        </Text>
      ) : null}

      {/* Contrôles principaux : précédent, lecture, suivant (pas d'aléatoire ni de répétition) */}
      {abonnementRequis ? (
        <View style={{ marginTop: 'auto', gap: spacing.md }}>
          <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted, textAlign: 'center' }}>
            {messageErreur(erreur)}
          </Text>
          <PrimaryButton label={fr.player.subscribe} onPress={() => router.push('/(app)/subscription')} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 36, marginTop: 'auto', paddingBottom: spacing.s10 }}>
          <Pressable onPress={() => void precedent()} hitSlop={12} accessibilityRole="button" accessibilityLabel={fr.player.previous}>
            <PrevTrack size={34} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={() => void basculerLecture()}
            accessibilityRole="button"
            accessibilityLabel={enLecture ? fr.player.pause : erreur ? fr.player.retry : fr.player.play}
            accessibilityState={{ busy: statut === 'chargement' }}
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
          <Pressable
            onPress={() => void suivant()}
            disabled={!suivantDisponible}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={fr.player.next}
            accessibilityState={{ disabled: !suivantDisponible }}
            style={{ opacity: suivantDisponible ? 1 : 0.4 }}
          >
            <NextTrack size={34} color={colors.text} />
          </Pressable>
        </View>
      )}
    </View>
  );
}
