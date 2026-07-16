# Mohamed Chérif — Document d'implémentation (React Native)

Application mobile de lecture audio des prêches enregistrés du Cheick Mohamed Chérif.
Ce document est la source de vérité design pour l'implémentation. Maquettes de référence : `Mohamed Chérif App.dc.html`.

## 1. Principes
- Thème **clair par défaut**, thème sombre disponible (le lecteur existe dans les deux).
- Interface **100 % en français**. Ton sobre, respectueux, sans emoji.
- Une seule couleur d'accent : le vert. Jamais deux accents sur le même écran.
- Densité aérée : marges latérales d'écran **24 px**, jamais moins.

## 2. Tokens

### Couleurs — thème clair
| Token | Valeur | Usage |
|---|---|---|
| `bg` | `#F6F5F2` | Fond d'écran (blanc chaud, jamais #FFF pur en fond) |
| `surface` | `#FFFFFF` | Cartes, champs, lignes de liste |
| `border` | `#E7E5E0` | Bordures 1 px des surfaces |
| `divider` | `#ECEAE4` | Séparateurs de liste |
| `text` | `#17201B` | Texte principal |
| `textMuted` | `#6B7570` | Texte secondaire, méta |
| `textFaint` | `#9AA39D` | Placeholders, valeurs inactives |
| `primary` | `#0E7A45` | Accent vert : CTA, sélection, progression |
| `primaryDeep` | `#0B5C36` | Pressed state du primary |
| `primarySoft` | `#E4F1E9` | Fonds teintés (pastilles play, icônes profil) |
| `danger` | `#B23A3A` | Déconnexion, erreurs |

