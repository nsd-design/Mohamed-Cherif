---
name: audio-player
description: Implémente ou modifie le service audio unique de l'app Mohamed Chérif (module Expo local modules/mc-player) — lecture en arrière-plan, contrôles écran verrouillé, reprise de position par prêche, ±15 s, contrôle de vitesse, mini-lecteur et écran Lecture. À utiliser pour tout ce qui touche à la lecture audio.
---

# Skill : audio-player

**Toute l'audio passe par un service unique.** Ne jamais instancier un lecteur ad hoc dans un écran.

## Fondations

- Lecteur : **module Expo local `modules/mc-player`** (Kotlin ExoPlayer media3 dans un `MediaSessionService` / Swift AVPlayer + `MPRemoteCommandCenter`) ; react-native-track-player ne sait pas servir une clé `mckey://`. Service JS unique : `src/services/audio/player.ts` ; état : `src/stores/lecteur.ts` (Zustand).
- Capacités écran verrouillé / notification : Play, Pause, JumpForward (15 s), JumpBackward (15 s), SeekTo. **Pas de Shuffle ni Repeat** (ce sont des prêches).
- Mode arrière-plan activé (iOS `UIBackgroundModes: audio`, Android foreground service).

## Fonctionnalités requises

- **±15 s** au lieu de piste précédente/suivante rapprochée (mais la file peut enchaîner les prêches).
- **Vitesse** : 1×, 1.25×, 1.5×, 2× (`setRate`).
- **Reprise de position persistée par prêche** : sauvegarder la position à intervalles + à la pause/fermeture ; restaurer à la reprise du même prêche.
- **Mini-lecteur persistant** (barre flottante sombre) synchronisé avec l'état du service ; tap → ouvre l'écran Lecture (modale montante).
- Progression, temps écoulé (`12:34`) et restant (`−45:12`) formatés.

## Articulation avec la protection du contenu (important)

- La **source** d'un prêche protégé est un flux **HLS AES-128** (Voie B) : la clé est récupérée de façon gated via `services/content/` (voir skill **secure-playback**). Le service audio lit le flux ; il **n'accède jamais** aux octets déchiffrés ni ne les écrit sur disque.
- Si l'accès est refusé (droits) ou l'abonnement expiré à la revalidation, le service doit **refuser la lecture** et router vers l'écran Abonnement, sans planter.

## État applicatif

- Exposer l'état de lecture (piste courante, position, playing/paused, vitesse) via un store léger (Zustand) que le mini-lecteur et l'écran Lecture consomment. Une seule source de vérité.

## Définition de terminé

- [ ] Lecture arrière-plan + contrôles écran verrouillé fonctionnels sur iOS et Android.
- [ ] ±15 s et vitesse opérationnels.
- [ ] Position reprise correctement par prêche.
- [ ] Mini-lecteur et écran Lecture synchronisés (une seule source d'état).
- [ ] Lecture bloquée proprement si accès refusé ou abonnement expiré.
