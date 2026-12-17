import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Chip } from '@/components/Chip';
import { Search } from '@/components/Icon';
import { MiniPlayer } from '@/components/MiniPlayer';
import { PrecheRow } from '@/components/PrecheRow';
import { Skeleton } from '@/components/Skeleton';
import { usePreches } from '@/hooks/useCatalogue';
import { fr, messageErreur } from '@/i18n';
import { ApiError } from '@/services/api/client';
import { jouer } from '@/services/audio/player';
import { useLecteur } from '@/stores/lecteur';
import { prechesTelecharges, useTelechargements } from '@/stores/telechargements';
import { useTheme } from '@/theme';
import type { Preche } from '@/types';

type Filtre = 'tous' | 'favoris' | 'telecharges';

const DELAI_RECHERCHE_MS = 350;

function useDebounce(valeur: string, delai: number): string {
  const [stable, setStable] = useState(valeur);
  useEffect(() => {
    const id = setTimeout(() => setStable(valeur), delai);
    return () => clearTimeout(id);
  }, [valeur, delai]);
  return stable;
}

export default function PrayersScreen() {
  const { colors, typography, fontFamily, spacing, radii, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const [filtre, setFiltre] = useState<Filtre>('tous');
  const [saisie, setSaisie] = useState('');
  const recherche = useDebounce(saisie.trim(), DELAI_RECHERCHE_MS);

  const local = filtre === 'telecharges';
  const requete = usePreches(filtre === 'favoris' ? 'favorites' : 'all', recherche, !local);
  const parId = useTelechargements((s) => s.parId);
  const lancerTelechargement = useTelechargements((s) => s.lancer);
  const annulerTelechargement = useTelechargements((s) => s.annuler);
  const lecteurActif = useLecteur((s) => s.preche !== null);

  // « Téléchargés » est un filtre client (API-MOBILE.md §5.3) : lisible hors ligne.
  const preches = useMemo<Preche[]>(() => {
    if (!local) return requete.data?.pages.flatMap((p) => p.preches) ?? [];
    const q = recherche.toLocaleLowerCase('fr');
    return prechesTelecharges(parId).filter((p) => !q || p.titre.toLocaleLowerCase('fr').includes(q));
  }, [local, requete.data, parId, recherche]);

  const total = requete.data?.pages[0]?.total;
  const chargementInitial = !local && requete.isPending;
  const erreur = !local && requete.isError ? (requete.error instanceof ApiError ? requete.error.code : null) : undefined;

  const ouvrir = (preche: Preche) => {
    // La liste affichée (filtre et recherche compris) devient la file précédent / suivant.
    void jouer(preche, { file: preches });
    router.push('/(app)/player');
  };

  // Même règle que l'écran Lecture : le serveur décide (`autorise`), l'app applique.
  const basculerTelechargement = (preche: Preche) => {
    const etat = parId[preche.id];
    if (etat?.statut === 'en-cours') annulerTelechargement(preche.id);
    else if (!etat || etat.statut === 'erreur') {
      if (preche.autorise) void lancerTelechargement(preche);
    }
  };

  const messageVide = local ? fr.prayers.emptyDownloaded : recherche ? fr.prayers.emptySearch : fr.prayers.empty;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <View style={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.screen }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={[typography.screenTitle, { color: colors.text }]}>{fr.prayers.title}</Text>
            {total != null && !local ? (
              <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: 2 }}>
                {total} {fr.prayers.countSuffix}
              </Text>
            ) : (
              <View style={{ marginTop: spacing.xs }}>
                {chargementInitial ? <Skeleton width={120} height={13} /> : null}
              </View>
            )}
          </View>
          <Pressable
            onPress={() => router.push('/(app)/profile')}
            accessibilityRole="button"
            accessibilityLabel={fr.profile.title}
            hitSlop={8}
          >
            <Avatar size={40} border={2} />
          </Pressable>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.s10,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radii.field,
            paddingHorizontal: spacing.s14,
            marginTop: spacing.md,
          }}
        >
          <Search size={18} color={colors.textFaint} />
          <TextInput
            value={saisie}
            onChangeText={setSaisie}
            placeholder={fr.prayers.searchPlaceholder}
            placeholderTextColor={colors.textFaint}
            accessibilityLabel={fr.prayers.searchPlaceholder}
            returnKeyType="search"
            autoCorrect={false}
            clearButtonMode="while-editing"
            style={{ flex: 1, paddingVertical: spacing.s12, fontSize: 14, fontFamily: fontFamily.semibold, color: colors.text }}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.s14 }}>
          <Chip label={fr.prayers.filterAll} active={filtre === 'tous'} onPress={() => setFiltre('tous')} />
          <Chip label={fr.prayers.filterFavorites} active={filtre === 'favoris'} onPress={() => setFiltre('favoris')} />
          <Chip label={fr.prayers.filterDownloaded} active={filtre === 'telecharges'} onPress={() => setFiltre('telecharges')} />
        </View>
      </View>

      {chargementInitial ? (
        <View style={{ paddingHorizontal: spacing.screen, paddingTop: spacing.md, gap: spacing.md }} accessibilityElementsHidden>
          {Array.from({ length: 6 }, (_, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s14 }}>
              <Skeleton width={52} height={52} radius={radii.thumb} />
              <View style={{ flex: 1, gap: spacing.sm }}>
                <Skeleton width="70%" height={14} />
                <Skeleton width="40%" height={12} />
              </View>
            </View>
          ))}
        </View>
      ) : erreur !== undefined && preches.length === 0 ? (
        <View style={{ alignItems: 'center', paddingHorizontal: spacing.screen, paddingVertical: spacing.xl, gap: spacing.md }}>
          <Text accessibilityLiveRegion="polite" style={{ fontSize: 14, fontFamily: fontFamily.semibold, color: colors.textMuted, textAlign: 'center' }}>
            {messageErreur(erreur)}
          </Text>
          <Pressable
            onPress={() => void requete.refetch()}
            accessibilityRole="button"
            accessibilityLabel={fr.prayers.retry}
            style={{ minHeight: spacing.xxl, justifyContent: 'center', paddingHorizontal: spacing.md }}
          >
            <Text style={{ fontSize: 14, fontFamily: fontFamily.extrabold, color: colors.primary }}>{fr.prayers.retry}</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={preches}
          keyExtractor={(p) => p.id}
          extraData={parId}
          renderItem={({ item }) => (
            <PrecheRow
              preche={item}
              telechargement={parId[item.id]}
              onPress={() => ouvrir(item)}
              onTelechargement={() => basculerTelechargement(item)}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: spacing.screen, paddingTop: spacing.xs + 2, paddingBottom: spacing.md }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (!local && requete.hasNextPage && !requete.isFetchingNextPage) void requete.fetchNextPage();
          }}
          refreshing={!local && requete.isRefetching && !requete.isFetchingNextPage}
          onRefresh={local ? undefined : () => void requete.refetch()}
          ListFooterComponent={
            requete.isFetchingNextPage ? (
              <View style={{ paddingVertical: spacing.md, gap: spacing.sm }}>
                <Skeleton width="70%" height={14} />
                <Skeleton width="40%" height={12} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <Text style={{ fontSize: 14, fontFamily: fontFamily.semibold, color: colors.textMuted, paddingVertical: spacing.xl, textAlign: 'center' }}>
              {messageVide}
            </Text>
          }
        />
      )}

      {lecteurActif ? (
        <View style={{ marginBottom: insets.bottom + spacing.s10 }}>
          <MiniPlayer onPress={() => router.push('/(app)/player')} />
        </View>
      ) : null}
    </View>
  );
}
