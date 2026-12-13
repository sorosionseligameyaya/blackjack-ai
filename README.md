# BLACKJACK AI

**L'analyse avant le hasard.**  
Assistant de stratégie de base pour le blackjack, avec une interface adaptée au mobile.

## Démarrer

```bash
npm install
npm start
```

L'application démarre avec le serveur défini dans `serveur.js`.

## Vérifier les décisions

```bash
npm test
```

Les tests automatisés vérifient les recommandations de l'interface et sont aussi exécutés par GitHub Actions à chaque mise à jour de la branche v0.4 et lors d'une pull request vers `main`.

## Profil de règles de référence

- Six jeux de cartes.
- Blackjack naturel payé 3:2.
- Le croupier peut rester sur 17 souple (S17) ou tirer sur 17 souple (H17).
- Le doublement après séparation (DAS) peut être autorisé, interdit ou inconnu.
- L'abandon tardif peut être activé ou désactivé.
- Les As séparés reçoivent une seule carte chacun.
- Une main est analysée à la fois ; après une séparation, chaque main doit être saisie séparément.

Quand la règle DAS est inconnue, l'application évite de supposer qu'elle est autorisée pour les décisions de séparation qui en dépendent.

## Limites

L'application applique une stratégie de base de référence. Elle ne compte pas les cartes restantes, ne simule pas plusieurs mains simultanément et ne garantit aucun gain. Les règles de la table doivent être vérifiées avant d'utiliser une recommandation.
