import { Image } from 'expo-image';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { formatDate, formatDuree, fr } from '@/i18n';
import type { EtatTelechargement } from '@/stores/telechargements';
import { useTheme } from '@/theme';
import { cheickPhoto } from '@/theme/brand';
import type { Preche } from '@/types';

import { Check, Download, Play } from './Icon';

type Props = {
  preche: Preche;
  /** État du téléchargement hors ligne de ce prêche (absent : jamais téléchargé). */
  telechargement?: EtatTelechargement;
  onPress?: () => void;
  /** Lance, relance ou annule le téléchargement selon l'état courant. */
  onTelechargement?: () => void;
};

/** Visuel 36 px ; hitSlop pour une cible tactile ≥ 44 px (CLAUDE.md §5). */
const BOUTON = 36;
const HIT_SLOP = 4;

/**
 * Ligne de liste d'un prêche (DESIGN-SYSTEM.md §3) : la ligne et le bouton rond
 * lancent la lecture ; le bouton de téléchargement est une action distincte.
 * Le droit de télécharger vient du serveur (`autorise` = `entitled`).
 */
export function PrecheRow({ preche, telechargement, onPress, onTelechargement }: Props) {
  const { colors, radii, typography, fontFamily, spacing } = useTheme();
  const duree = formatDuree(Math.max(1, Math.round(preche.dureeSec / 60)));
  const meta = [preche.date ? formatDate(preche.date) : null, duree].filter(Boolean).join(' · ');
  const reserve = !preche.autorise;

  const statut = telechargement?.statut;
  const termine = statut === 'termine';
  const enCours = statut === 'en-cours' ? telechargement : null;
  const telechargementBloque = reserve && !termine;

  const libelleTelechargement = termine
    ? fr.player.downloaded
    : enCours
      ? fr.player.downloadCancel
      : statut === 'erreur'
        ? fr.prayers.downloadRetry
        : fr.player.download;

  const pastille = {
    width: BOUTON,
    height: BOUTON,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.s10,
        paddingVertical: 13,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
      }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={[preche.titre, meta, reserve ? fr.prayers.premium : null, termine ? fr.prayers.downloadedA11y : null]
          .filter(Boolean)
          .join(', ')}
        style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.s14 }}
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
          {enCours ? (
            <View style={{ height: 3, borderRadius: radii.pill, backgroundColor: colors.border, marginTop: 6, overflow: 'hidden' }}>
              <View style={{ height: 3, width: `${Math.round(enCours.progression * 100)}%`, backgroundColor: colors.primary }} />
            </View>
          ) : null}
        </View>
      </Pressable>

      {/* Téléchargement : une fois terminé, la suppression se fait depuis l'écran Lecture. */}
      <Pressable
        onPress={onTelechargement}
        disabled={termine || telechargementBloque || !onTelechargement}
        hitSlop={HIT_SLOP}
        accessibilityRole="button"
        accessibilityLabel={`${libelleTelechargement}, ${preche.titre}`}
        accessibilityState={{ disabled: termine || telechargementBloque, busy: !!enCours }}
        style={[pastille, { opacity: telechargementBloque ? 0.4 : 1 }]}
      >
        {termine ? (
          <Check size={18} color={colors.primary} />
        ) : enCours ? (
          <Text style={{ fontSize: 11, fontFamily: fontFamily.bold, color: colors.primary }}>
            {`${Math.round(enCours.progression * 100)} %`}
          </Text>
        ) : (
          <Download size={18} color={statut === 'erreur' ? colors.danger : colors.textMuted} />
        )}
      </Pressable>

      <Pressable
        onPress={onPress}
        hitSlop={HIT_SLOP}
        accessibilityRole="button"
        accessibilityLabel={`${fr.prayers.playA11yPrefix}${preche.titre}`}
        style={[pastille, { backgroundColor: colors.primarySoft, opacity: reserve ? 0.5 : 1 }]}
      >
        <Play size={14} color={colors.primary} />
      </Pressable>
    </View>
  );
}
