---
name: payment-mobile-money
description: Implémente le flux d'achat d'abonnement de l'app Mohamed Chérif via Djomy (Orange Money, MTN Mobile Money, Y Money, carte bancaire) — écran plans, initiation du paiement, confirmation par webhook serveur, activation des droits et réautorisation de la clé de contenu. À utiliser pour l'abonnement, les plans, ou toute intégration de paiement.
---

# Skill : payment-mobile-money (Djomy)

Vendre l'abonnement qui débloque le catalogue au-delà des 10 prêches gratuits.

## Plans & écran

- **Mensuel : 10 000 GNF** · **Annuel : 100 000 GNF** (annuel **présélectionné**, badge « 2 mois offerts »).
- Moyens Djomy : **Orange Money** (`#FF7900`), **MTN Mobile Money** (`#FFCC00`), **Y Money**, **carte bancaire** (`#17201B`).
- CTA « **Payer {montant}** » (montant formaté `100 000 GNF`, espace insécable).
- UI conforme au design system (cartes de plan radius 18, sélection bordure 1.5 px `primary` ; lignes moyens de paiement radius 16 + radio).

## Règle de sécurité fondamentale

**L'activation des droits se fait UNIQUEMENT sur confirmation serveur (webhook Djomy vérifié : signature `v1:<hex>` + `verify_payment`), jamais sur le retour applicatif.** Le retour dans l'app sert seulement à afficher un état « en cours / réussi / échoué » ; il ne débloque rien par lui-même.

## Flux

1. App → API back-end : `POST /subscriptions/checkout` avec le plan et le moyen choisis. Le back-end crée la transaction Djomy et renvoie les paramètres/URL de paiement.
2. App : ouvre le paiement Djomy (redirection / page hébergée) pour Orange Money / MTN / Y Money / carte.
3. Djomy → **webhook** → API back-end : vérifie la signature et le statut réel (`verify_payment`).
4. Back-end : marque l'abonnement actif (durée du plan), puis **réautorise les clés de contenu**.
5. App : après retour, **poll** l'état (`GET /me/subscription` ou `GET /payments/{transactionId}/status`) jusqu'à confirmation, puis rafraîchit ses accès (voir skill **secure-playback**) et débloque le catalogue.

## États UI (FR, sobres)

Paiement en cours · Paiement réussi (abonnement actif jusqu'au JJ mois AAAA) · Paiement échoué (réessayer) · En attente de confirmation. Jamais de message technique brut.

## Définition de terminé

- [ ] Écran plans conforme (annuel présélectionné, badge, montants formatés).
- [ ] Les moyens Djomy (Orange Money, MTN MoMo, Y Money, carte) fonctionnent.
- [ ] Aucun déblocage sans confirmation serveur (signature + verify_payment).
- [ ] Après succès, droits activés + clés de contenu réautorisées + catalogue débloqué.
- [ ] Échec/annulation gérés proprement.
