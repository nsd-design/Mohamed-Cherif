import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Chip } from '@/components/Chip';
import { Search } from '@/components/Icon';
import { MiniPlayer } from '@/components/MiniPlayer';
import { PrecheRow } from '@/components/PrecheRow';
import { precheEnCours, prechesMock, totalPreches } from '@/data/mock';
import { fr } from '@/i18n';
import { useTheme } from '@/theme';
import type { Preche } from '@/types';

type Filtre = 'tous' | 'favoris' | 'telecharges';

export default function PrayersScreen() {
  const { colors, typography, fontFamily, spacing, radii, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const [filtre, setFiltre] = useState<Filtre>('tous');

  // Tri chronologique décroissant (DESIGN-SYSTEM.md §4).
  const preches = useMemo<Preche[]>(() => {
    const tries = [...prechesMock].sort((a, b) => b.date.getTime() - a.date.getTime());
    if (filtre === 'favoris') return tries.filter((p) => p.favori);
    if (filtre === 'telecharges') return tries.filter((p) => p.telecharge);
    return tries;
  }, [filtre]);

  const ouvrirLecteur = () => router.push('/(app)/player');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <View style={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.screen }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={[typography.screenTitle, { color: colors.text }]}>{fr.prayers.title}</Text>
            <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: 2 }}>
              {totalPreches} {fr.prayers.countSuffix}
            </Text>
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

        <Pressable
          accessibilityRole="search"
          accessibilityLabel={fr.prayers.searchPlaceholder}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.s10,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radii.field,
            paddingVertical: spacing.s12,
            paddingHorizontal: spacing.s14,
            marginTop: spacing.md,
          }}
        >
          <Search size={18} color={colors.textFaint} />
          <Text style={{ fontSize: 14, fontFamily: fontFamily.semibold, color: colors.textFaint }}>
            {fr.prayers.searchPlaceholder}
          </Text>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.s14 }}>
          <Chip label={fr.prayers.filterAll} active={filtre === 'tous'} onPress={() => setFiltre('tous')} />
          <Chip label={fr.prayers.filterFavorites} active={filtre === 'favoris'} onPress={() => setFiltre('favoris')} />
          <Chip label={fr.prayers.filterDownloaded} active={filtre === 'telecharges'} onPress={() => setFiltre('telecharges')} />
        </View>
      </View>

      <FlatList
        style={{ flex: 1 }}
        data={preches}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PrecheRow preche={item} onPress={ouvrirLecteur} />}
        contentContainerStyle={{ paddingHorizontal: spacing.screen, paddingTop: spacing.xs + 2 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <Text style={{ fontSize: 14, fontFamily: fontFamily.semibold, color: colors.textMuted, paddingVertical: spacing.xl, textAlign: 'center' }}>
            {fr.prayers.empty}
          </Text>
        }
      />

      <View style={{ marginBottom: insets.bottom + spacing.s10 }}>
        <MiniPlayer
          titre={precheEnCours.titre}
          progression={0.38}
          onPress={ouvrirLecteur}
          onTogglePlay={() => {}}
          onNext={() => {}}
        />
      </View>
    </View>
  );
}
