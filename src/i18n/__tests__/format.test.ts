import { chiffresTelephoneGN, formatChrono, formatDate, formatDuree, formatGNF, formatTelephoneGN, TELEPHONE_GN_CHIFFRES } from '@/i18n';

const NNBSP = ' ';

describe('formatGNF', () => {
  it.each([
    [0, `0${NNBSP}GNF`],
    [999, `999${NNBSP}GNF`],
    [10000, `10${NNBSP}000${NNBSP}GNF`],
    [100000, `100${NNBSP}000${NNBSP}GNF`],
    [1234567, `1${NNBSP}234${NNBSP}567${NNBSP}GNF`],
    [8333.4, `8${NNBSP}333${NNBSP}GNF`],
    [-10000, `-10${NNBSP}000${NNBSP}GNF`],
  ])('%p → %p', (montant, attendu) => {
    expect(formatGNF(montant)).toBe(attendu);
  });

  it("n'utilise jamais d'espace ordinaire", () => {
    expect(formatGNF(100000)).not.toContain(' ');
  });
});

describe('formatDate', () => {
  it('formate en français sans zéro initial', () => {
    expect(formatDate(new Date(2026, 5, 12))).toBe('12 juin 2026');
    expect(formatDate(new Date(2026, 0, 1))).toBe('1 janvier 2026');
    expect(formatDate(new Date(2026, 11, 31))).toBe('31 décembre 2026');
  });
});

describe('formatDuree', () => {
  it.each([
    [58, '58 min'],
    [60, '1 h'],
    [72, '1 h 12'],
    [65, '1 h 05'],
    [125, '2 h 05'],
  ])('%p min → %p', (minutes, attendu) => {
    expect(formatDuree(minutes)).toBe(attendu);
  });
});

describe('formatTelephoneGN', () => {
  it.each([
    ['', ''],
    ['6', '6'],
    ['623', '623'],
    ['6230', '623 0'],
    ['62300', '623 00'],
    ['6230001', '623 00 01'],
    ['623000102', '623 00 01 02'],
    ['6230001029999', '623 00 01 02'],
    ['623 00 01 02', '623 00 01 02'],
    ['623-00.01/02', '623 00 01 02'],
    ['+224 623 00 01 02', '623 00 01 02'],
    ['224623000102', '623 00 01 02'],
  ])('%p → %p', (saisie, attendu) => {
    expect(formatTelephoneGN(saisie)).toBe(attendu);
  });

  it('expose les 9 chiffres nationaux', () => {
    expect(chiffresTelephoneGN('623 00 01 02')).toBe('623000102');
    expect(chiffresTelephoneGN('623 00 01 02')).toHaveLength(TELEPHONE_GN_CHIFFRES);
  });
});

describe('formatChrono', () => {
  it.each([
    [0, '0:00'],
    [754, '12:34'],
    [2712, '45:12'],
    [3725, '1:02:05'],
    [-5, '0:00'],
    [Number.NaN, '0:00'],
  ])('%p s → %s', (s, attendu) => {
    expect(formatChrono(s)).toBe(attendu);
  });
});
