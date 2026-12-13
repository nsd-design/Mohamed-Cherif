import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PaymentMethodRow } from '@/components/PaymentMethodRow';
import { PlanCard } from '@/components/PlanCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { formatGNF, fr } from '@/i18n';
import { payment } from '@/services/payment/cinetpay';
import { paymentBrandColors, useTheme } from '@/theme';
import type { MoyenPaiement, PlanType } from '@/types';

const PRIX: Record<PlanType, number> = { mensuel: 10000, annuel: 100000 };

export default function SubscriptionScreen() {
  const { colors, fontFamily, spacing, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const [plan, setPlan] = useState<PlanType>('annuel'); // annuel présélectionné
  const [moyen, setMoyen] = useState<MoyenPaiement>('orange_money');

  const montant = PRIX[plan];

  const payer = async () => {
    // L'activation des droits se fait après confirmation serveur (webhook). STUB.
    await payment.initier({ plan, moyen, montant });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <View style={{ paddingTop: insets.top + spacing.s10, paddingHorizontal: spacing.screen }}>
        <ScreenHeader title={fr.subscription.title} onBack={() => router.back()} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.screen, paddingTop: spacing.s12, paddingBottom: spacing.md }}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
      >
        <Text style={{ fontSize: 14, fontFamily: fontFamily.semibold, color: colors.textMuted, lineHeight: 21 }}>
          {fr.subscription.pitch}
        </Text>

        <View style={{ gap: spacing.s12, marginTop: spacing.md }}>
          <PlanCard
            titre={fr.subscription.monthly}
            note={fr.subscription.monthlyNote}
            prix={formatGNF(PRIX.mensuel)}
            periode={fr.subscription.perMonth}
            selected={plan === 'mensuel'}
            onPress={() => setPlan('mensuel')}
          />
          <PlanCard
            titre={fr.subscription.yearly}
            note={fr.subscription.yearlyNote}
            prix={formatGNF(PRIX.annuel)}
            periode={fr.subscription.perYear}
            badge={fr.subscription.yearlyBadge}
            selected={plan === 'annuel'}
            onPress={() => setPlan('annuel')}
          />
        </View>

        <Text style={{ fontSize: 13, fontFamily: fontFamily.bold, color: colors.text, marginTop: spacing.md + 2 }}>
          {fr.subscription.paymentMethod}
        </Text>

        <View style={{ gap: spacing.s10, marginTop: spacing.s12 }}>
          <PaymentMethodRow
            label={fr.subscription.orangeMoney}
            logo={{ kind: 'text', label: 'OM', ...paymentBrandColors.orangeMoney }}
            selected={moyen === 'orange_money'}
            onPress={() => setMoyen('orange_money')}
          />
          <PaymentMethodRow
            label={fr.subscription.mtnMomo}
            logo={{ kind: 'text', label: 'MoMo', ...paymentBrandColors.mtnMomo }}
            selected={moyen === 'mtn_momo'}
            onPress={() => setMoyen('mtn_momo')}
          />
          <PaymentMethodRow
            label={fr.subscription.card}
            logo={{ kind: 'card' }}
            selected={moyen === 'carte'}
            onPress={() => setMoyen('carte')}
          />
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: spacing.screen, paddingBottom: insets.bottom + spacing.md }}>
        <PrimaryButton label={`${fr.subscription.payPrefix}${formatGNF(montant)}`} onPress={payer} />
        <Text style={{ textAlign: 'center', fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textMuted, marginTop: spacing.s10 }}>
          {fr.subscription.securedNote}
        </Text>
      </View>
    </View>
  );
}
