# CLAUDE.md — Application mobile Mohamed Chérif (React Native)

> Fichier de contexte pour l'agent de code. À lire en entier avant toute implémentation.
> Source de vérité **design** : `DESIGN-SYSTEM.md` (fourni par Claude Design). Source de vérité **architecture** : `Architecture_App_Mohamed_Cherif.pdf`.

## 1. Mission

Application mobile **payante** de lecture audio des prêches enregistrés du Cheick **Mohamed Chérif** (prédicateur guinéen). Plus d'une centaine de séances audio. L'app diffuse **uniquement** ces contenus.

**L'enjeu central n'est pas la lecture audio — c'est la protection de la propriété intellectuelle.** Les fichiers doivent être chiffrés, inextractibles, et redevenir illisibles à l'expiration de l'abonnement.

## 2. Contraintes non négociables

- **Contenu chiffré (Voie B — HLS AES-128).** Le contenu est chiffré ; aucune version en clair n'est écrite sur le disque. La clé AES-128 est **délivrée par le backend** (gated) et n'est **jamais embarquée dans l'app** ni publiée dans le manifeste. La clé mise en cache pour le hors-ligne est stockée **chiffrée par une clé liée à l'appareil** (Keystore/Keychain), jamais en clair.
- **Pas de clé statique dans le bundle.** Ne jamais chiffrer avec une clé « en dur » dans l'app. La clé vient du serveur, par session, via un chargeur de clé natif (HTTPS + jeton).
- **Expiration = revalidation en ligne.** Pour le premium, l'app doit revalider auprès du serveur avant échéance ; si l'abonnement est expiré, le serveur **ne re-délivre pas** la clé → lecture bloquée. Au renouvellement, la clé est ré-autorisée **sans re-télécharger** le contenu. Ne pas se fier à l'horloge locale.
- **Le serveur est la source de vérité des droits.** L'app applique ; le back-end décide qui a droit à quoi et pour combien de temps. Jamais de déblocage décidé côté app seul.
- **Modèle freemium :** 10 prêches accessibles gratuitement au téléchargement ; le reste débloqué par un abonnement payant valable **1 an**.
- **Téléchargement hors-ligne = fonctionnalité premium** (liée à un abonnement actif).
- **Interface 100 % en français.** Ton sobre, respectueux, sans emoji.

## 3. Stack technique

| Domaine             | Choix                                                                                                                                                                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework           | **React Native** + **TypeScript** (strict)                                                                                                                                                                                               |
| Navigation          | **React Navigation** (stack racine `Auth` / `App`)                                                                                                                                                                                       |
| Audio               | Service unique `src/services/audio/player.ts` au-dessus du **module Expo local `modules/mc-player`** (ExoPlayer media3 / AVPlayer) : arrière-plan, écran verrouillé, ±15 s, vitesse, reprise de position |
| Protection (Voie B) | Lecture **HLS AES-128** par `mc-player` : chargeur natif du schéma `mckey://` alimenté en mémoire par `services/content/` (`GET /prayers/{id}/key`). Manifeste et segments en **URL signées** (sans Bearer). Clé jamais publiée dans le manifeste. Abstraction pour brancher un DRM matériel (Axinom) plus tard |
| État                | React Query (données serveur) + store léger (Zustand) pour l'UI/lecteur                                                                                                                                                                  |
| Polices             | **Manrope** via `@expo-google-fonts/manrope`                                                                                                                                                                                             |
| Notifications       | **Firebase Cloud Messaging** (alerte « nouveau prêche »)                                                                                                                                                                                 |
| Backend (API)       | **Java + Spring Boot** + **PostgreSQL** (repo séparé)                                                                                                                                                                                    |
| Paiement            | **Djomy** (Orange Money, MTN MoMo, Y Money, carte) — init côté app, confirmation par webhook serveur                                                                                                                                     |
| Durcissement        | Play Integrity / App Attest, blocage capture d'écran, épinglage TLS, obfuscation                                                                                                                                                         |

> Décision Expo vs bare : le chargement de clé personnalisé, le stockage sécurisé et le durcissement exigent du code natif. Utiliser un **Expo config plugin / dev client** ou un projet **bare**. Ne pas rester sur Expo Go.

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
    audio/            # service audio unique (module natif modules/mc-player)
    content/          # lecture HLS AES-128 : récupération de clé (gated), cache chiffré hors-ligne, revalidation
    api/              # client HTTP vers l'API Spring Boot
    payment/          # intégration Djomy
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
4. **Abonnement / paiement** — plans **Mensuel 10 000 GNF** / **Annuel 100 000 GNF** (annuel présélectionné, badge « 2 mois offerts »). Via **Djomy** ; moyens : Orange Money, MTN MoMo, Y Money, carte. CTA « Payer {montant} ».
5. **Profil** — carte abonnement, Téléchargements, Favoris, Thème, Aide et contact ; « Se déconnecter » en `danger`, isolé en bas.

Navigation : stack racine `Auth` / `App` ; `App` = tabs ou stack (Prêches, Profil) + modale Lecture + stack Abonnement.

## 7. Conventions de code

