# BLACKJACK AI

Version 10.0.0 — table de stratégie complète générée selon le profil actif.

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

Le profil de règles unique se trouve dans `rules.js` et est exposé par l'API `/api/status`. L'interface et le serveur lisent le même profil. Le moteur de décision de `strategy.js` consomme directement le profil `rules.js`. Les décisions sensibles à S17/H17, au doublement après séparation et au paiement du blackjack sont calculées à partir de ce profil. Le moteur accepte également un profil explicite pour tester des variantes. Il est indépendant de l'interface web et peut être testé directement avec Node.js. Les tests automatisés sont exécutés par GitHub Actions à chaque mise à jour de la branche de travail et lors d'une pull request vers `main`.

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

## Assurance et Even Money

L'outil estime la probabilité que la carte cachée du croupier vaille 10 à partir des six paquets, des cartes du joueur et des autres cartes visibles saisies à la table. Il calcule la valeur théorique de l'assurance (paiement 2:1) et compare le blackjack naturel à l'option Even Money. Les cartes des autres joueurs sont facultatives : seules celles ajoutées dans l'interface sont intégrées au calcul.

## Limites connues

- Le gestionnaire suit deux mains issues d'une séparation pour un emplacement de pari.
- Les trois emplacements de pari ne sont pas suivis automatiquement.
- Les paris secondaires Perfect Pairs et 21+3 ne sont pas analysés.
- Elle ne compte pas les cartes restantes ; le remélange à chaque manche rend le comptage de sabot inutile.
- Le conseil est une stratégie de base, pas une garantie de gain.


## Version 1.9.0

Le moteur refuse désormais explicitement les données de cartes fournies sous un format autre qu'une liste. L'absence de cartes reste une situation normale de saisie et affiche une invitation à les ajouter. Des tests automatisés couvrent ces cas pour éviter qu'une entrée mal formée soit silencieusement interprétée comme une main vide.


## Version 2.0.0

Le moteur explique désormais correctement la décision sur un 17 souple contre 2 à 6 selon la règle du croupier : H17 (le croupier tire sur 17 souple) ou S17 (le croupier reste sur 17 souple). Des tests de non-régression couvrent les différences H17/S17, les cartes du croupier et le cas où le joueur a déjà tiré une carte. Le choix de règle reste celui du profil actif ; la version NetEnt documentée reste S17.


## Version 2.1.0

Ajout d'un audit automatisé des totaux souples de 13 à 20, pour chacune des cartes visibles du croupier et pour les profils H17 et S17. Cette matrice vérifie les décisions TIRER, RESTER et DOUBLER sans modifier le profil NetEnt S17 utilisé par défaut.


## Version 2.2.0

Le moteur vérifie désormais que le nombre de séparations annoncé ne dépasse pas la limite du profil de règles actif. Il refuse également un état incohérent indiquant qu'une main provient d'une séparation alors que le compteur est à zéro. Les profils autorisant plusieurs séparations restent pris en charge, dans la limite exacte configurée. Des tests couvrent les limites, les états incohérents et les profils autorisant deux séparations.


## Version 2.3.0

Les décisions de séparation des paires tiennent désormais compte de l'autorisation de doublement après séparation (DAS). Sans DAS, les 4 ne sont plus séparés et les paires de 2 ou de 3 ne sont séparées que contre 4 à 7. Avec DAS, les décisions de référence précédentes sont conservées. Des tests couvrent les variantes.


## Version 2.4.0

Le calcul de l'assurance vérifie maintenant que le nombre de cartes visibles de chaque rang ne dépasse pas quatre fois le nombre de paquets. Les cartes du joueur, les cartes visibles ajoutées et l'As du croupier sont inclus dans cette vérification. Une saisie physiquement impossible est refusée au lieu de produire une probabilité trompeuse.


## Version 3.0.0

Le moteur de stratégie vérifie désormais que les cartes du joueur et la carte visible du croupier ne dépassent pas la quantité physique disponible pour chaque rang dans le nombre de paquets configuré. Le profil de règles doit également fournir un nombre de paquets entier et positif. Les saisies impossibles et les profils invalides sont rejetés avant le calcul d'une décision.


