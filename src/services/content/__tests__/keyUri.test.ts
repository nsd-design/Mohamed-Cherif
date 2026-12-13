import { parseKeyUri } from '@/services/content/keyUri';

describe('parseKeyUri', () => {
  it('extrait prayerId et keyId', () => {
    expect(parseKeyUri('mckey://p-42/k_2026.1')).toEqual({ prayerId: 'p-42', keyId: 'k_2026.1' });
  });

  it.each([
    'https://cdn/key',
    'mckey://seulement-un-segment',
    'mckey://a/b/c',
    'mckey:///k',
    'mckey://p/',
    'MCKEY://p/k',
  ])('rejette %p', (uri) => {
    expect(parseKeyUri(uri)).toBeNull();
  });
});
