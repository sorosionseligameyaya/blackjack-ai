# Audit des règles — BLACKJACK AI

Profil ciblé : NetEnt Blackjack Classic / Classic Blackjack Touch, jeu à six paquets et trois positions.

## Règles confirmées dans les documents consultés

| Règle | Détail relevé | Traitement dans BLACKJACK AI |
|---|---|---|
| Paquets | Six jeux de 52 cartes | Profil fixe six paquets |
| Positions | Trois boxes de jeu | Trois positions indépendantes |
| Valeurs | As = 1 ou 11 ; figures = 10 | Calcul automatique |
| Blackjack naturel | As + carte de valeur 10 ; paiement 3:2 | Reconnaissance du blackjack initial |
| Croupier | Reste sur 17 ou plus | Stratégie S17 |
| Mélange | Cartes remélangées à chaque manche | Pas de comptage de cartes |
| Carte cachée | Deux cartes au croupier, une visible et une cachée | La carte visible est saisie |
| Contrôle de la carte cachée | Le document opérateur indique un contrôle si la carte visible vaut 10, Valet, Dame ou Roi | Le cas 10-valeur est documenté |
| Séparation | Une seule séparation par main | Pas de reséparation |
| As séparés | Une seule carte supplémentaire par main ; arrêt ensuite | Verrouillage après la carte |
| 21 après séparation | As + carte de valeur 10 vaut 21, pas un blackjack naturel | Pas de paiement 3:2 |
| Doublement | Sur les deux premières cartes, sauf après séparation de deux As | Confirmation explicite, une seule carte |
| Après doublement | Une carte supplémentaire puis arrêt | Verrouillage après cette carte |
| Assurance | Moitié de la mise initiale, paiement 2:1 | Conseil général : éviter |
| Even Money | Paiement 1:1 si blackjack contre As visible | Avertissement dans l'interface |
| Abandon | Non listé parmi les actions du profil consulté | Non proposé |
| Paris secondaires | Perfect Pairs et 21+3 | Non analysés |

## Point qui reste à confirmer

Le document opérateur précise le contrôle de la carte cachée lorsque la carte visible vaut 10, Valet, Dame ou Roi. Il ne précise pas explicitement le moment du contrôle lorsque le croupier montre un As.

En conséquence :
- Les 315 cellules de comparaison avec les cartes visibles 2 à 10 correspondent directement au profil de référence avec contrôle anticipé.
- Les 35 cellules contre As sont comparées à titre indicatif, mais ne sont pas certifiées pour ce détail de règle.
- L'interface signale cette limite lorsqu'un As est visible.

## Vérification de stratégie

La suite teste 7 982 décisions sur les mains initiales de deux et trois cartes. Elle compare également 350 cellules à un tableau indépendant 6 paquets / S17 / DAS / sans abandon. Le tableau externe suppose un contrôle anticipé ; il ne remplace donc pas la vérification du détail propre au croupier montrant un As.

## Sources

1. Règles du jeu Blackjack Classic de NetEnt (PDF) : https://cdn-sp.kertn.net/assets/cms/App_Data/FM/603/GameRules/Netent/GamerulesEN/blackjackclassic_not_mobile_en.pdf
2. Règles détaillées NetEnt Blackjack Classic Standard Limit : https://help.danskespil.dk/en/casino-help/blackjack/netentbjclassicstandardlimit
3. Tableau indépendant 6-deck S17 DAS sans abandon : https://playcorrect.com/charts/6-deck-s17-das-no-surrender/

Ce document décrit les sources consultées et les limites connues ; il ne garantit pas que chaque opérateur configure toutes les tables NetEnt de manière identique.