### Couleurs — thème sombre
| Token | Valeur |
|---|---|
| `bg` | `#121714` |
| `surface` | `#1B221D` |
| `border` / `divider` | `#2A332D` |
| `text` | `#F2F4F1` |
| `textMuted` | `#9AA79F` |
| `textFaint` | `#77817B` |
| `primary` | `#35A46C` (le vert s'éclaircit en sombre) |
| `primarySoft` | `rgba(53,164,108,0.14)` |

### Typographie
- Police unique : **Manrope** (Google Fonts, `@expo-google-fonts/manrope`). Pas d'autre famille.
- Poids : 400 (corps long), 600 (texte UI), 700 (titres de ligne, labels), 800 (titres d'écran, CTA, chiffres).
- Échelle : 24 (titre d'écran) · 19–20 (titre de contenu) · 15 (CTA, nav) · 14–14.5 (corps/lignes) · 13 (secondaire) · 12 (méta, timers) · 11 (badges). **Minimum absolu 11 px.**

### Rayons
- Boutons CTA & champs : **14–16 px**
- Cartes, lignes groupées, mini-lecteur : **16–18 px**
- Pochette du lecteur : **24 px**
- Vignettes de liste : **12 px**
- Chips, badges, boutons ronds, avatars : **999 px** (pill/cercle)

### Espacement
Grille de 4 : `4, 8, 10, 12, 14, 16, 20, 24, 32, 44`. Padding d'écran horizontal : 24. Padding interne des cartes : 16–18.

### Ombres
- CTA vert : `shadowColor #0E7A45, opacity 0.3, radius 24, offsetY 10` (Android : `elevation 8`).
- Pochette lecteur : `rgba(14,60,35,0.18), radius 40, offsetY 18`.
- Mini-lecteur : `rgba(23,32,27,0.3), radius 24, offsetY 10`.
- Aucune ombre sur les cartes ordinaires — elles se distinguent par `surface` + `border`.

## 3. Composants

### Bouton primaire (CTA)
Fond `primary`, texte blanc 15 px / 800, hauteur ≈ 52 (padding 16), radius 16, ombre verte. Un seul CTA par écran, ancré en bas. Pressed : `primaryDeep`. Désactivé : opacity 0.4.

### Champs de saisie
Fond `surface`, bordure 1 px `border`, radius 14, padding 14. Focus : bordure **1.5 px `primary`**. Placeholder `textFaint`.

### Chips de filtre
Pill, padding 7×14, 13 px. Actif : fond `primary`, texte blanc 700. Inactif : fond `surface`, bordure `border`, texte `text` 600.

### Ligne de liste (prêche)
Vignette 52×52 radius 12 (photo du Cheick) · titre 14.5/700 (1 ligne, ellipsis) · méta 12 `textMuted` (« date · durée ») · coche verte si téléchargé · pastille play 36 px fond `primarySoft`, triangle `primary`. Séparateur `divider` 1 px. Hauteur tactile ≥ 64.

### Mini-lecteur
Barre flottante sombre `#17201B` (dans les deux thèmes), radius 18, marges 16, ancrée au-dessus du bas. Vignette 40, titre 13/700 blanc, barre de progression 3 px `#35A46C`, boutons pause + suivant blancs. Tap → ouvre l'écran Lecture (transition modale montante).

### Écran Lecture
Ordre vertical : header (chevron bas · « Lecture en cours » · menu ⋮) → onglets Prêche/Détails (soulignement 2 px `primary`) → pochette carrée pleine largeur radius 24 → titre 19/800 + sous-titre 13 centrés → rangée secondaire (volume · vitesse 1× · reculer 15 s · avancer 15 s · favori) → barre de progression 4 px avec poignée 14 px + temps 12 px (`12:34` / `−45:12`) → contrôles principaux centrés gap 36 : précédent/suivant 34 px, **play/pause : cercle 76 px fond `primary`, icône blanche**.
Pas de shuffle ni repeat : ce sont des prêches — les remplacer par **±15 s** et **vitesse (1×, 1.25×, 1.5×, 2×)**.

### Cartes de plan (paiement)
Carte `surface` radius 18, padding 18. Sélectionnée : bordure **1.5 px `primary`** ; sinon 1 px `border`. Badge promo (« 2 mois offerts ») : pill `primary` 11/800, chevauchant le bord supérieur. Prix 18/800, période 12 `textMuted`.

### Moyens de paiement
Ligne `surface` radius 16, logo 40×40 radius 10 (Orange Money `#FF7900`, MTN MoMo `#FFCC00`, carte `#17201B`), nom 14/700, radio à droite (sélection : disque `primary` à point blanc ; sinon anneau 1.5 px `#C9CCC7`).

### OTP
4 cases 64×72, `surface`, radius 16, chiffre 26/800. Case active : bordure 1.5 px `primary` + curseur. Timer de renvoi 13 px, compte en `primary` 800.

### Carte abonnement (profil)
Fond `primary`, texte blanc, radius 18, cercle décoratif `rgba(255,255,255,0.08)` en coin. Badge statut : pill `rgba(255,255,255,0.18)` 11/800.

## 4. Écrans & navigation
1. **Connexion** — logo/photo circulaire bordée `primary`, téléphone (indicatif +224 par défaut, sélecteur pays) → OTP 4 chiffres. Le compte est créé automatiquement au premier code validé (pas d'écran d'inscription séparé).
2. **Liste des prêches** (accueil) — tri **chronologique décroissant**, recherche, filtres Tous / Favoris / Téléchargés, mini-lecteur persistant.
3. **Lecture** — modale plein écran au-dessus de la liste.
4. **Abonnement / paiement** — plans Mensuel **10 000 GNF** et Annuel **100 000 GNF** (annuel présélectionné, badge « 2 mois offerts »), moyens : Orange Money, MTN Mobile Money, carte bancaire. CTA « Payer {montant} ».
5. **Profil** — avatar initiales sur fond `primary`, carte abonnement, lignes : Téléchargements, Favoris, Thème, Aide et contact ; « Se déconnecter » en `danger`, isolé en bas.

Stack conseillé : React Navigation — stack racine `Auth` / `App` ; `App` = tabs ou stack simple (Prêches, Profil) + modale Lecture + stack Abonnement.

## 5. Règles & contraintes
- **Cibles tactiles ≥ 44×44 px** partout (boutons ronds ≥ 36 px visuels mais hitSlop pour atteindre 44).
- Toute l'audio passe par un service unique (ex. `expo-av` / `react-native-track-player`) : lecture d'arrière-plan, contrôles écran verrouillé, reprise de position persistée par prêche.
- Téléchargement hors ligne = fonctionnalité premium (liée à l'abonnement actif).
- La photo du Cheick est l'unique visuel : pochette du lecteur, vignettes, avatar de marque. Prévoir une version recadrée carrée haute qualité ; ne jamais l'étirer.
- États vides et chargement : squelettes gris `border` animés, jamais de spinner plein écran.
- Textes : pas de MAJUSCULES sauf micro-labels (badges, sections) avec letter-spacing 0.04em.
- Montants toujours formatés `10 000 GNF` (espace insécable comme séparateur de milliers).
- Dates en français : `12 juin 2026` ; durées : `58 min`, `1 h 12`.
- Ne jamais introduire de nouvelle couleur : tout dérive des tokens §2.
