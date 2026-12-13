import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { OtpInput } from '@/components/OtpInput';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useSecureScreen } from '@/hooks/useSecureScreen';
import { fr, messageErreur } from '@/i18n';
import { ApiError } from '@/services/api/client';
import { requestOtp, verifyOtp } from '@/services/auth/session';
import { useTheme } from '@/theme';

// L'écran reste à 4 chiffres, même si le serveur en accepte de 4 à 6.
const CODE_LENGTH = 4;
const DELAI_RENVOI_SEC = 42;

export default function OtpScreen() {
  const { colors, typography, fontFamily, spacing, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { numero } = useLocalSearchParams<{ numero?: string }>();
  const [code, setCode] = useState('');
  const [restant, setRestant] = useState(DELAI_RENVOI_SEC);
  const [enCours, setEnCours] = useState(false);
  const [renvoiEnCours, setRenvoiEnCours] = useState(false);
  const renvoiRef = useRef(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Écran sensible : blocage capture d'écran (CLAUDE.md §8).
  useSecureScreen();

  useEffect(() => {
    if (restant <= 0) return;
    const id = setTimeout(() => setRestant((r) => r - 1), 1000);
    return () => clearTimeout(id);
  }, [restant]);

  const numeroComplet = `${fr.auth.dialCode} ${numero ?? ''}`.trim();
  const minutes = Math.floor(restant / 60).toString().padStart(2, '0');
  const secondes = (restant % 60).toString().padStart(2, '0');

  const verifier = async () => {
    // Ne jamais journaliser le code OTP (CLAUDE.md §9).
    setErreur(null);
    setInfo(null);
    setEnCours(true);
    try {
      await verifyOtp(numeroComplet, code);
      router.replace('/(app)/prayers');
    } catch (e) {
      const codeErreur = e instanceof ApiError ? e.code : null;
      setErreur(messageErreur(codeErreur));
      // `invalid-code` : code faux, expiré ou essais épuisés → on vide la saisie
      // et on invite à redemander un code. `external-dependency` (SMS
      // indisponible) ou réseau : la saisie est conservée pour réessayer.
      if (codeErreur === 'invalid-code') {
        setCode('');
        setRestant(0);
      }
    } finally {
      setEnCours(false);
    }
  };

  const renvoyer = async () => {
    // Garde synchrone : deux appuis rapprochés ne déclenchent qu'un seul SMS.
    if (renvoiRef.current) return;
    renvoiRef.current = true;
    setErreur(null);
    setInfo(null);
    setRenvoiEnCours(true);
    try {
      await requestOtp(numeroComplet);
      setCode('');
      setInfo(fr.auth.codeResent);
      setRestant(DELAI_RENVOI_SEC);
    } catch (e) {
      setErreur(messageErreur(e instanceof ApiError ? e.code : null));
    } finally {
      renvoiRef.current = false;
      setRenvoiEnCours(false);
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

      <ScreenHeader onBack={() => router.back()} />

      <View style={{ marginTop: spacing.xl - 6 }}>
        <Text style={[typography.screenTitle, { color: colors.text }]}>{fr.auth.otpTitle}</Text>
        <Text style={{ fontSize: 14, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: spacing.sm, lineHeight: 21 }}>
          {fr.auth.otpSubtitlePrefix}
          <Text style={{ fontFamily: fontFamily.bold, color: colors.text }}>{numeroComplet}</Text>
        </Text>
      </View>

      <View style={{ marginTop: spacing.xl - 4 }}>
        <OtpInput length={CODE_LENGTH} value={code} onChange={setCode} />
      </View>

      {erreur || info ? (
        <Text
          accessibilityLiveRegion="polite"
          style={{ textAlign: 'center', fontSize: 13, fontFamily: fontFamily.semibold, color: erreur ? colors.danger : colors.textMuted, marginTop: spacing.lg }}
        >
          {erreur ?? info}
        </Text>
      ) : null}

      {restant > 0 ? (
        <Text style={{ textAlign: 'center', fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: spacing.lg + 4 }}>
          {fr.auth.resendPrefix}
          <Text style={{ fontFamily: fontFamily.extrabold, color: colors.primary }}>{`${minutes}:${secondes}`}</Text>
        </Text>
      ) : (
        <Pressable
          onPress={renvoyer}
          disabled={renvoiEnCours}
          accessibilityRole="button"
          accessibilityLabel={fr.auth.resendCode}
          accessibilityState={{ disabled: renvoiEnCours, busy: renvoiEnCours }}
          hitSlop={spacing.sm}
          style={({ pressed }) => ({
            alignSelf: 'center',
            minHeight: spacing.xxl,
            justifyContent: 'center',
            paddingHorizontal: spacing.md,
            marginTop: spacing.s12,
            opacity: renvoiEnCours ? 0.5 : pressed ? 0.7 : 1,
          })}
        >
          <Text
            style={{
              fontSize: 14,
              fontFamily: fontFamily.extrabold,
              color: colors.primary,
              textDecorationLine: 'underline',
            }}
          >
            {fr.auth.resendCode}
          </Text>
        </Pressable>
      )}

      <View style={{ marginTop: spacing.lg + 4 }}>
        <PrimaryButton label={fr.auth.verify} onPress={verifier} disabled={enCours || code.length < CODE_LENGTH} />
      </View>

      <View style={{ marginTop: 'auto', alignItems: 'center' }}>
        <Text style={{ fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textMuted }}>
          {fr.auth.wrongNumber}{' '}
          <Text
            onPress={() => router.back()}
            accessibilityRole="button"
            style={{ color: colors.primary, fontFamily: fontFamily.bold }}
          >
            {fr.auth.edit}
          </Text>
        </Text>
      </View>
    </View>
  );
}
