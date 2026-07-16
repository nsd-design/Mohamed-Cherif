---
name: design-system
description: Applique le design system Mohamed Chérif (tokens couleurs clair/sombre, typographie Manrope, rayons, espacements, composants). À utiliser dès qu'on style ou implémente un écran, un composant ou qu'on ajuste une couleur/espacement. Garantit qu'aucune valeur de style n'est codée en dur et qu'aucune nouvelle couleur n'est introduite.
---

# Skill : design-system

Source de vérité : `DESIGN-SYSTEM.md` à la racine du bundle de design. Cette skill sert à l'appliquer sans dériver.

## Règles d'or
1. **Aucune valeur de style en dur** dans les écrans/composants. Tout (couleur, espacement, rayon, taille de police, ombre) vient de `src/theme/`.
2. **Une seule couleur d'accent : le vert.** Jamais deux accents sur un même écran.
3. **Ne jamais introduire de nouvelle couleur.** Si un besoin n'a pas de token, s'arrêter et demander — ne pas inventer un hex.
4. **Marges latérales d'écran = 24 px** minimum. Espacement sur grille de 4 : `4, 8, 10, 12, 14, 16, 20, 24, 32, 44`.
5. **Police unique Manrope.** Poids 400 (corps long) / 600 (UI) / 700 (labels, titres de ligne) / 800 (titres d'écran, CTA, chiffres). Taille **minimum 11 px**.

## Mise en place du thème
- Créer `src/theme/tokens.ts` avec deux jeux : `light` et `dark` (voir tableaux du design system). Exposer un `ThemeProvider` + hook `useTheme()`.
- Tokens clairs clés : `bg #F6F5F2`, `surface #FFFFFF`, `border #E7E5E0`, `divider #ECEAE4`, `text #17201B`, `textMuted #6B7570`, `textFaint #9AA39D`, `primary #0E7A45`, `primaryDeep #0B5C36`, `primarySoft #E4F1E9`, `danger #B23A3A`.
- Tokens sombres clés : `bg #121714`, `surface #1B221D`, `border/divider #2A332D`, `text #F2F4F1`, `primary #35A46C`, `primarySoft rgba(53,164,108,0.14)`.
- Rayons : CTA/champs 14–16 · cartes/mini-lecteur 16–18 · pochette lecteur 24 · vignettes 12 · chips/badges/avatars 999.
- Ombres : CTA vert `#0E7A45 @0.3, r24, y10` (Android elevation 8) · pochette `rgba(14,60,35,0.18) r40 y18` · mini-lecteur `rgba(23,32,27,0.3) r24 y10`. **Aucune ombre sur les cartes ordinaires** (elles se distinguent par `surface` + `border`).

## Charger Manrope
`@expo-google-fonts/manrope` — charger 400/500/600/700/800 au démarrage, bloquer le rendu tant que les polices ne sont pas prêtes (squelette, pas spinner).

## Checklist avant de terminer un écran/composant
- [ ] Aucun hex ni nombre magique de style hors `theme/`.
- [ ] Fonctionne en clair ET en sombre.
- [ ] Un seul accent vert visible.
- [ ] Cibles tactiles ≥ 44×44 (hitSlop si nécessaire).
- [ ] Textes ≥ 11 px, poids Manrope corrects.
- [ ] Montants `2 500 FCFA` (espace insécable), dates `12 juin 2026`, durées `58 min` / `1 h 12`.
- [ ] Micro-labels en MAJUSCULES uniquement, letter-spacing 0.04em.
