# CLAUDE.md — Application mobile Mohamed Chérif (React Native)

> Fichier de contexte pour l'agent de code. À lire en entier avant toute implémentation.
> Source de vérité **design** : `DESIGN-SYSTEM.md` (fourni par Claude Design). Source de vérité **architecture** : `Architecture_App_Mohamed_Cherif.pdf`.

## 1. Mission

Application mobile **payante** de lecture audio des prêches enregistrés du Cheick **Mohamed Chérif** (prédicateur guinéen). Plus d'une centaine de séances audio. L'app diffuse **uniquement** ces contenus.

**L'enjeu central n'est pas la lecture audio — c'est la protection de la propriété intellectuelle.** Les fichiers doivent être chiffrés, inextractibles, et redevenir illisibles à l'expiration de l'abonnement.

## 2. Contraintes non négociables

- **Contenu chiffré de bout en bout.** Aucune version en clair ne doit être écrite sur le disque du téléphone. Les clés de déchiffrement ne transitent jamais par le code JS/TS.
- **Protection = DRM matériel** (Widevine sur Android, FairPlay sur iOS) via le SDK **DoveRunner / PallyCon React Native**. Ne **jamais** chiffrer en AES « maison » avec une clé embarquée dans l'app.
- **Expiration = licence DRM hors-ligne à durée limitée (1 an).** À l'échéance, le CDM du téléphone bloque la lecture de lui-même ; le renouvellement de l'abonnement réémet une licence. Les fichiers déjà téléchargés ne sont pas re-téléchargés.
- **Le serveur est la source de vérité des droits.** L'app applique les licences DRM, mais c'est le back-end qui décide qui a droit à quoi et pour combien de temps. Jamais de déblocage décidé côté app seul.
- **Modèle freemium :** 10 prêches accessibles gratuitement au téléchargement ; le reste débloqué par une licence payante valable **1 an**.
- **Téléchargement hors-ligne = fonctionnalité premium** (liée à un abonnement actif).
- **Interface 100 % en français.** Ton sobre, respectueux, sans emoji.

## 3. Stack technique

| Domaine       | Choix                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------- |
| Framework     | **React Native** + **TypeScript** (strict)                                                              |
| Navigation    | **React Navigation** (stack racine `Auth` / `App`)                                                      |
| Audio         | Service unique via **react-native-track-player** (arrière-plan, écran verrouillé, reprise de position)  |
| DRM           | **DoveRunner / PallyCon React Native SDK** (`pallycon-react-native-sdk`) — Widevine + FairPlay, offline |
| État          | React Query (données serveur) + store léger (Zustand) pour l'UI/lecteur                                 |
| Polices       | **Manrope** via `@expo-google-fonts/manrope`                                                            |
| Notifications | **Firebase Cloud Messaging** (alerte « nouveau prêche »)                                                |
| Backend (API) | **Java + Spring Boot** + **PostgreSQL** (repo séparé)                                                   |
| Paiement      | **CinetPay** (Orange Money, MTN MoMo, carte) — init côté app, confirmation par webhook serveur          |
| Durcissement  | Play Integrity / App Attest, blocage capture d'écran, épinglage TLS, obfuscation                        |

> Décision Expo vs bare : le SDK DRM et le durcissement exigent du code natif. Utiliser un **Expo config plugin / dev client** ou un projet **bare**. Ne pas rester sur Expo Go.

## 4. Structure du repo (cible)

```
src/
  app/                # entrée, providers (theme, query, auth), navigation racine
  navigation/         # AuthStack, AppStack, modale Lecture, stack Abonnement
  screens/
    auth/             # Connexion, OTP
    prayers/          # Liste des prêches (accueil)
    player/           # Lecture (modale plein écran)
    subscription/     # Abonnement / paiement
    profile/          # Profil
  components/         # composants réutilisables (Button, Chip, ListRow, MiniPlayer, ...)
  theme/              # tokens (couleurs clair/sombre, typo, rayons, espacement), ThemeProvider
  services/
    audio/            # service track-player unique
    drm/              # wrapper DoveRunner/PallyCon (download, licence, expiration)
    api/              # client HTTP vers l'API Spring Boot
    payment/          # intégration CinetPay
    auth/             # OTP, tokens, device binding
  i18n/               # chaînes FR, formatage GNF / dates
  utils/
```

## 5. Design system (résumé — détail dans `DESIGN-SYSTEM.md`)

- **Thème clair par défaut**, thème sombre disponible (le lecteur existe dans les deux).
- **Une seule couleur d'accent : le vert** (`primary #0E7A45` clair / `#35A46C` sombre). Jamais deux accents sur un même écran.
- **Marges latérales d'écran : 24 px**, jamais moins. Grille d'espacement de 4.
- Police unique **Manrope**, poids 400/600/700/800. Échelle 24 · 19–20 · 15 · 14–14.5 · 13 · 12 · 11. **Minimum absolu 11 px.**
- Rayons : CTA/champs 14–16 · cartes/mini-lecteur 16–18 · pochette lecteur 24 · vignettes 12 · chips/avatars 999.
- **Ne jamais introduire de nouvelle couleur** : tout dérive des tokens du design system.
- Cibles tactiles **≥ 44×44 px** partout (hitSlop si le visuel est plus petit).
- États vides/chargement : **squelettes gris animés**, jamais de spinner plein écran.
- Montants : `10 000 GNF` (espace insécable). Dates FR : `12 juin 2026`. Durées : `58 min`, `1 h 12`.

