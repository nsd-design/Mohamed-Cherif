import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/** CTA vert unique par écran, ancré en bas (DESIGN-SYSTEM.md §3). */
export function PrimaryButton({ label, onPress, disabled, accessibilityLabel }: Props) {
  const { colors, radii, typography, spacing, shadows } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: pressed ? colors.primaryDeep : colors.primary,
          borderRadius: radii.cta,
          paddingVertical: spacing.md,
          opacity: disabled ? 0.4 : 1,
        },
        shadows.cta,
      ]}
    >
      <Text style={[typography.cta, { color: colors.onPrimary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
