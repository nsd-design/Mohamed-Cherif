# Tests end-to-end (Maestro)

Flux UI exécutés sur un émulateur Android par la CI (`.github/workflows/e2e.yml`).

- L'app est construite en **debug** sans `EXPO_PUBLIC_API_URL` : elle tourne en
  **mode maquette** (aucun appel réseau, OTP accepté localement). Les e2e
  vérifient donc les parcours UI, pas le back-end (testé dans son propre repo).
- Les sélecteurs s'appuient sur les `accessibilityLabel` et les chaînes FR de
  `src/i18n/fr.ts` : modifier une chaîne impose de mettre à jour le flux.
- `APP_ID` est injecté par la CI (identifiant Android de test, distinct de
  l'identifiant de production qui n'est pas encore fixé dans `app.json`).

Lancer en local (émulateur démarré, Metro lancé, app installée) :

```bash
maestro test -e APP_ID=com.mohamedcherif.e2e e2e
```
