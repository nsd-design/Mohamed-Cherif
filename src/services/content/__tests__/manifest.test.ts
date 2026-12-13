import { ManifesteInvalide, preparerManifesteLocal } from '../manifest';

const URL_M = 'https://api.test.invalid/api/v1/prayers/p1/manifest.m3u8?exp=1&sig=abc';
const CLE = '#EXT-X-KEY:METHOD=AES-128,URI="mckey://p1/k1"';

function manifeste(...segments: string[]): string {
  return ['#EXTM3U', '#EXT-X-VERSION:3', '#EXT-X-TARGETDURATION:10', CLE, ...segments.flatMap((s) => ['#EXTINF:10.0,', s]), '#EXT-X-ENDLIST'].join('\n');
}

describe('preparerManifesteLocal', () => {
  it('renomme les segments en noms locaux et résout les URL signées', () => {
    const r = preparerManifesteLocal(
      manifeste('/api/v1/media/files/a.ts?exp=1&sig=x', 'https://s3.test.invalid/b.ts?X-Amz-Signature=y'),
      URL_M,
      'p1',
      'k1',
    );
    expect(r.segments).toEqual([
      { url: 'https://api.test.invalid/api/v1/media/files/a.ts?exp=1&sig=x', nom: 'segment_0000.ts' },
      { url: 'https://s3.test.invalid/b.ts?X-Amz-Signature=y', nom: 'segment_0001.ts' },
    ]);
    expect(r.texte).toContain('segment_0000.ts\n');
    expect(r.texte).toContain(CLE);
    expect(r.texte).not.toContain('sig=');
    expect(r.texte).not.toContain('https://');
  });

  it('tolère les fins de ligne CRLF', () => {
    const r = preparerManifesteLocal(manifeste('a.ts').replace(/\n/g, '\r\n'), URL_M, 'p1', 'k1');
    expect(r.segments).toHaveLength(1);
  });

  it.each([
    ['sans en-tête', '#EXT-X-VERSION:3\na.ts'],
    ['non chiffré', ['#EXTM3U', '#EXTINF:10,', 'a.ts'].join('\n')],
    ['clé d\'un autre prêche', manifeste('a.ts').replace('mckey://p1/k1', 'mckey://p2/k1')],
    ['clé http', manifeste('a.ts').replace('mckey://p1/k1', 'https://evil.test/key')],
    ['segment file://', manifeste('file:///data/data/autre/secret')],
    ['segment data:', manifeste('data:text/plain,abc')],
    ['playlist maîtresse', ['#EXTM3U', CLE, '#EXT-X-STREAM-INF:BANDWIDTH=1', 'x.m3u8'].join('\n')],
    ['vide', ['#EXTM3U', CLE, '#EXT-X-ENDLIST'].join('\n')],
  ])('refuse un manifeste %s', (_nom, texte) => {
    expect(() => preparerManifesteLocal(texte, URL_M, 'p1', 'k1')).toThrow(ManifesteInvalide);
  });
});
