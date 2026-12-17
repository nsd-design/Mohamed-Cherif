import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { PrecheRow } from '@/components/PrecheRow';
import { fr } from '@/i18n';
import { ThemeProvider } from '@/theme';
import type { Preche } from '@/types';

const PRECHE: Preche = {
  id: 'p1',
  titre: 'Amantu Billahi',
  theme: null,
  date: new Date(2026, 5, 12),
  dureeSec: 3480,
  acces: 'FREE',
  favori: false,
  autorise: true,
  couvertureUrl: null,
  positionSec: 0,
};

const bouton = (libelle: string) => screen.getByRole('button', { name: `${libelle}, ${PRECHE.titre}` });

async function rendre(props: Partial<React.ComponentProps<typeof PrecheRow>> = {}) {
  const onPress = jest.fn();
  const onTelechargement = jest.fn();
  await render(
    <ThemeProvider>
      <PrecheRow preche={PRECHE} onPress={onPress} onTelechargement={onTelechargement} {...props} />
    </ThemeProvider>,
  );
  return { onPress, onTelechargement };
}

describe('PrecheRow — téléchargement depuis la liste', () => {
  it('propose le téléchargement sans lancer la lecture', async () => {
    const { onPress, onTelechargement } = await rendre();
    await fireEvent.press(bouton(fr.player.download));
    expect(onTelechargement).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('lance la lecture depuis le bouton rond', async () => {
    const { onPress, onTelechargement } = await rendre();
    await fireEvent.press(screen.getByRole('button', { name: `${fr.prayers.playA11yPrefix}${PRECHE.titre}` }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onTelechargement).not.toHaveBeenCalled();
  });

  it('affiche la progression et permet d’annuler', async () => {
    const { onTelechargement } = await rendre({ telechargement: { statut: 'en-cours', progression: 0.42 } });
    expect(screen.getByText('42 %')).toBeTruthy();
    await fireEvent.press(bouton(fr.player.downloadCancel));
    expect(onTelechargement).toHaveBeenCalledTimes(1);
  });

  it('propose de réessayer après un échec', async () => {
    await rendre({ telechargement: { statut: 'erreur', code: 'network-error' } });
    expect(bouton(fr.prayers.downloadRetry)).not.toBeDisabled();
  });

  it('désactive le téléchargement si le serveur n’accorde pas le droit', async () => {
    const { onTelechargement } = await rendre({ preche: { ...PRECHE, autorise: false, acces: 'PREMIUM' } });
    const b = bouton(fr.player.download);
    expect(b).toBeDisabled();
    await fireEvent.press(b);
    expect(onTelechargement).not.toHaveBeenCalled();
  });

  it('signale un prêche déjà téléchargé sans action destructive', async () => {
    const { onTelechargement } = await rendre({ telechargement: { statut: 'termine', preche: PRECHE } });
    const b = bouton(fr.player.downloaded);
    expect(b).toBeDisabled();
    await fireEvent.press(b);
    expect(onTelechargement).not.toHaveBeenCalled();
  });
});
