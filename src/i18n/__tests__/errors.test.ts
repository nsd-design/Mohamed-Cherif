import { erreurGenerique, erreursApi, messageErreur } from '@/i18n/errors';

describe('messageErreur', () => {
  it('traduit chaque code connu', () => {
    for (const [code, libelle] of Object.entries(erreursApi)) {
      expect(messageErreur(code)).toBe(libelle);
    }
  });

  it('retombe sur le message générique pour un code absent ou inconnu', () => {
    expect(messageErreur(undefined)).toBe(erreurGenerique);
    expect(messageErreur(null)).toBe(erreurGenerique);
    expect(messageErreur('')).toBe(erreurGenerique);
    expect(messageErreur('code-inexistant')).toBe(erreurGenerique);
  });

  it('distingue code OTP invalide et session expirée', () => {
    expect(messageErreur('invalid-code')).not.toBe(messageErreur('unauthorized'));
  });
});
