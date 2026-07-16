---
name: new-screen
description: Scaffolde un nouvel écran React Native conforme au projet Mohamed Chérif — enregistrement dans la navigation, structure d'écran, internationalisation FR, états vides et de chargement en squelettes, respect du design system. À utiliser quand on ajoute ou refond un écran.
---

# Skill : new-screen

Créer un écran cohérent avec l'app. Toujours combiner avec la skill **design-system**.

## Étapes
1. **Emplacement** : `src/screens/<domaine>/<NomEcran>Screen.tsx` (domaines : `auth`, `prayers`, `player`, `subscription`, `profile`).
2. **Navigation** : enregistrer l'écran dans le bon navigateur (`AuthStack` ou `AppStack`) ; typer les params avec le `ParamList` correspondant. Écran Lecture = **modale plein écran** (présentation `modal`, transition montante). Abonnement = stack dédié.
3. **Structure type** :
   - `SafeAreaView` + conteneur avec padding horizontal **24**.
   - Header maison si besoin (titre d'écran 24/800).
   - Contenu principal (liste, formulaire…).
   - **Un seul CTA** par écran, ancré en bas si présent.
4. **États obligatoires** : chargement (**squelettes gris `border` animés**, jamais de spinner plein écran), vide (message sobre FR), erreur (message + action de réessai). Jamais d'écran blanc.
5. **i18n** : toute chaîne visible via `src/i18n/` (FR). Aucun texte en dur.
6. **Données** : lecture serveur via React Query (`useQuery`) ; effets de bord via mutations. Pas d'appel `fetch` direct dans l'écran — passer par `services/api`.
7. **Accessibilité** : `accessibilityLabel` sur chaque contrôle ; cibles ≥ 44 px.

## Composants réutilisables à privilégier
`Button` (CTA primaire), `Chip` (filtres), `ListRow` (ligne de prêche), `MiniPlayer`, `TextField`, `PlanCard`, `PaymentMethodRow`, `OtpInput`. Créer le composant dans `src/components/` s'il n'existe pas, plutôt que de dupliquer du style.

## Définition de terminé
- [ ] Écran enregistré et typé dans la navigation.
- [ ] États chargement/vide/erreur gérés en squelettes.
- [ ] Toutes chaînes en i18n FR.
- [ ] Checklist **design-system** validée.
- [ ] `yarn typecheck` et `yarn lint` passent.
