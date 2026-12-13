import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { Chip } from '@/components/Chip';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ThemeProvider } from '@/theme';

async function avecTheme(ui: React.ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

describe('PrimaryButton', () => {
  it('expose un rôle et un libellé accessibles et déclenche onPress', async () => {
    const onPress = jest.fn();
    await avecTheme(<PrimaryButton label="Vérifier" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Vérifier' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("n'appelle pas onPress lorsqu'il est désactivé", async () => {
    const onPress = jest.fn();
    await avecTheme(<PrimaryButton label="Vérifier" onPress={onPress} disabled />);
    const bouton = screen.getByRole('button', { name: 'Vérifier' });
    expect(bouton).toBeDisabled();
    await fireEvent.press(bouton);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('Chip', () => {
  it("reflète l'état sélectionné pour l'accessibilité", async () => {
    await avecTheme(<Chip label="Favoris" active />);
    expect(screen.getByRole('button', { name: 'Favoris' })).toBeSelected();
  });
});
