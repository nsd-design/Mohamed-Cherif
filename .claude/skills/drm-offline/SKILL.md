---
name: drm-offline
description: Implémente la lecture protégée du contenu audio de l'app Mohamed Chérif (Voie B — HLS AES-128 sans fournisseur DRM externe) — lecture des flux HLS chiffrés via react-native-video, récupération de la clé AES-128 auprès du backend de façon gated, mise en cache chiffrée pour le hors-ligne, revalidation en ligne pour l'expiration/renouvellement, et gating premium. À utiliser pour tout ce qui touche à la protection, au téléchargement, à la clé de contenu ou à l'expiration des audios.
---

# Skill : secure-playback (Voie B)

Protection sans fournisseur DRM au lancement : le contenu est chiffré **HLS AES-128** côté serveur ; l'app lit le flux et obtient la **clé de contenu** uniquement si l'utilisateur y a droit. Isoler toute la logique dans `services/content/` derrière une interface, pour **brancher un SDK DRM matériel (Axinom) plus tard sans réécrire le lecteur**.

## Principes non négociables

- **Aucune clé statique dans le bundle.** La clé AES-128 vient du backend, par session, via un **chargeur de clé natif** (HTTPS + jeton JWT).
- **Le serveur est la source de vérité des droits.** L'app applique ; elle ne décide jamais d'un déblocage.
- **Rien en clair sur le disque** : ni contenu déchiffré, ni clé. La clé mise en cache est **chiffrée par une clé liée à l'appareil** (Keystore Android / Keychain iOS).

## Lecture (streaming)

- Utiliser **react-native-video** pour lire le **manifeste HLS AES-128**. Le manifeste ne contient pas la clé.
- Implémenter un **chargeur de clé** (custom key loader natif) qui intercepte la requête de clé du lecteur, appelle `POST /prayers/{id}/content-key` (Bearer JWT), et fournit la clé au lecteur. Sur Android, passer par un module natif ExoPlayer ; sur iOS, par `AVAssetResourceLoaderDelegate`.

## Téléchargement hors-ligne (premium)

- Télécharger les **segments HLS chiffrés** (déjà chiffrés côté serveur) dans le stockage privé de l'app.
- Stocker la clé de contenu **chiffrée par la clé d'appareil**. À la lecture hors-ligne, le chargeur de clé lit la clé locale déchiffrée en mémoire.
- Gating : téléchargement autorisé pour les 10 gratuits ; au-delà, exiger un abonnement actif (vérifié serveur via `POST /prayers/{id}/download`).

## Expiration & renouvellement

- Pour le premium, **revalider en ligne** avant la date `revalidateBy` fournie avec la clé : rappeler `/content-key`. Si l'abonnement est expiré, le serveur refuse (403) → **bloquer la lecture** proprement et router vers l'abonnement.
- Au renouvellement (après paiement confirmé), la clé est ré-autorisée **sans re-télécharger** les segments.
- Ne jamais se fier à l'horloge locale pour décider de l'expiration.

## Articulation avec l'audio

- Le service audio unique (`react-native-track-player`, skill **audio-player**) pilote la lecture ; `services/content/` fournit la source HLS + la clé. Le service audio **n'accède jamais** aux octets déchiffrés ni ne les écrit sur disque.

## Gestion d'erreurs (messages FR sobres)

Clé refusée (droits), abonnement expiré (revalidation), réseau indisponible en revalidation, contenu non téléchargé. Jamais de message technique brut.

## Définition de terminé

- [ ] Lecture HLS AES-128 en streaming via chargeur de clé natif (Android + iOS).
- [ ] Téléchargement hors-ligne des segments + clé chiffrée par clé d'appareil.
- [ ] Gating premium respecté (10 gratuits / reste payant).
- [ ] Revalidation en ligne : lecture bloquée si expiré, ré-autorisée au renouvellement sans re-téléchargement.
- [ ] Aucune clé statique dans le bundle ; aucune clé/contenu en clair sur disque ou dans les logs.
- [ ] Logique isolée dans `services/content/` (abstraction pour DRM futur).
