# API Mobile Mohamed Chérif — Référence Frontend (React Native)

> Contrat d'intégration destiné à l'agent/développeur **de l'application mobile** (React Native).
> Décrit exactement ce que le back-end expose **aujourd'hui** pour la surface utilisateur. Généré à partir du code source (contrôleurs, DTO, `SecurityConfig`, `GlobalExceptionHandler`).
>
> 🚧 **Surface en construction — livrée par phases.** Ne câbler côté app que ce qui est listé ici.
>
> - **Phase 1 (exposée)** : auth téléphone/OTP, device binding, profil `/me`, catalogue (liste/détail/favoris/progression).
> - **Phase 2 (à venir)** : délivrance _gated_ de la clé de contenu AES-128 + manifeste de streaming.
> - **Phase 3 (à venir)** : paiement Djomy (checkout + webhook) et activation d'abonnement.
>
> Pour la surface **back-office admin**, voir `API-FRONTEND.md` (contrat distinct, rôle `ADMIN`).

---

## 1. Aperçu

|                    |                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| **Base URL (dev)** | `http://localhost:8080`                                                                                            |
| **Préfixe**        | tous les chemins commencent par `/api/v1`                                                                          |
| **Contenu**        | requêtes/réponses `application/json` ; erreurs `application/problem+json`                                          |
| **Auth**           | JWT Bearer — `Authorization: Bearer <accessToken>` sur toute la surface mobile (sauf endpoints publics ci-dessous) |
| **Rôle**           | toute la surface mobile exige `ROLE_USER` (un token `ADMIN` reçoit `403`, et inversement)                          |
| **Swagger UI**     | `http://localhost:8080/swagger-ui.html`                                                                            |

**Endpoints publics (sans token)** : `POST /api/v1/auth/otp/request`, `/api/v1/auth/otp/verify`, `/api/v1/auth/refresh` ; toutes les requêtes `OPTIONS`. Tout le reste exige le Bearer USER.

---

## 2. Authentification & session

