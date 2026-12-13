/**
 * Écrans Connexion et OTP : formatage du numéro guinéen et lien « Renvoyer le code ».
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import ConnexionScreen from '@/app/(auth)/connexion';
import OtpScreen from '@/app/(auth)/otp';
import { requestOtp, verifyOtp } from '@/services/auth/session';
import { ThemeProvider } from '@/theme';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a), replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ numero: '623 00 01 02' }),
}));
jest.mock('@/services/auth/session', () => ({
  requestOtp: jest.fn(async () => {}),
  verifyOtp: jest.fn(async () => ({ telephone: '+224623000102', abonnement: null })),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.setTimeout(30000);

const rendre = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

beforeEach(() => {
  mockPush.mockClear();
  (requestOtp as jest.Mock).mockClear();
  (verifyOtp as jest.Mock).mockClear();
});

describe('Connexion', () => {
  it('formate le numéro en « 623 00 01 02 » et envoie le numéro complet', async () => {
    await rendre(<ConnexionScreen />);
    const champ = screen.getByLabelText('Numéro de téléphone');
    const bouton = screen.getByRole('button', { name: 'Recevoir le code' });

    await fireEvent.changeText(champ, '62300010');
    expect(champ.props.value).toBe('623 00 01 0');
    expect(bouton).toBeDisabled();

    await fireEvent.changeText(champ, '623000102');
    expect(champ.props.value).toBe('623 00 01 02');
    expect(bouton).toBeEnabled();

    await fireEvent.press(bouton);
    expect(requestOtp).toHaveBeenCalledWith('+224 623 00 01 02');
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(auth)/otp', params: { numero: '623 00 01 02' } });
  });

  it("n'affiche pas l'avertissement maquette quand l'API est configurée", async () => {
    await rendre(<ConnexionScreen />);
    expect(screen.queryByText(/Mode maquette/)).toBeNull();
  });
});

describe('OTP — renvoi du code', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('affiche le décompte puis un lien cliquable qui renvoie le code et relance le décompte', async () => {
    await rendre(<OtpScreen />);
    expect(screen.getByText(/Renvoyer le code dans/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Renvoyer le code' })).toBeNull();

    for (let i = 0; i < 42; i++) {
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
    }

    const lien = screen.getByRole('button', { name: 'Renvoyer le code' });
    await fireEvent.press(lien);

    expect(requestOtp).toHaveBeenCalledTimes(1);
    expect(requestOtp).toHaveBeenCalledWith('+224 623 00 01 02');
    expect(screen.getByText('Un nouveau code vous a été envoyé.')).toBeTruthy();
    expect(screen.getByText('00:42')).toBeTruthy();
  });

  it('ignore un double appui pendant le renvoi', async () => {
    let terminer: () => void = () => {};
    (requestOtp as jest.Mock).mockImplementationOnce(() => new Promise<void>((r) => (terminer = r)));
    await rendre(<OtpScreen />);
    for (let i = 0; i < 42; i++) {
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
    }
    const lien = screen.getByRole('button', { name: 'Renvoyer le code' });
    // Appuis non attendus : le premier renvoi reste en vol pendant le second.
    // Ces act() se chevauchent volontairement : on ne masque que cet avertissement.
    const erreurOriginale = console.error;
    const espion = jest.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
      if (!String(args[0]).includes('overlapping act()')) erreurOriginale(...args);
    });
    const appui1 = fireEvent.press(lien);
    const appui2 = fireEvent.press(lien);
    expect(requestOtp).toHaveBeenCalledTimes(1);
    terminer();
    await act(async () => {
      await Promise.all([appui1, appui2]);
    });
    expect(requestOtp).toHaveBeenCalledTimes(1);
    espion.mockRestore();
  });
});
