# BLACKJACK AI

**L'analyse avant le hasard.**  
Assistant de stratégie de base configuré pour **NetEnt Classic Blackjack / Classic Blackjack Touch**.

Version applicative : **5.7.0**

## Environnement requis

- Node.js 20 ou supérieur.
- Dependabot vérifie les mises à jour des dépendances npm chaque semaine.

## Démarrer

```bash
npm install
npm start
```

## Vérifier les décisions

```bash
npm run check
npm test
```

La suite automatisée vérifie notamment **7 982 décisions de stratégie, recoupées avec 350 cellules d'un tableau de référence indépendant.** pour les mains dures, souples et les paires, contre les treize valeurs de cartes visibles du croupier (2 à 10, Valet, Dame, Roi et As). Elle vérifie aussi les explications associées aux décisions, les alternatives de doublement, les séparations, les trois positions et la sauvegarde locale. GitHub Actions exécute les tests à chaque mise à jour de la branche de travail.

## Fonctionnalités

- Trois positions de pari indépendantes ; chacune conserve ses propres cartes.
- Suivi de deux mains après une séparation, avec navigation entre Main 1 et Main 2.
- Résumé des totaux et de l'état de chaque main.
- Confirmation du doublement après séparation ; une seule carte est ensuite acceptée.
- Après séparation des As, chaque main reçoit une seule carte et s'arrête.
- Une main est verrouillée dès qu'elle atteint 21 ou dépassement ; les As sont recalculés correctement.
- Réinitialisation de la position active ou des trois positions.
- Sauvegarde locale dans le navigateur : les positions, les mains séparées, les doublements en attente et la carte du croupier sont restaurés après rechargement.
- Indicateur visible confirmant si la sauvegarde locale fonctionne.
- Export, import et copie d'une sauvegarde JSON pour transférer la session vers un autre appareil.

## Profil de règles NetEnt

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
- Aucun abandon n'est décrit dans le règlement consulté ; l'application ne propose donc pas cette option.

## Limites connues

- La sauvegarde est locale au navigateur et à l'appareil ; elle n'est pas synchronisée avec un compte ou un serveur.
- Les paris secondaires Perfect Pairs et 21+3 ne sont pas analysés.
- Le comptage des cartes restantes, les mises et les gains financiers ne sont pas calculés.
- Une seule séparation est gérée par position ; la reséparation n'est pas prise en charge.
- Les recommandations suivent la stratégie de base du profil indiqué ; elles ne garantissent aucun gain.

## Références de règles et de stratégie

- [Règles du jeu Blackjack Classic de NetEnt (PDF)](https://cdn-sp.kertn.net/assets/cms/App_Data/FM/603/GameRules/Netent/GamerulesEN/blackjackclassic_not_mobile_en.pdf) : trois positions, six paquets, paiement 3:2, le croupier reste sur tous les 17, doublement après séparation sauf après séparation des As, une seule séparation par position.
- [Tableau de stratégie indépendant — 6 paquets, S17, DAS, sans abandon](https://playcorrect.com/charts/6-deck-s17-das-no-surrender/) : 350 cellules de stratégie recoupées par les tests.

- [Aide détaillée NetEnt Blackjack Classic Standard Limit](https://help.danskespil.dk/en/casino-help/blackjack/netentbjclassicstandardlimit) : décrit le contrôle de la carte cachée lorsque le croupier montre une carte de valeur 10, Valet, Dame ou Roi.
