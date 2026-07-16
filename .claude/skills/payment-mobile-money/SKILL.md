---
name: payment-mobile-money
description: Implémente le flux d'achat d'abonnement de l'app Mohamed Chérif via CinetPay (Orange Money, MTN Mobile Money, carte bancaire) — écran plans, initiation du paiement, confirmation par webhook serveur, activation des droits et déclenchement de la licence DRM. À utiliser pour l'abonnement, les plans, ou toute intégration de paiement.
---

# Skill : payment-mobile-money

Vendre l'abonnement qui débloque le catalogue au-delà des 10 prêches gratuits.

## Plans & écran
- **Mensuel : 10 000 GNF** · **Annuel : 100 000 GNF** (annuel **présélectionné**, badge « 2 mois offerts »).
- Moyens : **Orange Money** (`#FF7900`), **MTN Mobile Money** (`#FFCC00`), **carte bancaire** (`#17201B`).
- CTA « **Payer {montant}** » (montant formaté `100 000 GNF`, espace insécable).
- UI conforme au design system (cartes de plan radius 18, sélection bordure 1.5 px `primary` ; lignes moyens de paiement radius 16 + radio).

## Règle de sécurité fondamentale
**L'activation des droits se fait UNIQUEMENT sur confirmation serveur (webhook CinetPay signé/vérifié), jamais sur le retour applicatif.** Le retour dans l'app sert seulement à afficher un état « en cours / réussi / échoué » ; il ne débloque rien par lui-même.

## Flux
1. App → API back-end : `POST /subscriptions/checkout` avec le plan choisi. Le back-end crée la transaction CinetPay et renvoie l'URL/paramètres de paiement.
2. App : ouvre le paiement CinetPay (SDK/redirection) pour Orange Money / MTN / carte.
3. CinetPay → **webhook** → API back-end : vérifie la signature et le statut réel de la transaction.
4. Back-end : marque l'abonnement actif (durée 1 an), puis prépare l'émission des licences DRM.
5. App : après retour, **poll** l'état de l'abonnement (`GET /me/subscription`) jusqu'à confirmation, puis déclenche le renouvellement des licences (voir skill **drm-offline**) et débloque le catalogue.

## États UI (FR, sobres)
Paiement en cours · Paiement réussi (abonnement actif jusqu'au JJ mois AAAA) · Paiement échoué (réessayer) · En attente de confirmation. Jamais de message technique brut.

## Définition de terminé
- [ ] Écran plans conforme (annuel présélectionné, badge, montants formatés).
- [ ] Les 3 moyens de paiement fonctionnent via CinetPay.
- [ ] Aucun déblocage sans confirmation serveur.
- [ ] Après succès, droits activés + licences DRM renouvelées + catalogue débloqué.
- [ ] Échec/annulation gérés proprement.