## Version 3.1.0

Le profil de règles doit désormais fournir des rapports de paiement valides et strictement positifs pour le blackjack et l'assurance (par exemple 3:2 et 2:1). Les rapports mal formés ou avec un dénominateur nul sont refusés avant l'analyse.


## Version 3.2.0

Le gestionnaire de séparation contrôle désormais la cohérence de chaque main : une main verrouillée doit réellement avoir atteint 21 ou plus, et une main non verrouillée ne peut pas déjà avoir terminé. Les mains d'As séparés respectent strictement la limite d'une carte supplémentaire. Les états modifiés ou incohérents sont rejetés.


## Version 4.0.0

Le gestionnaire des mains séparées propose désormais une action explicite « Terminer cette main ». Le joueur peut rester volontairement après avoir reçu sa deuxième carte, puis passer à l'autre main. Une main terminée ne peut plus recevoir de carte ; l'action est désactivée pour les As séparés, qui s'arrêtent automatiquement après leur carte unique.


## Version 5.0.0

Le gestionnaire de séparation prend désormais en charge le doublement après séparation (DAS). Le joueur doit avoir exactement deux cartes dans la main, le profil doit autoriser le DAS et la main ne doit pas être issue d'une séparation des As. Le doublement ajoute exactement une carte, puis verrouille la main. Le bouton de l'interface n'est activé que lorsque le conseil du moteur indique DOUBLER et que les règles l'autorisent.


## Version 5.1.0

Le gestionnaire des deux mains vérifie désormais la composition physique du sabot pour chaque rang. L'ajout d'une carte et le doublement après séparation sont refusés si le nombre de cartes de ce rang dépasserait quatre par paquet. Les états déjà incohérents sont également rejetés. Le nombre de paquets utilisé est celui du profil de règles actif.


## Version 5.2.0

Le calcul de l'assurance tient maintenant compte de toutes les cartes saisies dans les deux mains après séparation, et non plus seulement des deux cartes initiales. Les cartes retirées ou ajoutées dans le gestionnaire sont ainsi reflétées dans l'estimation de la carte cachée du croupier.


## Version 6.0.0

Le moteur prend désormais en charge l'abandon tardif lorsque le profil de règles l'autorise : 16 dur contre 9, 10 ou As, et 15 dur contre 10. L'abandon n'est jamais proposé après séparation, sur une main souple ou lorsque la règle est désactivée. Le profil NetEnt par défaut conserve `surrender: false` : cette option reste donc inactive sur la configuration actuelle.


## Version 7.0.0

Ajout d'un calculateur de probabilité de dépassement du croupier. Il estime exactement, par tirages successifs sans remise, la probabilité que le croupier dépasse 21 à partir de sa carte visible, des cartes du joueur et des autres cartes visibles saisies. Le calcul respecte le nombre de paquets et la règle S17/H17 du profil. L'interface affiche le résultat en pourcentage comme estimation théorique, sans promesse de résultat.


## Version 8.0.0

Le calculateur ne se limite plus au dépassement : il affiche désormais la distribution complète des résultats du croupier (17, 18, 19, 20, 21 ou dépassement). Les probabilités sont calculées sur le sabot restant, sans remise, et leur somme est contrôlée par les tests pour atteindre 100 %.


## Version 9.0.0

Ajout d'une estimation du résultat si le joueur décide de rester : probabilité de gagner, d'obtenir une égalité ou de perdre. Le calcul compare le total du joueur à la distribution complète du croupier, en utilisant les cartes visibles du sabot. Après séparation, chaque main dispose de son propre calcul et les cartes de l'autre main sont aussi retirées du sabot. Cette estimation ne remplace pas le conseil stratégique : elle décrit uniquement le scénario où le joueur reste.


## Version 10.0.0

Ajout d'une table de stratégie complète, générée par le même moteur que les conseils de main. Elle regroupe les décisions pour 17 totaux durs, 8 mains souples et 10 paires, contre chacune des 10 cartes visibles du croupier. La table suit le profil actif : S17/H17, doublement après séparation et abandon tardif si activé. Elle sert de référence et ne remplace pas l'analyse de la main en cours.
