# API Mobile Mohamed Chérif — Référence Frontend (React Native)

> Contrat d'intégration destiné à l'agent/développeur **de l'application mobile** (React Native).
> Copie du `docs/API-MOBILE.md` du back-end (branche `develop`, après fusion des PR back-end #9 et #10), avec la correction de la PR back-end #12 (502 sur `otp/request`) et des notes d'implémentation côté app (encadrés **« Côté app »**).
> Décrit exactement ce que le back-end expose **aujourd'hui** pour la surface utilisateur. Généré à partir du code source (contrôleurs, DTO, `SecurityConfig`, `GlobalExceptionHandler`).
>
> 🚧 **Surface en construction — livrée par phases.** Ne câbler côté app que ce qui est listé ici.
> - **Phase 1 (exposée)** : auth téléphone/OTP, device binding, profil `/me`, catalogue (liste/détail/favoris/progression).
> - **Phase 2 (exposée)** : délivrance *gated* de la clé de contenu AES-128 + référence du manifeste de streaming.
> - **Phase 3 (exposée)** : paiement Djomy (checkout) et activation d'abonnement sur webhook vérifié.
>
> Pour la surface **back-office admin**, voir `API-FRONTEND.md` (contrat distinct, rôle `ADMIN`).

---

## 1. Aperçu

| | |
|---|---|
| **Base URL (dev)** | `http://localhost:8080` |
| **Préfixe** | tous les chemins commencent par `/api/v1` |
| **Contenu** | requêtes/réponses `application/json` ; erreurs `application/problem+json` |
| **Auth** | JWT Bearer — `Authorization: Bearer <accessToken>` sur toute la surface mobile (sauf endpoints publics ci-dessous) |
| **Rôle** | toute la surface mobile exige `ROLE_USER` (un token `ADMIN` reçoit `403`, et inversement) |
| **Swagger UI** | `http://localhost:8080/swagger-ui.html` |

**Endpoints publics (sans token)** : `POST /api/v1/auth/otp/request`, `/api/v1/auth/otp/verify`, `/api/v1/auth/refresh` ; toutes les requêtes `OPTIONS`. Tout le reste exige le Bearer USER.

---

## 2. Authentification & session

Flux **OTP téléphone → JWT** ; le compte est **créé automatiquement au premier code validé** (pas d'inscription).

```
POST /api/v1/auth/otp/request   { phone }
        │  (si le numéro est valide : un code à 4 chiffres est généré et livré)
        ▼  200 (le compte est créé au premier code validé — voir plus bas)
POST /api/v1/auth/otp/verify    { phone, code, deviceId?, deviceLabel?, platform? }
        │  401 code:"invalid-code"     → code faux, expiré, ou tentatives épuisées
        │  403 code:"account-blocked"  → compte suspendu
        ▼  200 { tokens: { accessToken, refreshToken, tokenType:"Bearer", expiresIn:900 }, deviceId }
   → stocker les deux tokens (keystore sécurisé) + le deviceId ; envoyer Authorization: Bearer <accessToken>
        │  (access expire au bout de 15 min → 401)
        ▼
POST /api/v1/auth/refresh       { refreshToken }
        ▼  200 { accessToken, refreshToken, ... }   (rotation : l'ancien refresh est invalidé)
```

Détails :
- **`phone`** : format international, ex. `+224620000001` (validation `\+\d{7,15}`). Les espaces sont ignorés côté serveur.
- **`code`** : exactement 4 chiffres (`\d{4}`), TTL **5 min**, max **5** tentatives de `verify`. Code faux, expiré ou tentatives épuisées → **`401 invalid-code`** (distinct de `unauthorized`) : rester sur l'écran de saisie et proposer un renvoi, plutôt que de repartir de l'écran du numéro.
- **`deviceId`** *(recommandé)* : identifiant d'appareil **stable généré par l'app** (UUID). S'il est fourni et déjà connu du compte, la connexion **réutilise** cet appareil (pas de nouvel enregistrement). Sinon un appareil est créé. La réponse renvoie toujours le `deviceId` lié — **le conserver** (nécessaire à la délivrance de clé en Phase 2).
- **Max 3 appareils actifs par compte.** Au-delà (nouvel appareil), `verify` renvoie **`409`** avec `code: "device-limit-reached"` → l'app doit proposer de révoquer un appareil (`DELETE /me/devices/{id}`) puis réessayer.
- **Refresh** : rotation, usage unique — toujours remplacer la valeur stockée après `verify`/`refresh`. **TTL 30 jours**, glissant : chaque rotation repart pour 30 jours, un utilisateur actif ne resaisit donc jamais d'OTP.
- **Le refresh reste dans le corps de la réponse** sur cette surface, à conserver dans le keystore sécurisé. Le back-office web, lui, est passé à un cookie `HttpOnly` avec un TTL de 12 h — **cela ne concerne pas l'app** : React Native n'a pas de cookies exploitables, et rien ne change ici.
- **Logout** : `POST /api/v1/auth/logout { refreshToken }` — **nécessite le Bearer**. Invalide le refresh **seulement s'il appartient au compte du Bearer** (un refresh d'un autre compte est ignoré). Toujours `200`, idempotent : la réponse ne révèle rien du jeton.
- **`otp/request` reste neutre**, et ce n'est pas un oubli : le compte est **créé au premier code validé**, il n'existe donc pas de « numéro inconnu » à révéler. Tout numéro bien formé reçoit un code — passer à l'écran « saisir le code » dans tous les cas. Les seuls échecs possibles sont `400 validation` (format), `429 rate-limited` et `502 external-dependency` (SMS indisponible).
- **Compte suspendu** : un compte passé `BLOCKED` par le back-office reçoit **`403 account-blocked`** sur `verify` et sur `refresh`. Afficher un écran dédié (contacter le support) plutôt que de reboucler sur la connexion.
- **Rate-limit** : 5 demandes d'OTP / 15 min par numéro → `429 rate-limited`.

> **Canal de livraison de l'OTP** : **SMS via Nimba SMS** (`app.otp.provider=nimba`), en production et en dev si les identifiants Nimba sont fournis (SMS réels). Le SMS vient de l'expéditeur `MohamedCherif` et contient un code de **4 chiffres** (configurable jusqu'à 6), valable **5 min**, **5 essais**. Sans identifiants Nimba en dev, `otp/request` échoue : aucun code n'est jamais écrit dans les logs.
>
> **Erreur `502 external-dependency`** sur `otp/request` ou `otp/verify` : le service SMS est indisponible — ce n'est **pas** un code faux. Proposer de réessayer, ne pas effacer la saisie.

> **Côté app** (`src/services/auth/session.ts`, écrans `(auth)/connexion` et `(auth)/otp`) :
> - Saisie du code fixée à **4 chiffres** (le serveur en accepte 4 à 6, l'écran reste à 4).
> - `otp/request` : en cas de succès, toujours passer à la saisie du code. Seuls `validation`, `rate-limited`, `external-dependency` et l'absence de réseau maintiennent l'utilisateur sur l'écran du numéro, avec un message traduit.
> - `otp/verify` : `invalid-code` → la saisie est vidée et « Renvoyer le code » est proposé immédiatement ; `external-dependency` ou absence de réseau → message, **saisie conservée**.
> - `deviceId` : UUID généré une fois par installation, stocké dans le keystore, envoyé à `verify` puis remplacé par celui renvoyé par le serveur.
> - **Logout** : `POST /auth/logout` avec le Bearer et le refresh **de l'appareil courant**, puis purge locale (jetons + clés de contenu en cache) **quel que soit le résultat**, y compris hors ligne. Le `deviceId` est conservé.

---

## 3. Conventions

### Pagination
Listes paginées : `?page=0&size=20&sort=recordedOn,desc` (paramètres Spring `Pageable`). Défaut catalogue : `size=20`, tri `recordedOn,desc`. **Réponse enveloppée** `PageResponse<T>` :

```json
{ "content": [ /* T[] */ ], "page": 0, "size": 20, "totalElements": 137, "totalPages": 7 }
```

### Formats
- **Montants** : entiers en **GNF** (jamais de décimales) — formatage côté app.
- **Dates/heures** : ISO-8601 UTC (`Instant`). Jours : `recordedOn` → `2026-07-18`.
- **IDs** : UUID (string). **Enums** : sérialisés par leur **nom** (`FREE`, `PREMIUM`…).
- Réponse message simple : `{ "message": "…" }`.

---

## 4. Gestion d'erreurs (RFC 7807)

Toutes les erreurs sont `application/problem+json` avec une propriété **`code`** stable :

```json
{ "type": "...", "title": "...", "status": 409, "detail": "...", "code": "device-limit-reached", "timestamp": "..." }
```

- **Se fier à `code`** (stable, technique) pour mapper vers un message d'UI via `i18n/` — **jamais** à `detail`.
- ⚠️ `detail` contient du texte technique/FR (écart connu) : ne pas l'afficher tel quel.

| `code` | HTTP | Signification |
|---|---|---|
| `validation` | 400 | Corps/paramètres invalides (`errors: string[]`) |
| `malformed` | 400 | Corps JSON illisible |
| `invalid-code` | 401 | **Code OTP** faux, expiré, ou tentatives épuisées (5 max) → redemander un code |
| `unauthorized` | 401 | Access token absent/expiré, refresh invalide |
| `forbidden` | 403 | Authentifié mais mauvais rôle |
| `subscription-required` | 403 | Contenu premium sans abonnement actif (clé refusée) |
| `account-blocked` | 403 | Compte suspendu par le back-office (sur `verify` et `refresh`) |
| `device-revoked` | 403 | Appareil révoqué (clé refusée) |
| `webhook-signature-invalid` | 403 | Signature du webhook Djomy absente/invalide (serveur↔serveur) |
| `not-found` | 404 | Ressource introuvable (prêche non publié, appareil non lié au compte) |
| `device-limit-reached` | 409 | Max 3 appareils actifs atteint → révoquer un appareil |
| `conflict` | 409 | Autre conflit d'état |
| `unprocessable` | 422 | Règle métier non satisfaite (ex. média/clé pas encore prêt) |
| `rate-limited` | 429 | Trop de demandes d'OTP |
| `external-dependency` | 502 | Service externe indisponible (SMS d'OTP, paiement) — réessayer plus tard |
| `internal` | 500 | Erreur serveur |

**Sur `401` avec access expiré** : tenter `POST /api/v1/auth/refresh` puis rejouer ; si le refresh échoue → retour à l'écran de connexion.

---

## 5. Référence des endpoints (Phase 1)

> Tous préfixés par `/api/v1`. Tous exigent le Bearer USER sauf les endpoints d'auth publics.

### 5.1 Auth — `/auth`
| Méthode | Chemin | Corps | Réponse |
|---|---|---|---|
| POST | `/auth/otp/request` | `{ phone }` | `MessageResponse` (neutre) — 200 |
| POST | `/auth/otp/verify` | `{ phone, code, deviceId?, deviceLabel?, platform? }` | `OtpVerifyResponse` — 200 |
| POST | `/auth/refresh` | `{ refreshToken }` | `TokenResponse` (rotation) — 200 |
| POST | `/auth/logout` 🔒 | `{ refreshToken }` | `MessageResponse` — 200 |

### 5.2 Profil & appareils — `/me`
| Méthode | Chemin | Réponse |
|---|---|---|
| GET | `/me` 🔒 | `MeResponse` — 200 |
| GET | `/me/devices` 🔒 | `DeviceInfo[]` — 200 |
| DELETE | `/me/devices/{deviceId}` 🔒 | **204** (coupe aussi les délivrances de clé de cet appareil) |
| POST | `/me/devices/{deviceId}/push-token` 🔒 | Corps `{ token, platform? }` — **204**. Enregistre (ou réassigne, si le jeton réapparaît sur un autre appareil) le jeton FCM de l'appareil. |
| DELETE | `/me/devices/{deviceId}/push-token` 🔒 | **204**, idempotent. Désenregistre le(s) jeton(s) push de l'appareil. |

### 5.3 Catalogue — `/prayers`
| Méthode | Chemin | Params / Corps | Réponse |
|---|---|---|---|
| GET | `/prayers` 🔒 | `q?`, `filter?` (`all`\|`favorites`), + pagination | `PageResponse<CatalogItem>` — 200 |
| GET | `/prayers/{id}` 🔒 | — | `CatalogDetail` — 200 (**404** si non publié) |
| PUT | `/prayers/{id}/favorite` 🔒 | — | **204** |
| DELETE | `/prayers/{id}/favorite` 🔒 | — | **204** |
| PUT | `/prayers/{id}/progress` 🔒 | `{ positionSec, listenedSec }` | **204** |

Remarques :
- Le catalogue **ne renvoie que les prêches `PUBLISHED`**.
- **`entitled`** (booléen, calculé serveur) : droit de lecture du compte courant. `FREE` → toujours `true` ; `PREMIUM` → `true` si abonnement actif non expiré. **Source de vérité serveur** — l'app applique, ne décide pas.
- **La clé de contenu et l'URL de streaming ne sont PAS dans le détail** : elles sont délivrées par des endpoints dédiés (§5.4), après vérification du droit.
- `filter=downloaded` (téléchargements hors-ligne) est un concept **client** : le serveur ne le suit pas ; filtrer localement.

### 5.4 Lecture protégée — `/prayers/{id}` (Voie B — HLS AES-128)
| Méthode | Chemin | Params | Réponse |
|---|---|---|---|
| GET | `/prayers/{id}/key` 🔒 | `deviceId` (UUID, **requis**) | `ContentKeyResponse` — 200 |
| GET | `/prayers/{id}/stream` 🔒 | — | `StreamResponse` — 200 |

**Délivrance de la clé** (`/key`) — le serveur est l'autorité des droits :
- Exige un `deviceId` **actif et lié au compte courant** (celui renvoyé par `verify`). Appareil inconnu/étranger → **404** ; appareil révoqué → **403 `device-revoked`**.
- Vérifie le droit (`FREE`, ou `PREMIUM` avec abonnement actif). Sans droit → **403 `subscription-required`**. Jamais de déblocage sans confirmation serveur.
- Clé absente (contenu pas encore prêt) → **422**.
- En cas de succès, trace la délivrance (revalidation en ligne) et renvoie :
  - `key` : clé **AES-128 en base64** — à mettre en cache **chiffrée par une clé liée à l'appareil** (Keystore/Keychain), jamais en clair, **jamais loggée**.
  - `revalidateBy` : `null` si gratuit (illimité) ; sinon échéance avant laquelle l'app doit **revalider en ligne**. Abonnement expiré ⇒ la clé n'est **pas re-délivrée** (lecture bloquée). Ne pas se fier à l'horloge locale.

**Streaming** (`/stream`) : renvoie la référence du manifeste HLS (`manifestUrl`) et le `keyId` attendu. Le média chiffré est servi par le stockage objet (impl locale au lancement). Récupérer la clé séparément via `/key`.

**Manifeste et clé côté lecteur** : le manifeste déclare le chiffrement par
`#EXT-X-KEY:METHOD=AES-128,URI="mckey://{prayerId}/{keyId}"` (pas d'attribut `IV` : IV = numéro de séquence du segment, règle HLS par défaut). Le schéma `mckey://` n'est **pas** une URL téléchargeable : l'app l'intercepte (chargeur de clé personnalisé du lecteur) et fournit les 16 octets de la clé obtenue par `/key`, décodée du base64. Si le `keyId` de l'URI diffère de celui de la clé en cache, la clé a été tournée par un ré-encodage : redemander `/key`. Les segments (`segment_0000.ts`…) sont référencés par chemin relatif, stockés à côté du manifeste.

> ⚠️ **Limite connue (suivi back-end B-10b)** : avec le stockage S3, l'URL signée ne couvre que le manifeste, pas les segments. Ni le streaming ni le hors-ligne via S3 ne fonctionnent de bout en bout tant que ce suivi n'est pas traité.

> **Côté app** (`src/services/content/`) :
> - `keyUri.ts` : analyse stricte de `mckey://{prayerId}/{keyId}`.
> - `contentKey.ts` → `resolveContentKey(uri)` : point d'entrée du futur chargeur de clé natif. En ligne, la clé est **toujours redemandée** (revalidation) et doit porter le `keyId` du manifeste. `403`/`404` effacent la clé en cache et bloquent la lecture. **Hors ligne uniquement**, la clé en cache est utilisée si son `keyId` correspond.
> - `keyCache.ts` : cache via expo-secure-store (chiffrement par une clé Keystore/Keychain liée à l'appareil, `THIS_DEVICE_ONLY`). La clé n'est jamais loggée.
> - **Non branché** : l'interception de `mckey://` par le lecteur exige un module natif (voir « Points ouverts côté app »).

### 5.5 Paiement & abonnement — `/payments`, `/subscriptions`
| Méthode | Chemin | Params / Corps | Réponse |
|---|---|---|---|
| POST | `/payments/checkout` 🔒 | `{ planCode, method }` | `CheckoutResponse` — 200 |
| GET | `/payments` 🔒 | pagination | `PageResponse<PaymentHistoryItem>` — 200 |
| GET | `/subscriptions/me` 🔒 | — | `SubscriptionInfo` — 200 (**404** si aucun abonnement) |

Parcours de paiement :
1. `POST /payments/checkout` avec `planCode` (`MONTHLY`/`ANNUAL`) et `method` (`ORANGE_MONEY`\|`MTN_MOMO`\|`YMONEY`\|`CARD`). Le **montant vient du plan** (défini serveur). Réponse : une transaction **`PENDING`** + `checkoutUrl` Djomy → rediriger l'utilisateur vers ce paiement. **L'abonnement n'est PAS actif à ce stade.**
2. L'activation se fait **côté serveur, sur webhook Djomy vérifié** (signature + revérification du statut) — **jamais sur le retour applicatif**. L'app ne reçoit pas le webhook.
3. Après le paiement, l'app **sonde** `GET /subscriptions/me` (ou `GET /me`) pour détecter l'activation, puis re-demande la clé (`/key`) — la lecture premium se débloque sans re-télécharger le contenu.

> Le plan `plan inconnu` → **422**. L'endpoint webhook (`POST /payments/webhook`) est **serveur↔serveur** (Djomy → back-end), public et protégé par signature HMAC ; il ne concerne pas l'app.

---

## 6. Enums (valeurs exactes, sérialisées par nom)

| Enum | Valeurs |
|---|---|
| `PrayerAccess` | `FREE`, `PREMIUM` |
| `UserStatus` | `ACTIVE`, `BLOCKED` |
| `SubscriptionStatus` | `ACTIVE`, `EXPIRED` |
| `PaymentMethod` | `ORANGE_MONEY`, `MTN_MOMO`, `YMONEY`, `CARD` |
| `PaymentStatus` | `PENDING`, `SUCCESS`, `FAILED` |

⚠️ `planCode` = String libre (valeurs usuelles `MONTHLY`, `ANNUAL`) ; `platform` = String libre (`"iOS"`, `"Android"`).

---

## 7. Types TypeScript (Phase 1)

```ts
// ─── Enums ───────────────────────────────────────────────────────────────
export type PrayerAccess = 'FREE' | 'PREMIUM';
export type UserStatus = 'ACTIVE' | 'BLOCKED';
export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED';
export type PaymentMethod = 'ORANGE_MONEY' | 'MTN_MOMO' | 'YMONEY' | 'CARD';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

// ─── Enveloppes ──────────────────────────────────────────────────────────
export interface PageResponse<T> {
  content: T[]; page: number; size: number; totalElements: number; totalPages: number;
}
export interface MessageResponse { message: string; }
export interface ProblemDetail {
  type: string; title: string; status: number;
  detail: string;    // technique/FR — ne pas afficher tel quel
  code: string;      // clé stable pour l'i18n
  timestamp?: string; errors?: string[];
}

// ─── Auth ────────────────────────────────────────────────────────────────
export interface OtpRequestRequest { phone: string; }                       // +224...
export interface OtpVerifyRequest {
  phone: string; code: string;        // code = 4 chiffres (4 à 6 acceptés)
  deviceId?: string;                  // UUID stable généré par l'app (recommandé)
  deviceLabel?: string; platform?: string;
}
export interface TokenResponse {
  accessToken: string; refreshToken: string; tokenType: 'Bearer'; expiresIn: number; // secondes (900)
}
export interface OtpVerifyResponse { tokens: TokenResponse; deviceId: string; }
export interface RefreshRequest { refreshToken: string; }

// ─── Profil & appareils ──────────────────────────────────────────────────
export interface SubscriptionInfo {
  planCode: string; status: SubscriptionStatus; startedAt: string; expiresAt: string;
}
export interface DeviceInfo {
  deviceId: string; label: string | null; platform: string | null; lastSeenAt: string | null; revoked: boolean;
}
export interface MeResponse {
  id: string; phone: string; displayName: string | null; status: UserStatus;
  registeredAt: string; subscription: SubscriptionInfo | null; deviceCount: number;
}
export interface RegisterPushTokenRequest { token: string; platform?: string; }

// ─── Catalogue ───────────────────────────────────────────────────────────
export interface CatalogItem {
  id: string; title: string; theme: string | null; recordedOn: string | null;
  durationSec: number; access: PrayerAccess; coverUrl: string | null;
  playCount: number; favorite: boolean; entitled: boolean;
}
export interface CatalogDetail {
  id: string; title: string; theme: string | null; recordedOn: string | null;
  durationSec: number; language: string | null; description: string | null;
  coverUrl: string | null; access: PrayerAccess; publishedAt: string | null;
  playCount: number; favorite: boolean; entitled: boolean; positionSec: number;
}
export interface ProgressRequest { positionSec: number; listenedSec: number; }

// ─── Lecture protégée (Phase 2) ──────────────────────────────────────────
export interface ContentKeyResponse {
  keyId: string;
  key: string;                 // clé AES-128 base64 — cacher chiffrée, jamais en clair/loggée
  revalidateBy?: string;       // absent si gratuit ; sinon échéance de revalidation en ligne
}
export interface StreamResponse {
  manifestUrl: string;         // référence du manifeste HLS
  keyId: string;
  encrypted: boolean;
}

// ─── Paiement & abonnement (Phase 3) ─────────────────────────────────────
export interface CheckoutRequest { planCode: string; method: PaymentMethod; }   // planCode: MONTHLY | ANNUAL
export interface CheckoutResponse {
  reference: string; planCode: string; amountGnf: number;
  method: PaymentMethod; status: PaymentStatus; checkoutUrl: string;            // status = PENDING à ce stade
}
export interface PaymentHistoryItem {
  date: string; plan: string; method: PaymentMethod;
  amountGnf: number; status: PaymentStatus; reference: string;
}
```

---

## 8. Points d'attention
- **`otp/request` neutre par nature** (compte créé à la volée) : enchaîner vers la saisie du code.
- **Distinguer les 401** : `invalid-code` = mauvais code, rester sur l'écran ; `unauthorized` = session perdue, retour à la connexion.
- **Conserver le `deviceId`** renvoyé par `verify` : requis pour la délivrance de clé (Phase 2).
- **`expiresIn` en secondes** (900), pas un timestamp.
- **Refresh usage unique + rotation** : remplacer le refresh stocké après chaque `verify`/`refresh`.
- **Ne jamais afficher `detail`** : mapper l'UI sur `code`.
- **`entitled` et les droits viennent du serveur** — ne jamais décider un déblocage côté app.
- Stocker tokens et `deviceId` dans le **keystore sécurisé** (jamais en clair).
- **Paiement** : ne jamais considérer l'abonnement actif sur le retour du checkout ; attendre la confirmation serveur (sonder `/subscriptions/me`).
- **Codes d'erreur → FR** : la table de traduction vit dans `src/i18n/errors.ts` (`messageErreur(code)`), avec un message générique pour tout code inconnu. `external-dependency` → « Service momentanément indisponible, réessayez. »

### Points ouverts côté app (lecture protégée)
- **Interception de `mckey://`** : ni `react-native-video` ni `react-native-track-player` n'exposent de chargeur de clé personnalisé. Voie retenue, confirmée par le back-end : un module natif, avec `AVAssetResourceLoaderDelegate` sur iOS et un `DataSource` Media3 sur Android, intégré via Expo config plugin / dev client. Le contrat ne change pas.
- **Lecteur unique** : choix côté app entre track-player et react-native-video, car le service audio doit rester unique (arrière-plan, écran verrouillé).
- **Clé transitant par JS** : à terme, la récupération et le cache de la clé passent côté natif (choix côté app).
- **`revalidateBy` hors ligne** : **décision produit en attente** (remontée à l'utilisateur par la session back-end). La valeur est stockée, mais aucune règle n'est appliquée pour l'instant ; ne rien figer avant cette décision.
- **B-10b** : voir la limite S3 au §5.4.

---

> Généré à partir du code source. Source de vérité en direct : `http://localhost:8080/v3/api-docs`. Les trois phases de la surface mobile (auth/catalogue, clé de contenu, paiement) sont exposées.
