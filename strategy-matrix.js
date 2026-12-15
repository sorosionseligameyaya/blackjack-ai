"use strict";

const MatrixBlackjackStrategy = typeof module !== "undefined" && module.exports
  ? require("./strategy")
  : window.MatrixBlackjackStrategy;

const DEALER_CARDS = ["2","3","4","5","6","7","8","9","10","A"];
const HARD_HANDS = [
  {label:"5",cards:["2","3"]},{label:"6",cards:["2","4"]},
  {label:"7",cards:["3","4"]},{label:"8",cards:["3","5"]},
  {label:"9",cards:["4","5"]},{label:"10",cards:["4","6"]},
  {label:"11",cards:["5","6"]},{label:"12",cards:["5","7"]},
  {label:"13",cards:["6","7"]},{label:"14",cards:["6","8"]},
  {label:"15",cards:["7","8"]},{label:"16",cards:["7","9"]},
  {label:"17",cards:["8","9"]},{label:"18",cards:["10","5","3"]},
  {label:"19",cards:["10","6","3"]},{label:"20",cards:["10","7","3"]},
  {label:"21",cards:["10","8","3"]}
];
const SOFT_HANDS = ["2","3","4","5","6","7","8","9"].map(card => ({
  label:"A,"+card,cards:["A",card]
}));
const PAIR_HANDS = [
  {label:"A,A",cards:["A","A"]},
  ...["2","3","4","5","6","7","8","9"].map(card=>({label:card+","+card,cards:[card,card]})),
  {label:"10,10",cards:["10","K"]}
];

function buildRows(hands, rules) {
  return hands.map(hand => ({
    label: hand.label,
    actions: DEALER_CARDS.map(dealerCard =>
      MatrixBlackjackStrategy.analyzeHand({cards:hand.cards,dealerCard},rules).action
    )
  }));
}

function buildStrategyMatrix(rules = MatrixBlackjackStrategy.rules) {
  return {
    dealerCards: DEALER_CARDS.slice(),
    hard: buildRows(HARD_HANDS,rules),
    soft: buildRows(SOFT_HANDS,rules),
    pairs: buildRows(PAIR_HANDS,rules)
  };
}

const StrategyMatrix = { buildStrategyMatrix };
if (typeof module !== "undefined" && module.exports) module.exports = StrategyMatrix;
if (typeof window !== "undefined") window.StrategyMatrix = StrategyMatrix;
