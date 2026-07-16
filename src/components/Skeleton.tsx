import React, { useEffect, useState } from 'react';
import { Animated, View, type DimensionValue } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  width?: DimensionValue;
  height?: number;
  radius?: number;
};

/**
 * Bloc gris animé pour les états vides / chargement (DESIGN-SYSTEM.md §5).
 * Jamais de spinner plein écran.
 */
export function Skeleton({ width = '100%', height = 16, radius }: Props) {
  const { colors, radii } = useTheme();
  const [opacity] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={{
        width,
        height,
        borderRadius: radius ?? radii.thumb,
        backgroundColor: colors.border,
        opacity,
      }}
    />
  );
}

/** Squelette d'une ligne de prêche (liste en chargement), aligné sur PrecheRow. */
export function PrecheRowSkeleton() {
  const { colors, radii, spacing } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.s14,
        paddingVertical: 13,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
      }}
    >
      <Skeleton width={52} height={52} radius={radii.thumb} />
      <View style={{ flex: 1, gap: 8 }}>
        <Skeleton width="70%" height={14} radius={7} />
        <Skeleton width="45%" height={11} radius={6} />
      </View>
    </View>
  );
}
