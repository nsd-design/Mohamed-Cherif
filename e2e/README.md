# Tests end-to-end (Maestro)

Flux UI exécutés sur un émulateur Android par la CI (`.github/workflows/e2e.yml`).

- L'app est construite en **debug** sans `EXPO_PUBLIC_API_URL` : l'authentification
  tourne en **mode maquette** (OTP accepté localement) et le catalogue est vide ou en
  erreur réseau (plus aucune donnée factice). Les e2e vérifient donc les parcours UI
  qui ne dépendent pas des données : connexion, filtres, profil, abonnement.
- Le build debug embarque **expo-dev-client** : `subflows/ouvrir-app.yaml` ouvre
  directement le bundle Metro (lien `exp+mohamed-cherif://expo-development-client`)
  au lieu du lanceur.
- `flows-backend/` contient les flux qui exigent un back-end réel (lecture HLS) ; la
  CI ne les lance pas tant qu'aucun back-end de recette n'existe. En local :
  `maestro test -e APP_ID=… e2e/flows-backend` avec une app pointant vers le back-end.
- Les sélecteurs s'appuient sur les `accessibilityLabel` et les chaînes FR de
  `src/i18n/fr.ts` : modifier une chaîne impose de mettre à jour le flux.
- `APP_ID` est injecté par la CI (identifiant Android de test, distinct de
  l'identifiant de production qui n'est pas encore fixé dans `app.json`).

Lancer en local (émulateur démarré, Metro lancé, app installée) :

```bash
maestro test -e APP_ID=com.mohamedcherif.e2e e2e
```
