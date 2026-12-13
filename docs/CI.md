# Intégration continue et flux de branches

## Flux de branches

```
branche de travail ──PR──▶ develop ──PR──▶ main
```

- **Aucun push direct sur `main`.** `main` n'évolue que par une pull request **depuis `develop`**.
- Le travail courant arrive sur `develop` (par PR ou par push direct).
- Trois niveaux de protection :
  1. **GitHub** : protection de `main` (`scripts/protect-main.sh`). PR obligatoire, administrateurs compris ; contrôles `ci-ok`, `codeql` et `e2e-android` exigés ; branche à jour ; ni force-push ni suppression.
  2. **CI** : le job `branch-policy` fait échouer toute PR vers `main` dont la source n'est pas `develop` du même dépôt.
  3. **Local** : le hook `.githooks/pre-push`, activé par `npm install` via le script `prepare`, refuse `git push origin main`.

## Workflows

| Workflow | Déclencheurs | Jobs |
|---|---|---|
| `ci.yml` | push `develop`, PR vers `develop`/`main`, manuel | `branch-policy`, `lint`, `typecheck`, `unit-tests`, `security-tests`, `dependency-audit`, `dependency-review`, `secrets-scan`, agrégat `ci-ok` |
| `codeql.yml` | push/PR `develop`/`main`, chaque lundi, manuel | `codeql` (SAST `security-extended`) |
| `e2e.yml` | PR vers `main`, chaque nuit (sur `develop`), manuel | `e2e-android` (Maestro sur émulateur API 34) |

Dependabot ouvre ses PR de sécurité sur `develop`.

## Couverture sécurité

| Risque | Contrôle |
|---|---|
| Injection SQL | `tests/security/injection.test.ts` : les saisies (identifiants, recherche, téléphone, corps) arrivent **encodées** au serveur (`encoderSegment`, `URLSearchParams`, `JSON.stringify`). La défense SQL proprement dite (requêtes paramétrées) relève du back-end Spring Boot (repo séparé). CodeQL détecte aussi les motifs d'injection. |
| Traversée de chemin / exfiltration de jeton | `assertCheminSur` refuse URL absolue, `//hôte`, `..`, CR/LF et caractères de contrôle avant tout `fetch`. `parseKeyUri` refuse `.` et `..`. |
| XSS | `tests/security/xss.test.ts` : `detail` serveur jamais exposé, codes d'erreur filtrés (`^[a-z0-9-]{1,64}$`), aucun `__proto__`/`constructor` remonté par `messageErreur`. ESLint interdit `dangerouslySetInnerHTML`, l'injection JS en WebView, `eval`, `new Function` et `javascript:`. |
| CSRF | `tests/security/csrf.test.ts` : `credentials: 'omit'` sur toutes les requêtes, authentification uniquement par en-tête `Authorization: Bearer`, jamais par cookie. HTTPS obligatoire hors développement. |
| Jetons expirés | `tests/security/token-expiry.test.ts` : `401 unauthorized` déclenche un refresh **unique** (rotation à usage unique) puis un rejeu ; si le refresh échoue (`unauthorized`, `account-blocked`, `device-revoked`), les jetons et les clés de contenu sont purgés. `invalid-code` ne déclenche jamais de refresh. L'horloge locale n'est jamais utilisée. |
| Abonnement expiré / clé de contenu | `tests/security/content-key.test.ts` : `subscription-required` efface la clé en cache, la clé est redemandée en ligne, le cache hors ligne exige le bon `keyId`. |
| Fuite de secrets | `tests/security/secrets.test.ts` (aucun jeton, clé ni OTP dans la console ; aucun secret en dur dans `src/`), règle ESLint `no-console`, Gitleaks sur tout l'historique. |
| Dépendances | `npm audit` bloque toute vulnérabilité **critique** en production. `dependency-review` bloque toute PR qui **ajoute** une dépendance vulnérable (high ou plus). |

### Vulnérabilités connues (non bloquantes)

État au 13 décembre 2026, après `npm audit fix` : 4 vulnérabilités **high** restent sans correctif compatible avec Expo SDK 57.

- `decode-uri-component` / `query-string` / `expo-router` : DoS sur une URL malformée (deep link). Le correctif demande `expo-router` 58, donc le passage au **SDK 58**. Un override est impossible : `decode-uri-component` 0.5 est ESM-only et `query-string@7` le charge en CommonJS.
- `image-size` (via Metro) : n'est utilisé qu'au build et n'est pas embarqué dans l'app.

À traiter lors de la montée vers le SDK 58. Il faudra alors passer `audit:deps` à `--audit-level=high`.

## Commandes locales

```bash
npm run lint            # ESLint (dont sécurité et anti-couleur en dur hors src/theme/)
npm run typecheck       # tsc --noEmit
npm run test:ci         # tests unitaires et composants + couverture
npm run test:security   # tests de sécurité
npm run audit:deps      # audit des dépendances de production
npm run validate        # tout ce qui précède sauf l'audit
npm run e2e:android     # Maestro (émulateur, Metro et app installée ; voir e2e/README.md)
```
