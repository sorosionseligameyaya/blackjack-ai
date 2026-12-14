# BLACKJACK AI

Version 0.5.1 — suivi explicite des mains après séparation et correction du 21 après séparation des As.

**L'analyse avant le hasard.**  
Assistant de stratégie de base configuré pour **NetEnt Classic Blackjack / Classic Blackjack Touch**.

## Démarrer

```bash
npm install
npm start
```

## Vérifier les décisions

```bash
npm test
```

Les tests automatisés vérifient les recommandations et sont exécutés par GitHub Actions à chaque mise à jour de la branche de travail et lors d'une pull request vers `main`.

## Profil de règles NetEnt vérifié

- 3 emplacements de pari maximum.
- 6 paquets standard de 52 cartes.
- Cartes remélangées avant chaque manche.
- Le croupier reste sur tous les 17, y compris le 17 souple (S17).
- Blackjack naturel payé 3:2 ; les autres gains paient 1:1.
- Assurance : mise égale à la moitié de la mise initiale, paiement 2:1 si le croupier a un blackjack.
- Even Money proposé sur un blackjack naturel du joueur lorsque le croupier montre un As ; paiement 1:1.
- Doublement possible sur les deux premières cartes, y compris après séparation, sauf après séparation des As.
- Séparation possible si les deux premières cartes ont la même valeur, une seule fois par emplacement.
- Après séparation des As, chaque As reçoit une seule carte et la main s'arrête.
- Un As et une carte valant 10 après séparation forment 21, pas un blackjack naturel.
- Aucun abandon n'est décrit dans le règlement NetEnt consulté ; l'application ne propose donc pas cette option.

## Limites connues

- L'application conseille une seule main à la fois ; après séparation, il faut saisir séparément chaque main.
- Elle ne suit pas automatiquement les trois emplacements de pari.
- Les paris secondaires Perfect Pairs et 21+3 ne sont pas analysés.
- Elle ne compte pas les cartes restantes ; le remélange à chaque manche rend le comptage de sabot inutile.
- Le conseil est une stratégie de base, pas une garantie de gain.