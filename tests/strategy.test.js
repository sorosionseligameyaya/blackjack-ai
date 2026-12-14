"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");\nconst fs = require("node:fs");\nconst path = require("node:path");\nconst vm = require("node:vm");
const { analyzeHand, handInfo } = require("../strategy");

function advice(cards, dealerCard, options = {}) {
  return analyzeHand({ cards, dealerCard, ...options });
}

const cases = [
  [["A","2"],"5","DOUBLER"], [["A","3"],"6","DOUBLER"],
  [["A","4"],"4","DOUBLER"], [["A","5"],"6","DOUBLER"],
  [["A","6"],"3","DOUBLER"], [["A","6"],"7","TIRER"],
  [["A","7"],"2","RESTER"], [["A","7"],"3","DOUBLER"],
  [["A","7"],"8","RESTER"], [["A","7"],"9","TIRER"],
  [["A","8"],"6","RESTER"], [["A","9"],"A","RESTER"],
  [["9","0"],"5","SAISIE INVALIDE"],
  [["2","7"],"3","DOUBLER"],
  [["5","4"],"3","DOUBLER"],
  [["5","4"],"2","TIRER"],
  [["5","3"],"4","TIRER"],
  [["5","2"],"9","TIRER"],
  [["5","2"],"A","TIRER"],
  [["10","2"],"4","RESTER"],
  [["10","2"],"3","TIRER"],
  [["10","3"],"6","RESTER"],
  [["10","6"],"10","TIRER"],
  [["10","7"],"A","RESTER"],
  [["A","10"],"6","BLACKJACK NATUREL"],
  [["A","10"],"6","RESTER",{afterSplit:true}],
  [["A","10"],"6","RESTER",{afterSplit:true,splitAces:true}],
  [["7","7"],"5","SÉPARER"],
  [["8","8"],"10","SÉPARER"],
  [["9","9"],"7","RESTER"],
  [["9","9"],"8","SÉPARER"],
  [["10","K"],"6","RESTER"],
  [["5","5"],"6","DOUBLER"],
  [["7","7"],"5","RESTER",{afterSplit:true}],
  [["A","6"],"4","DOUBLER",{afterSplit:true}],
  [["A","6"],"4","RESTER",{afterSplit:true,splitAces:true}],
  [["10","8","5"],"6","DÉPASSÉ"],
  [["10","2","2"],"6","RESTER"],
  [["A","2","3"],"6","TIRER"],
  [["A","A","9"],"6","RESTER"]
];

for (const [cards,dealer,expected,options={}] of cases) {
  test(cards.join("+")+" contre "+dealer+" → "+expected, () => {
    assert.equal(advice(cards,dealer,options).action,expected);
  });
}

test("Une main vide demande les cartes", () => {
  assert.equal(advice([],"2").action,"AJOUTE TES CARTES");
});
test("Carte du croupier invalide refusée", () => {
  assert.equal(advice(["10","7"],"0").action,"SAISIE INVALIDE");
});
test("Carte joueur invalide refusée", () => {
  assert.equal(advice(["1","7"],"6").action,"SAISIE INVALIDE");
});
test("Les As sont réduits de 11 à 1 pour éviter de dépasser 21", () => {
  assert.deepEqual(handInfo(["A","A","9"]),{total:21,soft:true});
  assert.deepEqual(handInfo(["A","A","9","9"]),{total:20,soft:false});
});
test("Après séparation des As, la main s'arrête même si son total est inférieur à 21", () => {
  assert.equal(advice(["A","7"],"6",{afterSplit:true,splitAces:true}).action,"RESTER");
});

test("Le moteur expose la même API dans le navigateur", () => {
  const source = fs.readFileSync(path.join(__dirname, "../strategy.js"), "utf8");
  const context = { window: {} };
  vm.runInNewContext(source, context);
  assert.equal(typeof context.window.BlackjackStrategy.analyzeHand, "function");
  assert.equal(context.window.BlackjackStrategy.analyzeHand({cards:["10","7"],dealerCard:"6"}).action,"RESTER");
});
