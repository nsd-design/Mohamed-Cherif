import React, { useRef } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  length?: number;
  value: string;
  onChange: (value: string) => void;
};

/** Saisie OTP : cases 64×72 (DESIGN-SYSTEM.md §3). La case active porte la bordure primary + curseur. */
export function OtpInput({ length = 4, value, onChange }: Props) {
  const { colors, radii, fontFamily, spacing } = useTheme();
  const inputRef = useRef<TextInput>(null);
  const activeIndex = Math.min(value.length, length - 1);

  const handleChange = (raw: string) => {
    onChange(raw.replace(/\D/g, '').slice(0, length));
  };

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      style={{ flexDirection: 'row', gap: spacing.s14, justifyContent: 'center' }}
    >
      {/* Champ réel masqué : capte la saisie et le clavier numérique. */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        maxLength={length}
        autoFocus
        accessibilityLabel="Code de vérification à quatre chiffres"
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
      />
      {Array.from({ length }).map((_, i) => {
        const filled = i < value.length;
        const isActive = i === activeIndex;
        return (
          <View
            key={i}
            style={{
              width: 64,
              height: 72,
              borderRadius: radii.cta,
              backgroundColor: colors.surface,
              borderWidth: 1.5,
              borderColor: isActive ? colors.primary : colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {filled ? (
              <Text style={{ fontSize: 26, fontFamily: fontFamily.extrabold, color: colors.text }}>
                {value[i]}
              </Text>
            ) : isActive ? (
              <View style={{ width: 2, height: 24, borderRadius: 2, backgroundColor: colors.primary }} />
            ) : null}
          </View>
        );
      })}
    </Pressable>
  );
}