- **TypeScript strict**, pas de `any` implicite. Types partagés des entités (Prêche, Abonnement, KeyGrant) dans `src/types`.
- Composants **fonctionnels + hooks**. Un composant par fichier, nommé en PascalCase.
- **Aucune valeur de style en dur** : couleurs, espacements, rayons, tailles de police viennent **toujours** de `theme/`. Un lint doit interdire les hex bruts hors `theme/`.
- Toute chaîne visible passe par `i18n/` (FR). Aucun texte codé en dur dans les écrans.
- Nommage FR pour le domaine métier (`preche`, `abonnement`), EN pour la technique.
- Accessibilité : `accessibilityLabel` sur tous les contrôles ; respecter les cibles ≥ 44 px.

## 8. Contrat de présentation — l'app traduit, le backend n'affiche jamais

**Le backend ne renvoie aucun texte français « prêt à afficher ».** Il renvoie des **codes/enums** (`status`, `access`, `errorCode`…). C'est l'app qui possède **tout** le texte affiché, via `i18n/` — y compris la traduction de ces codes en libellés FR (ex. `SUBSCRIPTION_EXPIRED` → « Abonnement expiré », `PUBLISHED` → « Publié »).

- Maintenir dans `i18n/` un **dictionnaire de mapping code → libellé FR** pour chaque enum métier consommé (statuts, méthodes de paiement, codes d'erreur).
- Les erreurs API (RFC 7807) exposent un `errorCode` stable ; l'app le traduit via ce dictionnaire — **ne jamais afficher `detail` brut** à l'utilisateur.
- Le **contenu libre** (titre/description d'un prêche, texte d'une notification) n'est pas traduit : il est affiché tel quel, tel que fourni par l'API.
- Si un code reçu n'a pas de traduction dans le dictionnaire, afficher un message générique de repli plutôt qu'un code technique brut.

## 9. Règles de sécurité (critiques)

- **Ne jamais logger** de token, de clé de contenu, de code OTP ni d'URL signée.
- **Ne jamais stocker le contenu déchiffré** ni la clé AES en clair ; la clé cachée pour le hors-ligne est chiffrée par une clé liée à l'appareil (Keystore/Keychain).
- **Ne jamais faire confiance à l'horloge locale** pour l'expiration : la validité vient de la **revalidation en ligne** côté serveur (pas de re-délivrance de clé si abonnement expiré).
- Jetons et clés dans le **keystore sécurisé** (Keychain iOS / Keystore Android), jamais dans AsyncStorage en clair.
- **Blocage capture d'écran** sur les écrans de lecture (FLAG_SECURE Android / masquage iOS).
- **Épinglage TLS** vers l'API (dont l'endpoint de clé de contenu). **Détection root/jailbreak** au démarrage.
- Activation d'un abonnement / déblocage **uniquement** après confirmation serveur (webhook **Djomy** vérifié), jamais sur un simple retour applicatif.

## 10. Commandes

```bash
# Installation
npm install && cd ios && pod install && cd ..

# Développement
# yarn ios           # simulateur iOS
# yarn android       # émulateur / device Android
# yarn start         # Metro

# Qualité (mêmes contrôles que la CI — voir docs/CI.md)
npm run lint           # ESLint (sécurité + anti-couleur-en-dur hors src/theme/)
npm run typecheck      # tsc --noEmit
npm run test:ci        # Jest unitaires + composants (src/**/__tests__)
npm run test:security  # injection, XSS, CSRF, jetons expirés, clé de contenu, secrets (tests/security)
npm run validate       # tout ce qui précède
npm run e2e:android    # Maestro (e2e/)

# Build de release → voir la skill "release-hardening"
```

**Branches :** jamais de push direct sur `main`. Travail → `develop` → PR `develop` → `main` (protection GitHub + job `branch-policy` + hook `.githooks/pre-push`).

## 11. À faire / À éviter

**À faire :** dériver tout style des tokens · passer l'audio par le service unique · gérer online ET offline · traiter tout état vide/chargement en squelettes · vérifier les droits côté serveur · traduire les codes/enums via `i18n/`.

**À éviter :** une 2e couleur d'accent · du texte < 11 px · un chiffrement maison · stocker des secrets en clair · dupliquer la logique audio · décider un déblocage côté app · rendre les maquettes HTML en pixel-perfect au détriment des conventions RN (recréer, pas copier le DOM du prototype) · afficher un `detail` d'erreur brut au lieu de traduire l'`errorCode`.

## 12. Index des skills projet

Les skills sont livrées dans le dossier `skills/` (à copier dans `.claude/skills/` du repo RN pour être actives). Les invoquer selon le besoin :

- **design-system** — appliquer correctement tokens, thèmes clair/sombre, typo Manrope et composants.
- **new-screen** — scaffolder un nouvel écran conforme (navigation, i18n, états vides/chargement).
- **audio-player** — travailler sur le service audio unique (arrière-plan, ±15 s, vitesse, reprise).
- **drm-offline** — lecture HLS AES-128 (Voie B) : récupération de clé gated, cache chiffré hors-ligne, revalidation en ligne, abstraction pour DRM futur.
- **payment-mobile-money** — flux d'achat Djomy (Orange Money / MTN MoMo / Y Money / carte) et activation des droits.
- **auth-otp** — authentification téléphone +224 / OTP, tokens sécurisés, device binding.
- **release-hardening** — build, durcissement et soumission aux stores.
