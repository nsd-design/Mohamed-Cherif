import { Image } from 'expo-image';
import React from 'react';
import { Text, View } from 'react-native';

import { cheickPhoto } from '@/theme/brand';
import { useTheme } from '@/theme';

type Props = {
  size: number;
  /** Épaisseur de la bordure primary (0 = aucune). */
  border?: number;
  /** Initiales : rend un disque primary au lieu de la photo. */
  initials?: string;
};

/** Avatar : photo du Cheick bordée primary, ou initiales sur fond primary (DESIGN-SYSTEM.md §3). */
export function Avatar({ size, border = 0, initials }: Props) {
  const { colors, radii, fontFamily } = useTheme();

  if (initials) {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: radii.pill,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: size * 0.375, fontFamily: fontFamily.extrabold, color: colors.onPrimary }}>
          {initials}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radii.pill,
        borderWidth: border,
        borderColor: colors.primary,
        overflow: 'hidden',
      }}
    >
      <Image source={cheickPhoto} style={{ width: '100%', height: '100%' }} contentFit="cover" />
    </View>
  );
}
