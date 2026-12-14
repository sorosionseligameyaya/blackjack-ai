"use strict";

const BlackjackRules = Object.freeze({
  profile: "NetEnt Classic Blackjack Touch",
  decks: 6,
  dealerHitsSoft17: false,
  blackjackPayout: "3:2",
  insurancePayout: "2:1",
  doubleOnFirstTwoCards: true,
  doubleAfterSplit: true,
  splitBySameValue: true,
  maxSplitsPerBettingSpot: 1,
  splitAcesOneCard: true,
  surrender: false,
  shuffleBeforeEachRound: true,
  summary: "6 paquets · croupier reste sur tous les 17 (S17) · blackjack 3:2 · assurance 2:1 · doublement sur les deux premières cartes et après séparation · une séparation par emplacement · As séparés : une carte chacun · remélange avant chaque manche · aucun abandon indiqué."
});

if (typeof module !== "undefined" && module.exports) module.exports = BlackjackRules;
if (typeof window !== "undefined") window.BlackjackRules = BlackjackRules;
