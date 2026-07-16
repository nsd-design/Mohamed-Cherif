import React from 'react';
import { Pressable, Text } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  label: string;
  active?: boolean;
  onPress?: () => void;
};

/** Chip de filtre (pill). Actif = primary/blanc ; inactif = surface/border (DESIGN-SYSTEM.md §3). */
export function Chip({ label, active, onPress }: Props) {
  const { colors, radii, fontFamily, spacing } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      accessibilityLabel={label}
      hitSlop={8}
      style={{
        borderRadius: radii.pill,
        paddingVertical: 7,
        paddingHorizontal: spacing.s14,
        backgroundColor: active ? colors.primary : colors.surface,
        borderWidth: active ? 0 : 1,
        borderColor: colors.border,
      }}
    >
      <Text
        style={{
          fontSize: 13,
          fontFamily: active ? fontFamily.bold : fontFamily.semibold,
          color: active ? colors.onPrimary : colors.text,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
