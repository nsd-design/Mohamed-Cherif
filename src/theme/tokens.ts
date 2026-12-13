/**
 * Tokens de design — source de vérité : DESIGN-SYSTEM.md §2.
 * Aucune valeur de style ne doit être codée en dur ailleurs que dans ce dossier.
 * Ne jamais introduire de nouvelle couleur : tout écran dérive de ces tokens.
 */

export type ColorTokens = {
  bg: string;
  surface: string;
  border: string;
  divider: string;
  text: string;
  textMuted: string;
  textFaint: string;
  primary: string;
  primaryDeep: string;
  primarySoft: string;
  danger: string;
  /** Fond du mini-lecteur — sombre dans les deux thèmes. */
  playerBar: string;
  /** Texte sur fond primary (CTA, cartes). */
  onPrimary: string;
};

export const lightColors: ColorTokens = {
  bg: '#F6F5F2',
  surface: '#FFFFFF',
  border: '#E7E5E0',
  divider: '#ECEAE4',
  text: '#17201B',
  textMuted: '#6B7570',
  textFaint: '#9AA39D',
  primary: '#0E7A45',
  primaryDeep: '#0B5C36',
  primarySoft: '#E4F1E9',
  danger: '#B23A3A',
  playerBar: '#17201B',
  onPrimary: '#FFFFFF',
};

export const darkColors: ColorTokens = {
  bg: '#121714',
  surface: '#1B221D',
  border: '#2A332D',
  divider: '#2A332D',
  text: '#F2F4F1',
  textMuted: '#9AA79F',
  textFaint: '#77817B',
  primary: '#35A46C',
  primaryDeep: '#2A8557',
  primarySoft: 'rgba(53,164,108,0.14)',
  danger: '#D46A6A',
  playerBar: '#17201B',
  onPrimary: '#0E1511',
};

/**
 * Couleurs de marque des moyens de paiement (DESIGN-SYSTEM.md §4, ligne moyen
 * de paiement). Réservées aux logos Orange Money / MTN MoMo : jamais un accent d'UI.
 */
export const paymentBrandColors = {
  orangeMoney: { bg: '#FF7900', fg: lightColors.onPrimary },
  mtnMomo: { bg: '#FFCC00', fg: lightColors.text },
} as const;

/** Voiles blancs translucides posés sur fond sombre ou primary (mini-lecteur, carte abonnement). */
export const whiteOverlays = {
  subtle: 'rgba(255,255,255,0.08)',
  medium: 'rgba(255,255,255,0.18)',
  track: 'rgba(255,255,255,0.2)',
} as const;

/** Anneau radio / chevron inactif (DESIGN-SYSTEM.md §4). */
export const inactiveRing = '#C9CCC7';

/** Familles Manrope chargées via @expo-google-fonts/manrope. */
export const fontFamily = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

/**
 * Échelle typographique (DESIGN-SYSTEM.md §2). Minimum absolu 11 px.
 * fontSize/lineHeight + poids Manrope associé.
 */
export const typography = {
  screenTitle: { fontSize: 24, lineHeight: 30, fontFamily: fontFamily.extrabold },
  contentTitle: { fontSize: 19, lineHeight: 24, fontFamily: fontFamily.extrabold },
  cta: { fontSize: 15, lineHeight: 20, fontFamily: fontFamily.extrabold },
  body: { fontSize: 14.5, lineHeight: 20, fontFamily: fontFamily.semibold },
  bodyRegular: { fontSize: 14, lineHeight: 21, fontFamily: fontFamily.regular },
  rowTitle: { fontSize: 14.5, lineHeight: 19, fontFamily: fontFamily.bold },
  secondary: { fontSize: 13, lineHeight: 18, fontFamily: fontFamily.semibold },
  meta: { fontSize: 12, lineHeight: 16, fontFamily: fontFamily.semibold },
  badge: { fontSize: 11, lineHeight: 14, fontFamily: fontFamily.extrabold },
} as const;

/** Rayons (DESIGN-SYSTEM.md §2). */
export const radii = {
  field: 14,
  cta: 16,
  card: 18,
  cover: 24,
  thumb: 12,
  pill: 999,
} as const;

/** Grille d'espacement de 4 (DESIGN-SYSTEM.md §2). */
export const spacing = {
  xs: 4,
  sm: 8,
  s10: 10,
  s12: 12,
  s14: 14,
  md: 16,
  lg: 20,
  /** Marge latérale d'écran — jamais moins de 24. */
  screen: 24,
  xl: 32,
  xxl: 44,
} as const;

export type Shadow = {
  shadowColor: string;
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffset: { width: number; height: number };
  elevation: number;
};

/** Ombres (DESIGN-SYSTEM.md §2). */
export const shadows = {
  cta: {
    shadowColor: '#0E7A45',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  } as Shadow,
  cover: {
    shadowColor: 'rgba(14,60,35,1)',
    shadowOpacity: 0.18,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 18 },
    elevation: 12,
  } as Shadow,
  miniPlayer: {
    shadowColor: 'rgba(23,32,27,1)',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  } as Shadow,
} as const;

export type Theme = {
  scheme: 'light' | 'dark';
  colors: ColorTokens;
  fontFamily: typeof fontFamily;
  typography: typeof typography;
  radii: typeof radii;
  spacing: typeof spacing;
  shadows: typeof shadows;
};

export const buildTheme = (scheme: 'light' | 'dark'): Theme => ({
  scheme,
  colors: scheme === 'dark' ? darkColors : lightColors,
  fontFamily,
  typography,
  radii,
  spacing,
  shadows,
});