Flux **OTP téléphone → JWT** ; le compte est **créé automatiquement au premier code validé** (pas d'inscription).

```
POST /api/v1/auth/otp/request   { phone }
        │  (si le numéro est valide : un code à 4 chiffres est généré et livré)
        ▼  200 neutre (n'indique jamais si le compte existe)
POST /api/v1/auth/otp/verify    { phone, code, deviceId?, deviceLabel?, platform? }
        ▼  200 { tokens: { accessToken, refreshToken, tokenType:"Bearer", expiresIn:900 }, deviceId }
   → stocker les deux tokens (keystore sécurisé) + le deviceId ; envoyer Authorization: Bearer <accessToken>
        │  (access expire au bout de 15 min → 401)
        ▼
POST /api/v1/auth/refresh       { refreshToken }
        ▼  200 { accessToken, refreshToken, ... }   (rotation : l'ancien refresh est invalidé)
```

Détails :

- **`phone`** : format international, ex. `+224620000001` (validation `\+\d{7,15}`). Les espaces sont ignorés côté serveur.
- **`code`** : exactement 4 chiffres (`\d{4}`), TTL **5 min**, max **5** tentatives de `verify`, puis 401 (code invalidé).
- **`deviceId`** _(recommandé)_ : identifiant d'appareil **stable généré par l'app** (UUID). S'il est fourni et déjà connu du compte, la connexion **réutilise** cet appareil (pas de nouvel enregistrement). Sinon un appareil est créé. La réponse renvoie toujours le `deviceId` lié — **le conserver** (nécessaire à la délivrance de clé en Phase 2).
- **Max 3 appareils actifs par compte.** Au-delà (nouvel appareil), `verify` renvoie **`409`** avec `code: "device-limit-reached"` → l'app doit proposer de révoquer un appareil (`DELETE /me/devices/{id}`) puis réessayer.
- **Refresh** : rotation, usage unique — toujours remplacer la valeur stockée après `verify`/`refresh`.
- **Logout** : `POST /api/v1/auth/logout { refreshToken }` — **nécessite le Bearer**. Invalide le refresh. Idempotent.
- **Réponse neutre** : `otp/request` renvoie toujours 200 (message générique) — passer à l'écran « saisir le code » dans tous les cas.
- **Rate-limit** : 5 demandes d'OTP / 15 min par numéro → `429 rate-limited`.

> **Canal de livraison de l'OTP** : en build actuel, le code est seulement _journalisé_ côté serveur (pas de SMS réel). En dev/docker (`app.security.expose-codes-in-logs=true`), récupérer le code dans les logs : `docker logs mcherif-api | grep "\[DEV\] OTP"`. Un vrai canal SMS sera branché avant la mise en production.

---

## 3. Conventions

### Pagination

Listes paginées : `?page=0&size=20&sort=recordedOn,desc` (paramètres Spring `Pageable`). Défaut catalogue : `size=20`, tri `recordedOn,desc`. **Réponse enveloppée** `PageResponse<T>` :

```json
{
  "content": [
    /* T[] */
  ],
  "page": 0,
  "size": 20,
  "totalElements": 137,
  "totalPages": 7
}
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
{
  "type": "...",
  "title": "...",
  "status": 409,
  "detail": "...",
  "code": "device-limit-reached",
  "timestamp": "..."
}
```

- **Se fier à `code`** (stable, technique) pour mapper vers un message d'UI via `i18n/` — **jamais** à `detail`.
- ⚠️ `detail` contient du texte technique/FR (écart connu) : ne pas l'afficher tel quel.

| `code`                 | HTTP | Signification                                         |
| ---------------------- | ---- | ----------------------------------------------------- |
| `validation`           | 400  | Corps/paramètres invalides (`errors: string[]`)       |
| `malformed`            | 400  | Corps JSON illisible                                  |
| `unauthorized`         | 401  | Auth requise / token, OTP ou refresh invalide/expiré  |
| `forbidden`            | 403  | Authentifié mais mauvais rôle                         |
| `not-found`            | 404  | Ressource introuvable (ou prêche non publié)          |
| `device-limit-reached` | 409  | Max 3 appareils actifs atteint → révoquer un appareil |
| `conflict`             | 409  | Autre conflit d'état                                  |
| `rate-limited`         | 429  | Trop de demandes d'OTP                                |
| `internal`             | 500  | Erreur serveur                                        |

**Sur `401` avec access expiré** : tenter `POST /api/v1/auth/refresh` puis rejouer ; si le refresh échoue → retour à l'écran de connexion.

---

## 5. Référence des endpoints (Phase 1)

> Tous préfixés par `/api/v1`. Tous exigent le Bearer USER sauf les endpoints d'auth publics.

### 5.1 Auth — `/auth`

| Méthode | Chemin              | Corps                                                 | Réponse                          |
| ------- | ------------------- | ----------------------------------------------------- | -------------------------------- |
| POST    | `/auth/otp/request` | `{ phone }`                                           | `MessageResponse` (neutre) — 200 |
| POST    | `/auth/otp/verify`  | `{ phone, code, deviceId?, deviceLabel?, platform? }` | `OtpVerifyResponse` — 200        |
| POST    | `/auth/refresh`     | `{ refreshToken }`                                    | `TokenResponse` (rotation) — 200 |
| POST    | `/auth/logout` 🔒   | `{ refreshToken }`                                    | `MessageResponse` — 200          |

### 5.2 Profil & appareils — `/me`

| Méthode | Chemin                      | Réponse                                                      |
| ------- | --------------------------- | ------------------------------------------------------------ |
| GET     | `/me` 🔒                    | `MeResponse` — 200                                           |
| GET     | `/me/devices` 🔒            | `DeviceInfo[]` — 200                                         |
| DELETE  | `/me/devices/{deviceId}` 🔒 | **204** (coupe aussi les délivrances de clé de cet appareil) |

### 5.3 Catalogue — `/prayers`

| Méthode | Chemin                      | Params / Corps                                     | Réponse                                       |
| ------- | --------------------------- | -------------------------------------------------- | --------------------------------------------- |
| GET     | `/prayers` 🔒               | `q?`, `filter?` (`all`\|`favorites`), + pagination | `PageResponse<CatalogItem>` — 200             |
| GET     | `/prayers/{id}` 🔒          | —                                                  | `CatalogDetail` — 200 (**404** si non publié) |
| PUT     | `/prayers/{id}/favorite` 🔒 | —                                                  | **204**                                       |
| DELETE  | `/prayers/{id}/favorite` 🔒 | —                                                  | **204**                                       |
| PUT     | `/prayers/{id}/progress` 🔒 | `{ positionSec, listenedSec }`                     | **204**                                       |

Remarques :

- Le catalogue **ne renvoie que les prêches `PUBLISHED`**.
- **`entitled`** (booléen, calculé serveur) : droit de lecture du compte courant. `FREE` → toujours `true` ; `PREMIUM` → `true` si abonnement actif non expiré. **Source de vérité serveur** — l'app applique, ne décide pas.
- **La clé de contenu et l'URL de streaming ne sont PAS dans le détail** : elles seront délivrées par des endpoints dédiés (Phase 2), après vérification du droit.
- `filter=downloaded` (téléchargements hors-ligne) est un concept **client** : le serveur ne le suit pas ; filtrer localement.

---

## 6. Enums (valeurs exactes, sérialisées par nom)

| Enum                 | Valeurs             |
| -------------------- | ------------------- |
| `PrayerAccess`       | `FREE`, `PREMIUM`   |
| `UserStatus`         | `ACTIVE`, `BLOCKED` |
| `SubscriptionStatus` | `ACTIVE`, `EXPIRED` |

⚠️ `planCode` = String libre (valeurs usuelles `MONTHLY`, `ANNUAL`) ; `platform` = String libre (`"iOS"`, `"Android"`).

---

## 7. Types TypeScript (Phase 1)

```ts
// ─── Enums ───────────────────────────────────────────────────────────────
export type PrayerAccess = "FREE" | "PREMIUM";
export type UserStatus = "ACTIVE" | "BLOCKED";
export type SubscriptionStatus = "ACTIVE" | "EXPIRED";

// ─── Enveloppes ──────────────────────────────────────────────────────────
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export interface MessageResponse {
  message: string;
}
export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail: string; // technique/FR — ne pas afficher tel quel
  code: string; // clé stable pour l'i18n
  timestamp?: string;
  errors?: string[];
}

// ─── Auth ────────────────────────────────────────────────────────────────
export interface OtpRequestRequest {
  phone: string;
} // +224...
export interface OtpVerifyRequest {
  phone: string;
  code: string; // code = 4 chiffres
  deviceId?: string; // UUID stable généré par l'app (recommandé)
  deviceLabel?: string;
  platform?: string;
}
export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number; // secondes (900)
}
export interface OtpVerifyResponse {
  tokens: TokenResponse;
  deviceId: string;
}
export interface RefreshRequest {
  refreshToken: string;
}

// ─── Profil & appareils ──────────────────────────────────────────────────
export interface SubscriptionInfo {
  planCode: string;
  status: SubscriptionStatus;
  startedAt: string;
  expiresAt: string;
}
export interface DeviceInfo {
  deviceId: string;
  label: string | null;
  platform: string | null;
  lastSeenAt: string | null;
  revoked: boolean;
}
export interface MeResponse {
  id: string;
  phone: string;
  displayName: string | null;
  status: UserStatus;
  registeredAt: string;
  subscription: SubscriptionInfo | null;
  deviceCount: number;
}

// ─── Catalogue ───────────────────────────────────────────────────────────
export interface CatalogItem {
  id: string;
  title: string;
  theme: string | null;
  recordedOn: string | null;
  durationSec: number;
  access: PrayerAccess;
  coverUrl: string | null;
  playCount: number;
  favorite: boolean;
  entitled: boolean;
}
export interface CatalogDetail {
  id: string;
  title: string;
  theme: string | null;
  recordedOn: string | null;
  durationSec: number;
  language: string | null;
  description: string | null;
  coverUrl: string | null;
  access: PrayerAccess;
  publishedAt: string | null;
  playCount: number;
  favorite: boolean;
  entitled: boolean;
  positionSec: number;
}
export interface ProgressRequest {
  positionSec: number;
  listenedSec: number;
}
```

---

## 8. Points d'attention

- **Réponse neutre** sur `otp/request` : enchaîner l'UI sans se fier au status.
- **Conserver le `deviceId`** renvoyé par `verify` : requis pour la délivrance de clé (Phase 2).
- **`expiresIn` en secondes** (900), pas un timestamp.
- **Refresh usage unique + rotation** : remplacer le refresh stocké après chaque `verify`/`refresh`.
- **Ne jamais afficher `detail`** : mapper l'UI sur `code`.
- **`entitled` et les droits viennent du serveur** — ne jamais décider un déblocage côté app.
- Stocker tokens et `deviceId` dans le **keystore sécurisé** (jamais en clair).

---

> Généré à partir du code source. Source de vérité en direct : `http://localhost:8080/v3/api-docs`. Ce document évoluera à chaque phase (2 : clé de contenu ; 3 : paiement).
