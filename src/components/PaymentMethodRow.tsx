import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { Card } from './Icon';

type Logo =
  | { kind: 'text'; label: string; bg: string; fg: string }
  | { kind: 'card' };

type Props = {
  label: string;
  logo: Logo;
  selected?: boolean;
  onPress?: () => void;
};

/**
 * Ligne « moyen de paiement » (DESIGN-SYSTEM.md §3).
 * Les couleurs de marque (#FF7900 Orange, #FFCC00 MTN) restent locales ici : ce sont
 * des identités tierces, non des tokens de l'app.
 */
export function PaymentMethodRow({ label, logo, selected, onPress }: Props) {
  const { colors, radii, fontFamily, spacing } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      style={{
        backgroundColor: colors.surface,
        borderRadius: radii.cta,
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? colors.primary : colors.border,
        paddingVertical: spacing.s12,
        paddingHorizontal: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.s14,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: logo.kind === 'card' ? colors.text : logo.bg,
        }}
      >
        {logo.kind === 'card' ? (
          <Card size={20} color={colors.surface} />
        ) : (
          <Text style={{ fontSize: 12, fontFamily: fontFamily.extrabold, color: logo.fg }}>{logo.label}</Text>
        )}
      </View>

      <Text style={{ flex: 1, fontSize: 14, fontFamily: fontFamily.bold, color: colors.text }}>{label}</Text>

      {selected ? (
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: radii.pill,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View style={{ width: 8, height: 8, borderRadius: radii.pill, backgroundColor: colors.onPrimary }} />
        </View>
      ) : (
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: radii.pill,
            borderWidth: 1.5,
            borderColor: colors.textFaint,
          }}
        />
      )}
    </Pressable>
  );
}
