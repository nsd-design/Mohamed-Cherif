---
name: drm-offline
description: Implémente la lecture protégée du contenu audio de l'app Mohamed Chérif (Voie B — HLS AES-128 sans fournisseur DRM externe) — lecture des flux HLS chiffrés via le module Expo local modules/mc-player, récupération de la clé AES-128 auprès du backend de façon gated, mise en cache chiffrée pour le hors-ligne, revalidation en ligne pour l'expiration/renouvellement, et gating premium. À utiliser pour tout ce qui touche à la protection, au téléchargement, à la clé de contenu ou à l'expiration des audios.
---

# Skill : secure-playback (Voie B)

Protection sans fournisseur DRM au lancement : le contenu est chiffré **HLS AES-128** côté serveur ; l'app lit le flux et obtient la **clé de contenu** uniquement si l'utilisateur y a droit. Isoler toute la logique dans `services/content/` derrière une interface, pour **brancher un SDK DRM matériel (Axinom) plus tard sans réécrire le lecteur**.

## Principes non négociables

- **Aucune clé statique dans le bundle.** La clé AES-128 vient du backend, par session, via un **chargeur de clé natif** (HTTPS + jeton JWT).
- **Le serveur est la source de vérité des droits.** L'app applique ; elle ne décide jamais d'un déblocage.
- **Rien en clair sur le disque** : ni contenu déchiffré, ni clé. La clé mise en cache est **chiffrée par une clé liée à l'appareil** (Keystore Android / Keychain iOS).

## Lecture (streaming)

- `GET /prayers/{id}/stream` (Bearer) → `{ manifestUrl, keyId, encrypted }`. `manifestUrl` est une **URL absolue signée** (15 min) : la passer **telle quelle** au lecteur, **sans Authorization**, ne jamais la mettre en cache, la redemander à chaque lecture ou reprise. Les segments sont aussi des URL signées (6 h) ; un 403 `forbidden` en cours de lecture ⇒ redemander `/stream` (une fois).
- Le manifeste déclare `#EXT-X-KEY:METHOD=AES-128,URI="mckey://{prayerId}/{keyId}"`. Le module natif `modules/mc-player` (ExoPlayer media3 `McKeyDataSource` / `AVAssetResourceLoaderDelegate`) sert ce schéma depuis une **map mémoire** ; la clé y est déposée par `services/audio/player.ts` après `resolveContentKey` (`GET /prayers/{id}/key?deviceId=`, Bearer). Clé manquante ⇒ événement natif `onCleRequise`.

## Téléchargement hors-ligne (premium)

- Télécharger les **segments HLS chiffrés** (déjà chiffrés côté serveur) dans le stockage privé de l'app.
- Stocker la clé de contenu **chiffrée par la clé d'appareil**. À la lecture hors-ligne, le chargeur de clé lit la clé locale déchiffrée en mémoire.
- Gating : il n'existe **pas** d'endpoint `/download`. Le téléchargement n'est proposé que si le serveur déclare `entitled=true` ; la délivrance de la clé (`/key`) reste le vrai contrôle.
- Implémentation : `services/content/downloads.ts`. Le manifeste signé est réécrit (`manifest.ts`) avec des noms locaux `segment_NNNN.ts` ; segment non http(s), clé autre que `mckey://{id}/{keyId}` ou playlist maîtresse ⇒ refus. Fichiers dans `Paths.document/hls/{id}/`, `meta.json` écrit en dernier. Purge complète à la déconnexion (`services/auth/deconnexion.ts`).

## Expiration & renouvellement

- Pour le premium, **revalider en ligne** avant la date `revalidateBy` fournie avec la clé : rappeler `/key` (à chaque lecture en ligne). Si l'abonnement est expiré, le serveur refuse (403) → **bloquer la lecture** proprement et router vers l'abonnement.
- Au renouvellement (après paiement confirmé), la clé est ré-autorisée **sans re-télécharger** les segments.
- Ne jamais se fier à l'horloge locale pour décider de l'expiration.

## Articulation avec l'audio

- Le service audio unique (`services/audio/player.ts` + `modules/mc-player`, skill **audio-player**) pilote la lecture ; `services/content/` fournit la source HLS + la clé. Le service audio **n'accède jamais** aux octets déchiffrés ni ne les écrit sur disque.

## Gestion d'erreurs (messages FR sobres)

Clé refusée (droits), abonnement expiré (revalidation), réseau indisponible en revalidation, contenu non téléchargé. Jamais de message technique brut.

## Définition de terminé

- [ ] Lecture HLS AES-128 en streaming via chargeur de clé natif (Android + iOS).
- [ ] Téléchargement hors-ligne des segments + clé chiffrée par clé d'appareil.
- [ ] Gating premium respecté (10 gratuits / reste payant).
- [ ] Revalidation en ligne : lecture bloquée si expiré, ré-autorisée au renouvellement sans re-téléchargement.
- [ ] Aucune clé statique dans le bundle ; aucune clé/contenu en clair sur disque ou dans les logs.
- [ ] Logique isolée dans `services/content/` (abstraction pour DRM futur).
