import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { fr } from '@/i18n';
import { useTheme } from '@/theme';

import { ChevronLeft } from './Icon';

type Props = {
  title?: string;
  onBack?: () => void;
};

/**
 * Header générique : bouton retour rond à gauche + titre centré.
 * Réutilisé par OTP et Abonnement (DESIGN-SYSTEM.md §4).
 */
export function ScreenHeader({ title, onBack }: Props) {
  const { colors, radii, fontFamily } = useTheme();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Pressable
        onPress={onBack}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={fr.common.back}
        style={{
          width: 38,
          height: 38,
          borderRadius: radii.pill,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ChevronLeft size={18} color={colors.text} />
      </Pressable>

      {title ? (
        <Text style={{ fontSize: 15, fontFamily: fontFamily.extrabold, color: colors.text }}>{title}</Text>
      ) : null}
      {/* Symétrie : espace équivalent au bouton retour pour centrer le titre. */}
      <View style={{ width: 38 }} />
    </View>
  );
}
