---
name: release-hardening
description: Prépare et sécurise une release de l'app Mohamed Chérif pour Android (Play Store) et iOS (App Store) — durcissement anti-piratage (détection root/jailbreak, blocage capture d'écran, épinglage TLS, obfuscation, attestation d'intégrité), signature, versioning et soumission aux stores. À utiliser avant toute publication ou build de production.
---

# Skill : release-hardening

Publier une version de production robuste face au piratage et conforme aux stores.

## 1. Durcissement anti-piratage (obligatoire avant prod)
- **Blocage capture d'écran / enregistrement d'écran** sur l'écran Lecture et les vues sensibles : `FLAG_SECURE` (Android), masquage/`isSecureTextEntry`-équivalent et détection d'enregistrement (iOS).
- **Détection root / jailbreak** au démarrage → mode dégradé ou refus de lecture protégée.
- **Attestation d'intégrité** : Play Integrity API (Android) + App Attest / DeviceCheck (iOS) ; vérification côté serveur avant émission de licence.
- **Épinglage TLS (certificate pinning)** vers l'API back-end et le serveur de licences DRM.
- **Obfuscation** : activer Hermes ; ProGuard/R8 (Android) ; retirer les logs et symboles de debug en release.
- **Ne jamais** embarquer de secret (clé API, secret de signature) dans le bundle JS.

## 2. Vérifications pré-build
- [ ] `yarn typecheck`, `yarn lint`, `yarn test` verts.
- [ ] Toutes les URLs pointent vers la prod ; aucune clé de test.
- [ ] Aucun `console.log` de token/licence/OTP.
- [ ] Politique de licence DRM = 1 an confirmée côté serveur.
- [ ] Numéros de version / build incrémentés (semver + build number).

## 3. Build & signature
- **Android** : build `release` signé (keystore sécurisé, clé de signature Play), format **AAB**.
- **iOS** : archive signée (certificat de distribution + provisioning), upload via Xcode/Transporter.

## 4. Soumission stores
- Fiches store en **français**, captures conformes au design (thème clair), politique de confidentialité (données : téléphone, paiement).
- **Point de vigilance paiement** : Apple et Google imposent souvent leur paiement in-app pour du contenu numérique. Valider tôt le montage mobile money (ex. paiement web hors-app) pour éviter un rejet en revue. Documenter la justification si nécessaire.
- Renseigner les déclarations (chiffrement/DRM export compliance, permissions).

## Définition de terminé
- [ ] Durcissement complet appliqué et vérifié sur device réel.
- [ ] Builds signés AAB (Android) et archive (iOS) produits.
- [ ] Fiches store FR complètes ; conformité paiement traitée.
- [ ] Version taguée dans le repo.
