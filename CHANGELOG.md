# Journal des versions — BLACKJACK AI

## v6.0.0
- Ajout d'un audit détaillé des règles NetEnt, des sources et des points non confirmés.
- Distinction explicite entre les cellules de stratégie directement comparables et celles contre As.


## v5.9.0
- Clarification visible : l'abandon n'est pas disponible dans le profil de règles NetEnt utilisé.


## v5.8.0
- Tests de régression confirmant qu'une position ne peut pas être séparée une deuxième fois.


## v5.7.0
- Clarification de la vérification de la carte cachée lorsque le croupier montre un As.
- Distinction entre 315 cellules directement comparables et 35 comparaisons contre As à titre indicatif.


## v5.6.0
- Test du refus d'accès au presse-papiers et du repli par sélection manuelle.


## v5.5.0
- Le bouton de retrait indique clairement lorsqu'il annule un doublement en attente ou déjà effectué.


## v5.4.0
- Confirmation du doublement sur une main normale, avec une seule carte supplémentaire.
- Annulation et restauration des doublements normaux en attente ou terminés.


## v5.3.0
- Clarification visible du périmètre : stratégie de base uniquement, sans probabilités, mises, gains ni comptage de cartes.


## v5.2.0
- Correction du texte d'aide sur le suivi des mains séparées.
- Avertissement visible indiquant que Perfect Pairs et 21+3 ne sont pas analysés.
- Tests renforcés des règles de paiement et des trois emplacements.


## v5.1.0
- Recoupement indépendant de 350 cellules de stratégie avec un tableau 6-deck S17 DAS sans abandon.


## v5.0.0
- Scénario de bout en bout couvrant trois positions, séparation, doublements, sauvegarde et restauration.


## v4.9.0
- Contrôle automatique de cohérence des versions entre package, interface, README et changelog.


## v4.8.0
- Activation des vérifications hebdomadaires de dépendances npm par Dependabot.


## v4.7.0
- Vérifications statiques contre l'évaluation dynamique de code et l'injection HTML.


## v4.6.0
- Vérification des règles d'exclusion des secrets et du fichier de version Node.


## v4.5.0
- Ajout d'une étape de vérification syntaxique JavaScript dans la CI avant les tests fonctionnels.


## v4.4.0
- Vérification et ajout des libellés accessibles pour les champs de saisie.


## v4.3.0
- Ajout des annonces de statut et des états accessibles pour les positions et les mains actives.


## v4.2.0
- Vérification que chaque bouton visible possède un gestionnaire d'action.


## v4.1.0
- Contrôles automatiques des identifiants DOM, des références du script et des boutons essentiels.


## v4.0.0
- Runtime Node.js 20 minimum déclaré et documenté.
- Commande de démarrage et tests HTTP du processus de production vérifiés.
- 109 tests automatisés réussis ; matrice de 7 982 décisions de stratégie.
- Ajout des fichiers de configuration de développement (.nvmrc et .gitignore).


## v3.8.0
- Ajout du journal des changements et clarification de l'état de publication.
- 107 tests automatisés réussis sur la branche de travail.

## v3.7.0
- Tests HTTP réels pour `/health`, `/api/status` et la page d'accueil.
- Export de l'application Express pour permettre des tests isolés sans ouvrir de port fixe.

## v3.6.0
- Vérification des explications associées aux décisions de stratégie.
- Contrôle des alternatives proposées lorsque le doublement n'est pas autorisé.

## v3.5.0
- Vérification des mains longues et des As multiples.
- Blocage des tirages après 21 ou dépassement.

## v3.4.0
- Ajout de scénarios de régression sur les mains de cinq cartes.

## v3.3.0
- Vérification du doublement sur une main souple après séparation.

## v3.2.0
- Ajout de scénarios de régression sur les mains de quatre cartes.

## v3.1.0
- Extension de l'audit à 7 982 décisions sur les mains initiales de deux et trois cartes.
- Correction du 18 souple sur plusieurs cartes contre 3 à 6 lorsque le doublement n'est plus possible.

## v3.0.0
- Matrice exhaustive de 2 197 décisions pour toutes les mains initiales ordonnées de deux cartes et les treize cartes du croupier.

## v2.7.0–v2.8.0
- Vérification des figures Valet, Dame et Roi comme cartes de valeur 10.

## v2.0.0–v2.5.0
- Export, import et copie des sauvegardes.
- Compatibilité avec les anciennes sauvegardes.
- Validation renforcée des données importées et des mains séparées.

## v1.0.0–v1.9.0
- Audit initial de stratégie.
- Suivi indépendant des trois positions et des deux mains après séparation.
- Résumés des mains, réinitialisation ciblée et globale.
- Sauvegarde locale, restauration et indicateur de disponibilité.
- Guide d'utilisation intégré.

## Publication
La branche de travail et la PR restent distinctes de la version en production. Aucune mise à jour Render n'est effectuée tant que la PR n'est pas fusionnée et que le déploiement n'est pas confirmé.
