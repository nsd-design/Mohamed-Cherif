---
name: auth-otp
description: Implémente l'authentification de l'app Mohamed Chérif — connexion par numéro de téléphone (indicatif +224 par défaut) et code OTP à 4 chiffres, création automatique du compte au premier code validé, stockage sécurisé des jetons (JWT + refresh), et liaison d'appareil (device binding) pour limiter le partage de compte. À utiliser pour la connexion, l'OTP ou la gestion de session.
---

# Skill : auth-otp

Authentification simple, centrée mobile, adaptée au contexte guinéen.

## Parcours
1. **Connexion** : saisie du téléphone avec **indicatif +224 par défaut** (sélecteur de pays). Bouton « Recevoir le code ».
2. **OTP** : **4 cases** (64×72, radius 16, chiffre 26/800 ; case active bordée 1.5 px `primary`). Timer de renvoi (compte en `primary` 800).
3. **Création auto du compte** au premier code validé — **pas d'écran d'inscription séparé**.

## Sécurité des jetons
- Émission serveur : **JWT court** + **refresh token**. Rafraîchissement transparent via l'intercepteur du `services/api`.
- Stockage dans le **keystore sécurisé** (react-native-keychain : Keychain iOS / Keystore Android). **Jamais** en AsyncStorage en clair.
- **Ne jamais logger** le code OTP ni les jetons.

## Device binding (anti-partage)
- Générer/enregistrer un identifiant d'appareil stable côté serveur à la première connexion.
- Le back-end limite le **nombre d'appareils actifs** par compte/licence ; au-delà, demander une déconnexion d'un autre appareil.
- La révocation d'un appareil invalide ses jetons et ses licences DRM.

## Écran de saisie
- Champs conformes design system (fond `surface`, bordure `border`, focus 1.5 px `primary`).
- Validation du format téléphone avant envoi ; gestion des erreurs (numéro invalide, code erroné, expiré) en messages FR sobres.

## Définition de terminé
- [ ] Connexion téléphone +224 → OTP 4 chiffres fonctionnelle.
- [ ] Compte créé automatiquement au premier code validé.
- [ ] Jetons dans le keystore sécurisé ; refresh transparent.
- [ ] Device binding appliqué et testé (limite d'appareils).
- [ ] Aucun secret loggé.
