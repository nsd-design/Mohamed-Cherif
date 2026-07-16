---
name: drm-offline
description: Intègre la protection DRM du contenu audio de l'app Mohamed Chérif via le SDK DoveRunner/PallyCon React Native — chiffrement Widevine (Android) et FairPlay (iOS), téléchargement hors-ligne, licences persistantes à durée limitée (1 an), expiration automatique et renouvellement, gating premium. À utiliser pour tout ce qui touche à la protection, au téléchargement ou à l'expiration des audios.
---

# Skill : drm-offline

C'est le cœur de sécurité de l'app. Objectif : contenu inextractible, illisible à l'expiration, relisible au renouvellement.

## Principes non négociables
- **DRM matériel uniquement** : Widevine (Android) + FairPlay (iOS) via `pallycon-react-native-sdk` (DoveRunner). **Jamais** de chiffrement AES maison avec clé embarquée.
- **Les clés ne transitent jamais par le code JS/TS.** Le CDM du téléphone déchiffre à la volée. Aucun octet en clair n'est écrit sur disque.
- **Le serveur est la source de vérité des droits.** L'app demande une licence ; c'est le back-end qui décide de l'émettre (et pour quelle durée).

## Intégration du SDK
1. Ajouter le SDK commercial DoveRunner/PallyCon (plan incluant le droit SDK — offline non couvert par le sample gratuit). iOS via CocoaPods (`PallyConFPSSDK`), Android compileSdk 34, permissions INTERNET / FOREGROUND_SERVICE / ACCESS_NETWORK_STATE / RECEIVE_BOOT_COMPLETED.
2. `initialize(siteId)` au démarrage (Site ID DoveRunner).
3. Wrapper maison `services/drm/` exposant : `download(preche)`, `pause/resume/cancel`, `getDownloadState(preche)`, `removeDownload(preche)`, `removeLicense(preche)`, et un flux d'événements.
4. Requête de licence : URL `https://license-global.pallycon.com/ri/licenseManager.do`, token serveur passé dans l'en-tête `pallycon-customdata-v2`. Le **token de licence est généré par le back-end** (jamais par l'app), avec la politique d'expiration.

## Expiration = licence hors-ligne à durée limitée
- Configurer la politique côté serveur : **persistent license** avec `rental_duration` + `playback_duration` = **1 an** pour les prêches premium ; licence sans expiration pour les 10 prêches gratuits.
- À l'échéance, le CDM bloque la lecture automatiquement — **ne pas** coder une expiration maison basée sur l'horloge locale.
- Gérer l'événement **`detectedDeviceTimeModifiedError`** (tentative de manipulation de l'horloge) : invalider et exiger une revalidation en ligne.
- **Renouvellement** = nouveau paiement confirmé → le serveur réémet une licence → `removeLicense` + nouvelle requête de licence ; **le fichier chiffré déjà téléchargé n'est pas re-téléchargé**.

## Gating premium
- Les 10 premiers prêches : téléchargeables sans abonnement.
- Au-delà : `download()` n'est autorisé que si l'abonnement est actif (vérifié serveur). Sinon, router vers l'écran Abonnement.

## Gestion d'erreurs (événements SDK)
`complete`, `pause`, `download`, `progress`, `drmError`, `licenseServerError`, `downloadError`, `networkConnectedError`, `detectedDeviceTimeModifiedError`. Mapper chacun vers un état UI FR clair (jamais un message technique brut à l'utilisateur).

## Définition de terminé
- [ ] Téléchargement chiffré + lecture offline OK sur Android (Widevine) et iOS (FairPlay).
- [ ] Licence 1 an appliquée ; lecture bloquée automatiquement après expiration simulée.
- [ ] Renouvellement réémet la licence sans re-téléchargement.
- [ ] Manipulation d'horloge détectée et gérée.
- [ ] Aucune clé ni octet déchiffré exposé au code JS ni au stockage.
- [ ] Gating premium respecté (10 gratuits / reste payant).
