import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { ChevronDown } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { chiffresTelephoneGN, formatTelephoneGN, fr, messageErreur, TELEPHONE_GN_CHIFFRES } from '@/i18n';
import { ApiError, isApiConfigured } from '@/services/api/client';
import { requestOtp } from '@/services/auth/session';
import { useTheme } from '@/theme';

export default function ConnexionScreen() {
  const { colors, radii, typography, fontFamily, spacing, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const [numero, setNumero] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const numeroComplet = `${fr.auth.dialCode} ${numero}`;

  // `otp/request` est neutre : on passe toujours à la saisie du code, sauf
  // `validation` (400), `rate-limited` (429), `external-dependency` (502) ou
  // absence de réseau, où aucun code n'a pu partir.
  const envoyer = async () => {
    setErreur(null);
    setEnvoi(true);
    try {
      await requestOtp(numeroComplet);
      router.push({ pathname: '/(auth)/otp', params: { numero } });
    } catch (e) {
      setErreur(messageErreur(e instanceof ApiError ? e.code : null));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        paddingTop: insets.top + spacing.lg,
        paddingBottom: insets.bottom + spacing.md,
        paddingHorizontal: spacing.xl - 4,
      }}
    >
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <View style={{ alignItems: 'center', marginTop: spacing.lg }}>
        <Avatar size={96} border={3} />
        <Text style={[typography.screenTitle, { color: colors.text, marginTop: spacing.md + 2 }]}>
          {fr.auth.brandName}
        </Text>
        <Text
          style={{
            fontSize: 14,
            fontFamily: fontFamily.semibold,
            color: colors.textMuted,
            marginTop: spacing.xs + 2,
            textAlign: 'center',
            maxWidth: 260,
          }}
        >
          {fr.auth.tagline}
        </Text>
      </View>

      <View style={{ marginTop: spacing.xl - 2 }}>
        <Text style={{ fontSize: 13, fontFamily: fontFamily.bold, color: colors.text, marginBottom: spacing.sm }}>
          {fr.auth.phoneLabel}
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.s10 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Indicatif pays ${fr.auth.dialCode}`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radii.field,
              paddingVertical: spacing.s14,
              paddingHorizontal: spacing.s12,
            }}
          >
            <Text style={{ fontSize: 15, fontFamily: fontFamily.bold, color: colors.text }}>
              {fr.auth.dialCode}
            </Text>
            <ChevronDown size={12} color={colors.textMuted} />
          </Pressable>

          <TextInput
            value={numero}
            onChangeText={(t) => setNumero(formatTelephoneGN(t))}
            keyboardType="phone-pad"
            maxLength={TELEPHONE_GN_CHIFFRES + 3}
            textContentType="telephoneNumber"
            autoComplete="tel"
            placeholder={fr.auth.phonePlaceholder}
            placeholderTextColor={colors.textFaint}
            accessibilityLabel={fr.auth.phoneLabel}
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderWidth: 1.5,
              borderColor: colors.primary,
              borderRadius: radii.field,
              paddingVertical: spacing.s14,
              paddingHorizontal: spacing.s14,
              fontSize: 15,
              fontFamily: fontFamily.semibold,
              color: colors.text,
            }}
          />
        </View>
        <Text style={{ fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: spacing.s10 }}>
          {fr.auth.smsHint}
        </Text>
        {erreur ? (
          <Text accessibilityLiveRegion="polite" style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.danger, marginTop: spacing.s10 }}>
            {erreur}
          </Text>
        ) : null}

        <View style={{ marginTop: spacing.lg + 4 }}>
          <PrimaryButton
            label={fr.auth.receiveCode}
            onPress={envoyer}
            disabled={envoi || chiffresTelephoneGN(numero).length !== TELEPHONE_GN_CHIFFRES}
          />
        </View>
        {__DEV__ && !isApiConfigured() ? (
          <Text style={{ fontSize: 12, fontFamily: fontFamily.semibold, color: colors.danger, marginTop: spacing.s12, textAlign: 'center' }}>
            {fr.auth.devMockMode}
          </Text>
        ) : null}
      </View>

      <View style={{ marginTop: 'auto', alignItems: 'center' }}>
        <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted, textAlign: 'center' }}>
          {fr.auth.firstVisit}{' '}
          <Text style={{ color: colors.primary, fontFamily: fontFamily.bold }}>{fr.auth.accountAutoCreated}</Text>
        </Text>
      </View>
    </View>
  );
}