## 6. Écrans & navigation

1. **Connexion** — téléphone (indicatif **+224** par défaut) → **OTP 4 chiffres**. Compte créé automatiquement au premier code validé (pas d'écran d'inscription).
2. **Liste des prêches** (accueil) — tri **chronologique décroissant**, recherche, filtres **Tous / Favoris / Téléchargés**, **mini-lecteur persistant**.
3. **Lecture** — modale plein écran (transition montante). Pas de shuffle/repeat → remplacés par **±15 s** et **vitesse (1×, 1.25×, 1.5×, 2×)**.
4. **Abonnement / paiement** — plans **Mensuel 10 000 GNF** / **Annuel 100 000 GNF** (annuel présélectionné, badge « 2 mois offerts »). Moyens : Orange Money, MTN MoMo, carte. CTA « Payer {montant} ».
5. **Profil** — carte abonnement, Téléchargements, Favoris, Thème, Aide et contact ; « Se déconnecter » en `danger`, isolé en bas.

Navigation : stack racine `Auth` / `App` ; `App` = tabs ou stack (Prêches, Profil) + modale Lecture + stack Abonnement.

## 7. Conventions de code

- **TypeScript strict**, pas de `any` implicite. Types partagés des entités (Prêche, Licence, Abonnement) dans `src/types`.
- Composants **fonctionnels + hooks**. Un composant par fichier, nommé en PascalCase.
- **Aucune valeur de style en dur** : couleurs, espacements, rayons, tailles de police viennent **toujours** de `theme/`. Un lint doit interdire les hex bruts hors `theme/`.
- Toute chaîne visible passe par `i18n/` (FR). Aucun texte codé en dur dans les écrans.
- Nommage FR pour le domaine métier (`preche`, `abonnement`), EN pour la technique.
- Accessibilité : `accessibilityLabel` sur tous les contrôles ; respecter les cibles ≥ 44 px.

## 8. Règles de sécurité (critiques)

- **Ne jamais logger** de token, de licence, de code OTP ni d'URL signée.
- **Ne jamais stocker** le contenu audio déchiffré ; la lecture se fait à la volée par le CDM.
- **Ne jamais faire confiance à l'horloge locale** pour l'expiration : la validité est vérifiée côté serveur ; gérer l'événement `detectedDeviceTimeModifiedError` du SDK DRM.
- Jetons dans le **keystore sécurisé** (Keychain iOS / Keystore Android), jamais dans AsyncStorage en clair.
- **Blocage capture d'écran** sur les écrans de lecture (FLAG_SECURE Android / masquage iOS).
- **Épinglage TLS** vers l'API et le serveur de licences. **Détection root/jailbreak** au démarrage.
- Activation d'une licence **uniquement** après confirmation serveur (webhook CinetPay vérifié), jamais sur un simple retour applicatif.

## 9. Commandes

```bash
# Installation
npm install && cd ios && pod install && cd ..

## Commands

npm run start      # expo start (Metro dev server; choose platform interactively)
npm run ios        # expo start --ios
npm run android    # expo start --android
npm run web        # expo start --web
npm run lint       # expo lint (ESLint)
npm run reset-project  # move src/ + scripts/ to example/ and scaffold a blank app — destructive
```

```

## 10. À faire / À éviter

**À faire :** dériver tout style des tokens · passer l'audio par le service unique · gérer online ET offline · traiter tout état vide/chargement en squelettes · vérifier les droits côté serveur.

**À éviter :** une 2e couleur d'accent · du texte < 11 px · un chiffrement maison · stocker des secrets en clair · dupliquer la logique audio · décider un déblocage côté app · rendre les maquettes HTML en pixel-perfect au détriment des conventions RN (recréer, pas copier le DOM du prototype).

## 11. Index des skills projet

Les skills sont livrées dans le dossier `skills/` (à copier dans `.claude/skills/` du repo RN pour être actives). Les invoquer selon le besoin :

- **design-system** — appliquer correctement tokens, thèmes clair/sombre, typo Manrope et composants.
- **new-screen** — scaffolder un nouvel écran conforme (navigation, i18n, états vides/chargement).
- **audio-player** — travailler sur le service audio unique (arrière-plan, ±15 s, vitesse, reprise).
- **drm-offline** — intégrer le SDK DoveRunner/PallyCon : téléchargement chiffré, licence 1 an, expiration/renouvellement.
- **payment-mobile-money** — flux d'achat CinetPay (Orange Money / MTN MoMo / carte) et activation des droits.
- **auth-otp** — authentification téléphone +224 / OTP, tokens sécurisés, device binding.
- **release-hardening** — build, durcissement et soumission aux stores.
```
