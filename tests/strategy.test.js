"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { analyzeHand, handInfo } = require("../strategy");
const SplitHands = require("../split-hands");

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

test("Un 18 souple reste contre 2 et double contre 3 à 6 sur deux cartes en S17", () => {
  assert.equal(advice(["A","7"],"2").action,"RESTER");
  assert.equal(advice(["A","7"],"3").action,"DOUBLER");
  assert.equal(advice(["A","7"],"6").action,"DOUBLER");
});
test("Un 18 souple après un tirage reste contre 2 à 6", () => {
  assert.equal(advice(["A","2","5"],"2").action,"RESTER");
  assert.equal(advice(["A","2","5"],"3").action,"RESTER");
  assert.equal(advice(["A","2","5"],"6").action,"RESTER");
});
test("Un 19 souple reste contre 6 en S17, même après un tirage", () => {
  assert.equal(advice(["A","8"],"6").action,"RESTER");
  assert.equal(advice(["A","2","6"],"6").action,"RESTER");
});
test("Un 18 souple après un tirage tire contre 9, 10 et As", () => {
  assert.equal(advice(["A","2","5"],"9").action,"TIRER");
  assert.equal(advice(["A","2","5"],"10").action,"TIRER");
  assert.equal(advice(["A","2","5"],"A").action,"TIRER");
});

test("Une main vide demande les cartes", () => {
  assert.equal(advice([],"2").action,"AJOUTE TES CARTES");
});
test("Carte du croupier invalide refusée", () => {
  assert.equal(advice(["10","7"],"0").action,"SAISIE INVALIDE");
});
test("Carte joueur invalide refusée", () => {
  assert.equal(advice(["1","7"],"6").action,"SAISIE INVALIDE");
});

test("Les cartes du joueur doivent être une liste lorsqu’elles sont fournies", () => {
  assert.equal(analyzeHand({cards:"10,7",dealerCard:"6"}).action,"SAISIE INVALIDE");
  assert.equal(analyzeHand({cards:{first:"10",second:"7"},dealerCard:"6"}).action,"SAISIE INVALIDE");
  assert.equal(analyzeHand({dealerCard:"6"}).action,"AJOUTE TES CARTES");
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
  const context = { window: { BlackjackRules: require("../rules") } };
  vm.runInNewContext(source, context);
  assert.equal(typeof context.window.BlackjackStrategy.analyzeHand, "function");
  assert.equal(context.window.BlackjackStrategy.analyzeHand({cards:["10","7"],dealerCard:"6"}).action,"RESTER");
});

test("La séparation crée deux mains indépendantes",()=>{const r=SplitHands.createSplitHands(["8","8"]);assert.equal(r.ok,true);assert.deepEqual(r.state.hands.map(h=>h.cards),[["8"],["8"]]);});
test("La séparation refuse deux valeurs différentes",()=>{assert.equal(SplitHands.createSplitHands(["8","9"]).ok,false);});
test("Chaque main d'As reçoit une seule carte puis est verrouillée",()=>{let r=SplitHands.createSplitHands(["A","A"]);r=SplitHands.addCardToSplitHand(r.state,0,"K");assert.equal(r.state.hands[0].locked,true);assert.equal(SplitHands.addCardToSplitHand(r.state,0,"2").ok,false);const s=SplitHands.addCardToSplitHand(r.state,1,"5");assert.equal(s.state.hands[1].locked,true);});
test("Une main séparée qui atteint 21 est verrouillée",()=>{let r=SplitHands.createSplitHands(["10","10"]);r=SplitHands.addCardToSplitHand(r.state,0,"A");assert.equal(r.state.hands[0].locked,true);});
test("Retirer une carte ajoutée déverrouille la main",()=>{let r=SplitHands.createSplitHands(["8","8"]);r=SplitHands.addCardToSplitHand(r.state,0,"3");r=SplitHands.removeLastCard(r.state,0);assert.deepEqual(r.state.hands[0].cards,["8"]);assert.equal(r.state.hands[0].locked,false);});


test("L'interface n'accède plus aux anciens champs de séparation supprimés", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  assert.equal(html.includes('$("afterSplit")'), false);
  assert.equal(html.includes('$("splitAces")'), false);
  assert.match(html, /getPrimaryAdvice\(cards,\$\("dealer"\)\.value\)/);
});

test("Le bandeau distingue deux mains en cours de deux mains terminées", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  assert.match(html, /const allSplitHandsFinished = splitState\.hands\.every\(hand => hand\.locked\)/);
  assert.match(html, /allSplitHandsFinished \? "DEUX MAINS TERMINÉES" : "DEUX MAINS EN COURS"/);
});

test("Le doublement après séparation conserve le nouvel état de la main", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const start = html.indexOf("function doubleActiveSplitHand()");
  const end = html.indexOf("function standActiveSplitHand()", start);
  assert.ok(start >= 0 && end > start);
  const handler = html.slice(start, end);
  assert.match(handler, /if\(!r\.ok\)[\s\S]*?return;[\s\S]*?splitState=r\.state;/);
});

test("La version affichée, l'API et package.json sont cohérentes en 10.2.0", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const server = fs.readFileSync(path.join(__dirname, "../serveur.js"), "utf8");
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));
  assert.match(html, /VERSION 10.2.0/);
  assert.match(server, /version: '10.2.0'/);
  assert.equal(pkg.version, "10.2.0");
});


test("Audit exhaustif des totaux durs de 5 à 17 contre chaque carte du croupier (S17)", () => {
  const dealerCards = ["2","3","4","5","6","7","8","9","10","A"];
  const hands = {
    5: ["2","3"],
    6: ["2","4"],
    7: ["3","4"],
    8: ["3","5"],
    9: ["4","5"],
    10: ["4","6"],
    11: ["5","6"],
    12: ["5","7"],
    13: ["6","7"],
    14: ["6","8"],
    15: ["7","8"],
    16: ["7","9"],
    17: ["8","9"]
  };
  for (const [totalText, cards] of Object.entries(hands)) {
    const total = Number(totalText);
    for (const dealerCard of dealerCards) {
      const dealer = dealerCard === "A" ? 11 : Number(dealerCard);
      let expected = "TIRER";
      if (total === 9 && dealer >= 3 && dealer <= 6) expected = "DOUBLER";
      if (total === 10 && dealer >= 2 && dealer <= 9) expected = "DOUBLER";
      if (total === 11 && dealer >= 2 && dealer <= 10) expected = "DOUBLER";
      if (total === 12 && dealer >= 4 && dealer <= 6) expected = "RESTER";
      if (total >= 13 && total <= 17 && dealer >= 2 && dealer <= 6) expected = "RESTER";
      if (total >= 17) expected = "RESTER";
      assert.equal(advice(cards, dealerCard).action, expected,
        `Total dur ${total} contre ${dealerCard}`);
    }
  }
});

test("Audit exhaustif des paires selon la stratégie S17 avec DAS", () => {
  const dealerCards = ["2","3","4","5","6","7","8","9","10","A"];
  const pairs = [
    { cards:["A","A"], split:[true,true,true,true,true,true,true,true,true,true] },
    { cards:["8","8"], split:[true,true,true,true,true,true,true,true,true,true] },
    { cards:["10","K"], split:[false,false,false,false,false,false,false,false,false,false] },
    { cards:["5","5"], split:[false,false,false,false,false,false,false,false,false,false] },
    { cards:["9","9"], split:[true,true,true,true,true,false,true,true,false,false] },
    { cards:["7","7"], split:[true,true,true,true,true,true,false,false,false,false] },
    { cards:["6","6"], split:[true,true,true,true,true,false,false,false,false,false] },
    { cards:["4","4"], split:[false,false,false,true,true,false,false,false,false,false] },
    { cards:["3","3"], split:[true,true,true,true,true,true,false,false,false,false] },
    { cards:["2","2"], split:[true,true,true,true,true,true,false,false,false,false] }
  ];
  for (const pair of pairs) {
    dealerCards.forEach((dealerCard, index) => {
      const expected = pair.split[index] ? "SÉPARER" : null;
      const actual = advice(pair.cards, dealerCard).action;
      if (expected) {
        assert.equal(actual, expected, `Paire ${pair.cards.join("+")} contre ${dealerCard}`);
      } else {
        assert.notEqual(actual, "SÉPARER", `Ne pas séparer ${pair.cards.join("+")} contre ${dealerCard}`);
      }
    });
  }
});

test("Les totaux durs de 18 à 21 restent contre toutes les cartes du croupier", () => {
  const hands = {
    18: ["10","5","3"],
    19: ["10","6","3"],
    20: ["10","7","3"],
    21: ["10","8","3"]
  };
  for (const [total, cards] of Object.entries(hands)) {
    for (const dealerCard of ["2","3","4","5","6","7","8","9","10","A"]) {
      assert.equal(advice(cards,dealerCard).action,"RESTER",
        `Total dur ${total} contre ${dealerCard}`);
    }
  }
});


test("La séparation refuse les entrées mal formées", () => {
  assert.equal(SplitHands.createSplitHands(["8"]).ok, false);
  assert.equal(SplitHands.createSplitHands(["8","8","8"]).ok, false);
  assert.equal(SplitHands.createSplitHands(["8","X"]).ok, false);
  assert.equal(SplitHands.createSplitHands(null).ok, false);
});

test("Deux cartes de valeur 10 peuvent former une paire technique sans être conseillées à la séparation", () => {
  const split = SplitHands.createSplitHands(["10","K"]);
  assert.equal(split.ok, true);
  assert.equal(advice(["10","K"],"6").action, "RESTER");
});

test("Les deux mains séparées évoluent indépendamment", () => {
  let state = SplitHands.createSplitHands(["8","8"]).state;
  state = SplitHands.addCardToSplitHand(state,0,"10").state;
  const first = SplitHands.addCardToSplitHand(state,0,"3");
  assert.equal(first.ok,true);
  state = first.state;
  assert.equal(state.hands[0].locked,true);
  assert.deepEqual(state.hands[1].cards,["8"]);
  const second = SplitHands.addCardToSplitHand(state,1,"3");
  assert.equal(second.ok,true);
  assert.deepEqual(second.state.hands[0].cards,["8","10","3"]);
  assert.deepEqual(second.state.hands[1].cards,["8","3"]);
  assert.equal(second.state.hands[1].locked,false);
});

test("Une main séparée qui dépasse 21 est verrouillée", () => {
  let state = SplitHands.createSplitHands(["10","10"]).state;
  state = SplitHands.addCardToSplitHand(state,0,"K").state;
  const r = SplitHands.addCardToSplitHand(state,0,"5");
  assert.equal(r.ok,true);
  assert.equal(r.state.hands[0].locked,true);
  assert.equal(SplitHands.addCardToSplitHand(r.state,0,"2").ok,false);
});

test("Retirer la carte responsable d'un dépassement réactive uniquement la main concernée", () => {
  let state = SplitHands.createSplitHands(["10","10"]).state;
  state = SplitHands.addCardToSplitHand(state,0,"K").state;
  const r = SplitHands.removeLastCard(state,0);
  assert.equal(r.ok,true);
  assert.equal(r.state.hands[0].locked,false);
  assert.deepEqual(r.state.hands[0].cards,["10"]);
  assert.equal(r.state.hands[1].locked,false);
});

test("La séparation des As interdit une deuxième carte, même après un total de 21", () => {
  let state = SplitHands.createSplitHands(["A","A"]).state;
  state = SplitHands.addCardToSplitHand(state,0,"K").state;
  assert.equal(state.hands[0].locked,true);
  assert.equal(SplitHands.addCardToSplitHand(state,0,"2").ok,false);
  assert.equal(state.hands[1].locked,false);
});


test("Audit complet des mains souples S17 sur les cartes du croupier", () => {
  const dealerCards = ["2","3","4","5","6","7","8","9","10","A"];
  const rows = [
    { cards:["A","2"], total:13, doubles:[5,6], stands:[] },
    { cards:["A","3"], total:14, doubles:[5,6], stands:[] },
    { cards:["A","4"], total:15, doubles:[4,5,6], stands:[] },
    { cards:["A","5"], total:16, doubles:[4,5,6], stands:[] },
    { cards:["A","6"], total:17, doubles:[3,4,5,6], stands:[] },
    { cards:["A","7"], total:18, doubles:[3,4,5,6], stands:[2,7,8] },
    { cards:["A","8"], total:19, doubles:[], stands:[2,3,4,5,6,7,8,9,10,11] },
    { cards:["A","9"], total:20, doubles:[], stands:[2,3,4,5,6,7,8,9,10,11] }
  ];
  for (const row of rows) {
    for (const dealerCard of dealerCards) {
      const dealer = dealerCard === "A" ? 11 : Number(dealerCard);
      const actual = advice(row.cards, dealerCard).action;
      const expected = row.doubles.includes(dealer) ? "DOUBLER" :
        row.stands.includes(dealer) || row.total >= 19 ? "RESTER" :
        row.total === 18 && dealer >= 9 ? "TIRER" : "TIRER";
      assert.equal(actual, expected,
        `Main souple ${row.total} contre ${dealerCard}`);
    }
  }
});

test("Après un tirage, une main souple ne peut plus être doublée", () => {
  const cases = [
    { cards:["A","2","2"], dealer:"5", action:"TIRER" },
    { cards:["A","2","3"], dealer:"4", action:"TIRER" },
    { cards:["A","2","4"], dealer:"3", action:"TIRER" },
    { cards:["A","2","5"], dealer:"4", action:"RESTER" }
  ];
  for (const item of cases) {
    assert.equal(advice(item.cards,item.dealer).action,item.action);
  }
});

test("Avec 11 dur contre As, tirer selon la stratégie six jeux S17", () => {
  assert.equal(advice(["5","6"],"A").action,"TIRER");
});

test("Le gestionnaire de séparation refuse les états corrompus sans planter", () => {
  assert.equal(SplitHands.addCardToSplitHand(null,0,"5").ok,false);
  assert.equal(SplitHands.removeLastCard({hands:[]},0).ok,false);
  const state = SplitHands.createSplitHands(["8","8"]).state;
  const corrupted = { ...state, hands: [{ cards: null, locked: false }, state.hands[1]] };
  assert.equal(SplitHands.addCardToSplitHand(corrupted,0,"5").ok,false);
  assert.equal(SplitHands.removeLastCard(corrupted,0).ok,false);
});

test("Les opérations sur une main séparée ne modifient jamais l'état précédent", () => {
  const original = SplitHands.createSplitHands(["8","8"]).state;
  const result = SplitHands.addCardToSplitHand(original,0,"3");
  assert.equal(result.ok,true);
  assert.deepEqual(original.hands[0].cards,["8"]);
  assert.deepEqual(result.state.hands[0].cards,["8","3"]);
  assert.deepEqual(result.state.hands[1].cards,["8"]);
});

test("La version affichée, l'API et package.json sont cohérentes en 10.2.0", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const server = fs.readFileSync(path.join(__dirname, "../serveur.js"), "utf8");
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));
  assert.match(html, /VERSION 10.2.0/);
  assert.match(server, /version: '10.2.0'/);
  assert.equal(pkg.version, "10.2.0");
});


test("Matrice complète des mains dures 5 à 21 — 6 paquets S17 DAS sans abandon", () => {
  const dealer = ["2","3","4","5","6","7","8","9","10","A"];
  const hands = {
    5:["2","3"], 6:["2","4"], 7:["3","4"], 8:["3","5"],
    9:["4","5"], 10:["4","6"], 11:["5","6"], 12:["5","7"],
    13:["6","7"], 14:["6","8"], 15:["7","8"], 16:["7","9"],
    17:["8","9"], 18:["10","8"], 19:["10","6","3"],
    20:["10","7","3"], 21:["10","8","3"]
  };
  for (const [sumText,cards] of Object.entries(hands)) {
    const sum=Number(sumText);
    for (const up of dealer) {
      const d=up==="A"?11:Number(up);
      let expected="TIRER";
      if(sum===9 && d>=3 && d<=6) expected="DOUBLER";
      if(sum===10 && d>=2 && d<=9) expected="DOUBLER";
      if(sum===11 && d>=2 && d<=10) expected="DOUBLER";
      if(sum===12 && d>=4 && d<=6) expected="RESTER";
      if(sum>=13 && sum<=16 && d>=2 && d<=6) expected="RESTER";
      if(sum>=17) expected="RESTER";
      assert.equal(advice(cards,up).action,expected, `Dur ${sum} contre ${up}`);
    }
  }
});

test("Matrice complète des mains souples A,2 à A,9 — 6 paquets S17 DAS", () => {
  const dealer=["2","3","4","5","6","7","8","9","10","A"];
  const expectedByAce = {
    2:["TIRER","TIRER","TIRER","DOUBLER","DOUBLER","TIRER","TIRER","TIRER","TIRER","TIRER"],
    3:["TIRER","TIRER","TIRER","DOUBLER","DOUBLER","TIRER","TIRER","TIRER","TIRER","TIRER"],
    4:["TIRER","TIRER","DOUBLER","DOUBLER","DOUBLER","TIRER","TIRER","TIRER","TIRER","TIRER"],
    5:["TIRER","TIRER","DOUBLER","DOUBLER","DOUBLER","TIRER","TIRER","TIRER","TIRER","TIRER"],
    6:["TIRER","DOUBLER","DOUBLER","DOUBLER","DOUBLER","TIRER","TIRER","TIRER","TIRER","TIRER"],
    7:["RESTER","DOUBLER","DOUBLER","DOUBLER","DOUBLER","RESTER","RESTER","TIRER","TIRER","TIRER"],
    8:["RESTER","RESTER","RESTER","RESTER","RESTER","RESTER","RESTER","RESTER","RESTER","RESTER"],
    9:["RESTER","RESTER","RESTER","RESTER","RESTER","RESTER","RESTER","RESTER","RESTER","RESTER"]
  };
  for (const [k,expected] of Object.entries(expectedByAce)) {
    const cards=["A",k];
    dealer.forEach((up,i)=>{
      assert.equal(advice(cards,up).action,expected[i], `A,${k} contre ${up}`);
    });
  }
});

test("Matrice complète des paires — les décisions non-séparation sont aussi vérifiées", () => {
  const dealer=["2","3","4","5","6","7","8","9","10","A"];
  const rows=[
    {cards:["A","A"],actions:Array(10).fill("SÉPARER")},
    {cards:["2","2"],actions:["SÉPARER","SÉPARER","SÉPARER","SÉPARER","SÉPARER","SÉPARER","TIRER","TIRER","TIRER","TIRER"]},
    {cards:["3","3"],actions:["SÉPARER","SÉPARER","SÉPARER","SÉPARER","SÉPARER","SÉPARER","TIRER","TIRER","TIRER","TIRER"]},
    {cards:["4","4"],actions:["TIRER","TIRER","TIRER","SÉPARER","SÉPARER","TIRER","TIRER","TIRER","TIRER","TIRER"]},
    {cards:["5","5"],actions:["DOUBLER","DOUBLER","DOUBLER","DOUBLER","DOUBLER","DOUBLER","DOUBLER","DOUBLER","TIRER","TIRER"]},
    {cards:["6","6"],actions:["SÉPARER","SÉPARER","SÉPARER","SÉPARER","SÉPARER","TIRER","TIRER","TIRER","TIRER","TIRER"]},
    {cards:["7","7"],actions:["SÉPARER","SÉPARER","SÉPARER","SÉPARER","SÉPARER","SÉPARER","TIRER","TIRER","TIRER","TIRER"]},
    {cards:["8","8"],actions:Array(10).fill("SÉPARER")},
    {cards:["9","9"],actions:["SÉPARER","SÉPARER","SÉPARER","SÉPARER","SÉPARER","RESTER","SÉPARER","SÉPARER","RESTER","RESTER"]},
    {cards:["10","K"],actions:Array(10).fill("RESTER")}
  ];
  for(const row of rows){
    dealer.forEach((up,i)=>{
      assert.equal(advice(row.cards,up).action,row.actions[i],
        `Paire ${row.cards.join("+")} contre ${up}`);
    });
  }
});

test("Le doublement est réservé aux deux premières cartes, y compris les mains dures", () => {
  assert.equal(advice(["5","3","3"],"6").action,"TIRER");
  assert.equal(advice(["4","3","3"],"6").action,"TIRER");
  assert.equal(advice(["2","3","4"],"4").action,"TIRER");
});

test("Les décisions de 11 dur contre As et de 18 souple contre 2 distinguent S17 de H17", () => {
  assert.equal(advice(["5","6"],"A").action,"TIRER");
  assert.equal(advice(["A","7"],"2").action,"RESTER");
});

test("La version affichée, l'API et package.json sont cohérentes en 10.2.0", () => {
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  const server=fs.readFileSync(path.join(__dirname,"../serveur.js"),"utf8");
  const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,"../package.json"),"utf8"));
  assert.match(html,/VERSION 10.2.0/);
  assert.match(server,/version: '10.2.0'/);
  assert.equal(pkg.version,"10.2.0");
});


test("Le profil de règles est centralisé et expose les hypothèses réellement utilisées", () => {
  const rules = require("../rules");
  assert.equal(rules.profile, "NetEnt Classic Blackjack Touch");
  assert.equal(rules.decks, 6);
  assert.equal(rules.dealerHitsSoft17, false);
  assert.equal(rules.blackjackPayout, "3:2");
  assert.equal(rules.insurancePayout, "2:1");
  assert.equal(rules.doubleOnFirstTwoCards, true);
  assert.equal(rules.doubleAfterSplit, true);
  assert.equal(rules.maxSplitsPerBettingSpot, 1);
  assert.equal(rules.splitAcesOneCard, true);
  assert.equal(rules.surrender, false);
  assert.equal(rules.shuffleBeforeEachRound, true);
  assert.equal(Object.isFrozen(rules), true);
});

test("Le serveur expose le même profil de règles que le module central", () => {
  const server = fs.readFileSync(path.join(__dirname, "../serveur.js"), "utf8");
  assert.match(server, /const BlackjackRules = require\('\.\/rules'\)/);
  assert.match(server, /rules: BlackjackRules/);
  assert.ok(server.includes("app.get('/rules.js'"));
  assert.match(server, /version: '10.2.0'/);
});

test("L'interface affiche le profil centralisé et la version 1.8.0", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  assert.match(html, /id="rulesSummary"/);
  assert.match(html, /BlackjackRules\.summary/);
  assert.match(html, /VERSION 10.2.0/);
  assert.match(html, /src="\/rules\.js(?:\?[^"]*)?"/);
});

 
test("Le moteur de stratégie utilise le paiement du blackjack défini par le profil", () => {
  const rules = require("../rules");
  const customRules = { ...rules, blackjackPayout: "6:5" };
  const result = analyzeHand({ cards:["A","K"], dealerCard:"6" }, customRules);
  assert.equal(result.action, "BLACKJACK NATUREL");
  assert.match(result.reason, /6:5/);
});

test("Le moteur respecte l'autorisation de doubler après séparation", () => {
  const rules = require("../rules");
  const noDas = { ...rules, doubleAfterSplit:false };
  assert.equal(analyzeHand({cards:["A","6"],dealerCard:"4",afterSplit:true}, noDas).action, "TIRER");
  assert.equal(analyzeHand({cards:["A","6"],dealerCard:"4",afterSplit:true}, rules).action, "DOUBLER");
});

test("La stratégie distingue S17 et H17 pour les décisions sensibles", () => {
  const rules = require("../rules");
  const h17 = { ...rules, dealerHitsSoft17:true };
  assert.equal(analyzeHand({cards:["5","6"],dealerCard:"A"}, rules).action, "TIRER");
  assert.equal(analyzeHand({cards:["5","6"],dealerCard:"A"}, h17).action, "DOUBLER");
  assert.equal(analyzeHand({cards:["A","7"],dealerCard:"2"}, rules).action, "RESTER");
  assert.equal(analyzeHand({cards:["A","7"],dealerCard:"2"}, h17).action, "DOUBLER");
  assert.equal(analyzeHand({cards:["A","8"],dealerCard:"6"}, rules).action, "RESTER");
  assert.equal(analyzeHand({cards:["A","8"],dealerCard:"6"}, h17).action, "DOUBLER");
});

test("V2.0 — le conseil sur 17 souple distingue exactement H17 et S17", () => {
  const rules = require("../rules");
  const h17 = { ...rules, dealerHitsSoft17:true };
  const s17 = { ...rules, dealerHitsSoft17:false };

  const s17Against2 = analyzeHand({cards:["A","6"],dealerCard:"2"},s17);
  const h17Against2 = analyzeHand({cards:["A","6"],dealerCard:"2"},h17);
  assert.equal(s17Against2.action,"TIRER");
  assert.equal(h17Against2.action,"DOUBLER");
  assert.match(s17Against2.reason,/S17/);
  assert.match(h17Against2.reason,/2 à 6 en règle H17/);

  assert.equal(analyzeHand({cards:["A","6"],dealerCard:"3"},s17).action,"DOUBLER");
  assert.equal(analyzeHand({cards:["A","6"],dealerCard:"3"},h17).action,"DOUBLER");
  assert.equal(analyzeHand({cards:["A","6"],dealerCard:"7"},h17).action,"TIRER");
  assert.equal(analyzeHand({cards:["A","2","4"],dealerCard:"2"},h17).action,"TIRER");
});

test("V2.1 — audit exhaustif des mains souples 13 à 20 en S17 et H17", () => {
  const rules = require("../rules");
  const dealerCards = ["2","3","4","5","6","7","8","9","10","A"];
  const softHands = {
    13:["A","2"], 14:["A","3"], 15:["A","4"], 16:["A","5"],
    17:["A","6"], 18:["A","7"], 19:["A","8"], 20:["A","9"]
  };
  for (const [totalText,cards] of Object.entries(softHands)) {
    const total=Number(totalText);
    for (const dealerCard of dealerCards) {
      const dealer=dealerCard==="A"?11:Number(dealerCard);
      for (const dealerHitsSoft17 of [false,true]) {
        const profile={...rules,dealerHitsSoft17};
        let expected="TIRER";
        if (total===13 || total===14) {
          if (dealer>=5 && dealer<=6) expected="DOUBLER";
        } else if (total===15 || total===16) {
          if (dealer>=4 && dealer<=6) expected="DOUBLER";
        } else if (total===17) {
          if (dealer>=(dealerHitsSoft17?2:3) && dealer<=6) expected="DOUBLER";
        } else if (total===18) {
          if ((dealer>=3 && dealer<=6) || (dealer===2 && dealerHitsSoft17)) expected="DOUBLER";
          else if (dealer===2 && !dealerHitsSoft17) expected="RESTER";
          else if ([7,8].includes(dealer)) expected="RESTER";
        } else if (total===19) {
          expected=dealerHitsSoft17 && dealer===6?"DOUBLER":"RESTER";
        } else if (total===20) {
          expected="RESTER";
        }
        assert.equal(analyzeHand({cards,dealerCard},profile).action,expected,
          `Main souple ${total} contre ${dealerCard} en ${dealerHitsSoft17?"H17":"S17"}`);
      }
    }
  }
});

test("Le navigateur charge le profil de règles avant le moteur", () => {
  const source = fs.readFileSync(path.join(__dirname, "../strategy.js"), "utf8");
  const rules = require("../rules");
  const context = { window: { BlackjackRules: rules } };
  vm.runInNewContext(source, context);
  assert.equal(context.window.BlackjackStrategy.rules.profile, rules.profile);
  assert.equal(context.window.BlackjackStrategy.analyzeHand({cards:["10","7"],dealerCard:"6"}).action, "RESTER");
});


test("V1.6 — une entrée null ou non objet est refusée sans exception", () => {
  assert.equal(analyzeHand(null).action, "SAISIE INVALIDE");
  assert.equal(analyzeHand("main").action, "SAISIE INVALIDE");
  assert.equal(analyzeHand([]).action, "SAISIE INVALIDE");
});

test("V1.6 — un profil de règles incomplet est refusé proprement", () => {
  assert.equal(analyzeHand({cards:["10","7"],dealerCard:"6"}, null).action, "RÈGLES INVALIDES");
  assert.equal(analyzeHand({cards:["10","7"],dealerCard:"6"}, {}).action, "RÈGLES INVALIDES");
});

test("V1.6 — la limite de séparation par emplacement est respectée", () => {
  const rules = require("../rules");
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",afterSplit:true}, rules).action, "RESTER");
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",afterSplit:true,splitsUsed:0}, rules).action, "SAISIE INVALIDE");
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",splitsUsed:1}, rules).action, "RESTER");
});

test("V1.6 — le nombre de séparations invalide est refusé", () => {
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",splitsUsed:-1}).action, "SAISIE INVALIDE");
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",splitsUsed:1.5}).action, "SAISIE INVALIDE");
});

test("V2.2 — le nombre de séparations ne peut pas dépasser le profil actif", () => {
  const rules = require("../rules");
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",splitsUsed:2}, rules).action, "SAISIE INVALIDE");
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",afterSplit:true,splitsUsed:0}, rules).action, "SAISIE INVALIDE");
  const twoSplits = {...rules,maxSplitsPerBettingSpot:2};
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",afterSplit:true,splitsUsed:1}, twoSplits).action, "SÉPARER");
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",afterSplit:true,splitsUsed:2}, twoSplits).action, "RESTER");
});

test("V2.3 — les décisions de séparation des paires respectent le DAS", () => {
  const rules = require("../rules");
  const noDas = {...rules,doubleAfterSplit:false};
  assert.equal(analyzeHand({cards:["4","4"],dealerCard:"5"},noDas).action,"TIRER");
  assert.equal(analyzeHand({cards:["4","4"],dealerCard:"6"},noDas).action,"TIRER");
  assert.equal(analyzeHand({cards:["4","4"],dealerCard:"5"},rules).action,"SÉPARER");
  assert.equal(analyzeHand({cards:["2","2"],dealerCard:"2"},noDas).action,"TIRER");
  assert.equal(analyzeHand({cards:["2","2"],dealerCard:"4"},noDas).action,"SÉPARER");
  assert.equal(analyzeHand({cards:["3","3"],dealerCard:"3"},noDas).action,"TIRER");
  assert.equal(analyzeHand({cards:["3","3"],dealerCard:"7"},noDas).action,"SÉPARER");
});

test("V2.4 — l'assurance refuse une composition impossible par rang", () => {
  const Insurance = require("../insurance");
  const oneDeck = {...require("../rules"),decks:1};
  const impossible = Insurance.calculateInsurance({
    playerCards:["K","K","K","K","K"],dealerCard:"A",rules:oneDeck
  });
  assert.equal(impossible.available,false);
  assert.match(impossible.message,/composition du sabot/i);
  const valid = Insurance.calculateInsurance({
    playerCards:["K","K","K","K"],dealerCard:"A",rules:oneDeck
  });
  assert.equal(valid.available,true);
});

test("V3.0 — le moteur refuse une main physiquement impossible selon le sabot", () => {
  const rules = {...require("../rules"),decks:1};
  assert.equal(analyzeHand({cards:["K","K","K","K"],dealerCard:"K"},rules).action,"SAISIE INVALIDE");
  assert.equal(analyzeHand({cards:["K","K","K","K"],dealerCard:"A"},rules).action,"DÉPASSÉ");
  assert.equal(analyzeHand({cards:["K","K","K","K","K"],dealerCard:"A"},rules).action,"SAISIE INVALIDE");
  assert.equal(analyzeHand({cards:["10","7"],dealerCard:"6"},{...rules,decks:0}).action,"RÈGLES INVALIDES");
});

test("V3.1 — les paiements du profil doivent être des rapports positifs valides", () => {
  const rules = require("../rules");
  assert.equal(analyzeHand({cards:["A","K"],dealerCard:"6"},{...rules,blackjackPayout:"3:0"}).action,"RÈGLES INVALIDES");
  assert.equal(analyzeHand({cards:["10","7"],dealerCard:"6"},{...rules,insurancePayout:"deux:un"}).action,"RÈGLES INVALIDES");
  assert.equal(analyzeHand({cards:["A","K"],dealerCard:"6"},{...rules,blackjackPayout:"6:5"}).action,"BLACKJACK NATUREL");
});

test("V3.2 — les états de mains séparées incohérents sont rejetés", () => {
  const base = SplitHands.createSplitHands(["8","8"]).state;
  const falselyLocked = {
    ...base,
    hands: base.hands.map((hand,index) => index === 0 ? {...hand,locked:true} : {...hand})
  };
  assert.equal(SplitHands.addCardToSplitHand(falselyLocked,0,"2").ok,false);
  const falselyOpen = {
    ...base,
    hands: base.hands.map((hand,index) => index === 0
      ? {cards:["8","10","3"],locked:false}
      : {...hand})
  };
  assert.equal(SplitHands.addCardToSplitHand(falselyOpen,0,"2").ok,false);
  const aces = SplitHands.createSplitHands(["A","A"]).state;
  const invalidAces = {
    ...aces,
    hands: aces.hands.map((hand,index) => index === 0
      ? {cards:["A","10","2"],locked:true}
      : {...hand})
  };
  assert.equal(SplitHands.addCardToSplitHand(invalidAces,0,"2").ok,false);
});

test("V4.0 — une main séparée peut être terminée volontairement", () => {
  let state = SplitHands.createSplitHands(["8","8"]).state;
  assert.equal(SplitHands.standSplitHand(state,0).ok,false);
  state = SplitHands.addCardToSplitHand(state,0,"2").state;
  const stood = SplitHands.standSplitHand(state,0);
  assert.equal(stood.ok,true);
  assert.equal(stood.state.hands[0].locked,true);
  assert.deepEqual(stood.state.hands[0].cards,["8","2"]);
  assert.equal(SplitHands.addCardToSplitHand(stood.state,0,"3").ok,false);
  assert.equal(stood.state.hands[1].locked,false);
  const aces = SplitHands.createSplitHands(["A","A"]).state;
  assert.equal(SplitHands.standSplitHand(aces,0).ok,false);
});

test("V4.0 — l'interface expose le bouton pour terminer une main séparée", () => {
  const html = fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  assert.match(html,/id="standSplitHand"/);
  assert.match(html,/SplitHands\.standSplitHand/);
  assert.match(html,/standSplitHand.*addEventListener/s);
});

test("V5.0 — doubler après séparation ajoute exactement une carte puis verrouille la main", () => {
  let state = SplitHands.createSplitHands(["8","8"]).state;
  assert.equal(SplitHands.doubleSplitHand(state,0,"5").ok,false);
  state = SplitHands.addCardToSplitHand(state,0,"2").state;
  const doubled = SplitHands.doubleSplitHand(state,0,"5",require("../rules"));
  assert.equal(doubled.ok,true);
  assert.deepEqual(doubled.state.hands[0].cards,["8","2","5"]);
  assert.equal(doubled.state.hands[0].locked,true);
  assert.equal(SplitHands.addCardToSplitHand(doubled.state,0,"2").ok,false);
  const noDas = {...require("../rules"),doubleAfterSplit:false};
  assert.equal(SplitHands.doubleSplitHand(state,0,"5",noDas).ok,false);
  const aces = SplitHands.createSplitHands(["A","A"]).state;
  assert.equal(SplitHands.doubleSplitHand(aces,0,"K",require("../rules")).ok,false);
});

test("V5.0 — l'interface affiche et connecte le doublement après séparation", () => {
  const html = fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  assert.match(html,/id="doubleSplitHand"/);
  assert.match(html,/SplitHands\.doubleSplitHand/);
  assert.match(html,/doubleSplitHand.*addEventListener/s);
});

test("V1.6 — la règle de séparation par valeur peut être désactivée", () => {
  const rules = {...require("../rules"), splitBySameValue:false};
  assert.equal(analyzeHand({cards:["10","K"],dealerCard:"6"}, rules).action, "RESTER");
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6"}, rules).action, "SÉPARER");
});

test("V1.6 — une main de plus de 12 cartes est refusée", () => {
  assert.equal(analyzeHand({cards:Array(13).fill("2"),dealerCard:"6"}).action, "SAISIE INVALIDE");
});

test("V1.6 — les paramètres de séparation doivent être booléens", () => {
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",afterSplit:"yes"}).action, "SAISIE INVALIDE");
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",splitAces:1}).action, "SAISIE INVALIDE");
});

test("V1.6 — la séparation est encore possible si le profil autorise deux séparations", () => {
  const rules = {...require("../rules"), maxSplitsPerBettingSpot:2};
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"6",afterSplit:true,splitsUsed:1}, rules).action, "SÉPARER");
});

test("V1.6 — les versions affichée, serveur et package sont synchronisées", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const server = fs.readFileSync(path.join(__dirname, "../serveur.js"), "utf8");
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));
  assert.match(html, /VERSION 10.2.0/);
  assert.match(server, /version: '10.2.0'/);
  assert.equal(pkg.version, "10.2.0");
});


test("V1.7 — assurance non proposée si le croupier ne montre pas un As", () => {
  const Insurance = require("../insurance");
  const r = Insurance.calculateInsurance({playerCards:["10","7"],dealerCard:"6",rules:require("../rules")});
  assert.equal(r.available,false);
  assert.match(r.message,/pas proposée/i);
});

test("V1.7 — assurance négative avec six paquets frais et deux cartes basses", () => {
  const Insurance = require("../insurance");
  const r = Insurance.calculateInsurance({playerCards:["2","3"],dealerCard:"A",rules:require("../rules")});
  assert.equal(r.available,true);
  assert.equal(r.recommendation,"REFUSER L'ASSURANCE");
  assert.ok(r.probability < 1/3);
  assert.ok(r.expectedValue < 0);
});

test("V1.7 — probabilité recalculée selon les cartes valant dix déjà visibles", () => {
  const Insurance = require("../insurance");
  const rules=require("../rules");
  const none=Insurance.calculateInsurance({playerCards:["2","3"],dealerCard:"A",rules});
  const one=Insurance.calculateInsurance({playerCards:["K","3"],dealerCard:"A",rules});
  assert.ok(one.probability < none.probability);
});

test("V1.7 — un blackjack naturel compare Even Money à la valeur attendue du 3:2", () => {
  const Insurance = require("../insurance");
  const r=Insurance.calculateInsurance({playerCards:["A","K"],dealerCard:"A",rules:require("../rules")});
  assert.equal(r.naturalBlackjack,true);
  assert.equal(r.recommendation,"REFUSER EVEN MONEY");
  assert.ok(r.naturalExpectedValue > 1);
});

test("V1.7 — une main issue d'une séparation n'est pas un blackjack naturel", () => {
  const Insurance = require("../insurance");
  const r=Insurance.calculateInsurance({playerCards:["A","K"],dealerCard:"A",afterSplit:true,rules:require("../rules")});
  assert.equal(r.naturalBlackjack,false);
  assert.equal(r.recommendation,"REFUSER L'ASSURANCE");
});

test("V1.7 — profil invalide ou cartes invalides refusés proprement", () => {
  const Insurance = require("../insurance");
  assert.equal(Insurance.calculateInsurance({playerCards:["X"],dealerCard:"A",rules:require("../rules")}).available,false);
  assert.equal(Insurance.calculateInsurance({playerCards:["2"],dealerCard:"A",rules:{}}).available,false);
});

test("V1.7 — calcul respecte le nombre de paquets et le paiement d'assurance du profil", () => {
  const Insurance = require("../insurance");
  const rules={...require("../rules"),decks:1,insurancePayout:"2:1"};
  const r=Insurance.calculateInsurance({playerCards:["2","3"],dealerCard:"A",rules});
  assert.equal(r.decks,1);
  assert.equal(r.available,true);
});

test("Modules d'assurance historiques — serveur et interface synchronisés avec V1.9", () => {
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  const server=fs.readFileSync(path.join(__dirname,"../serveur.js"),"utf8");
  const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,"../package.json"),"utf8"));
  assert.match(html,/src="\/insurance\.js(?:\?[^"]*)?"/);
  assert.match(html,/BlackjackInsurance\.calculateInsurance/);
  assert.match(html,/VERSION 10.2.0/);
  assert.match(server,/app\.get\('\/insurance\.js'/);
  assert.match(server,/version: '10.2.0'/);
  assert.equal(pkg.version,"10.2.0");
});


test("V1.8 — les cartes visibles des autres joueurs sont intégrées au calcul de l'assurance", () => {
  const Insurance=require("../insurance");
  const rules=require("../rules");
  const base=Insurance.calculateInsurance({playerCards:["2","3"],dealerCard:"A",rules});
  const exposed=Insurance.calculateInsurance({playerCards:["2","3"],otherVisibleCards:["K","Q","10"],dealerCard:"A",rules});
  assert.ok(exposed.probability < base.probability);
  assert.equal(exposed.remainingUnknownCards,base.remainingUnknownCards-3);
  assert.equal(exposed.remainingTenCards,base.remainingTenCards-3);
});

test("V1.8 — une carte visible non reconnue ou un mauvais type est refusé", () => {
  const Insurance=require("../insurance");
  const rules=require("../rules");
  assert.equal(Insurance.calculateInsurance({playerCards:["2","3"],otherVisibleCards:["X"],dealerCard:"A",rules}).available,false);
  assert.equal(Insurance.calculateInsurance({playerCards:["2","3"],otherVisibleCards:"K",dealerCard:"A",rules}).available,false);
  assert.equal(Insurance.calculateInsurance({playerCards:["2","3"],afterSplit:"yes",dealerCard:"A",rules}).available,false);
});

test("V1.8 — l'interface permet d'ajouter et d'effacer les cartes visibles", () => {
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  assert.match(html,/id="addVisibleCard"/);
  assert.match(html,/id="clearVisibleCards"/);
  assert.match(html,/otherVisibleCards/);
  assert.match(html,/Autres cartes visibles à la table/);
});

test("V1.8 — serveur, interface et package utilisent la version 1.8.0", () => {
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  const server=fs.readFileSync(path.join(__dirname,"../serveur.js"),"utf8");
  const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,"../package.json"),"utf8"));
  assert.match(html,/VERSION 10.2.0/);
  assert.match(server,/version: '10.2.0'/);
  assert.equal(pkg.version,"10.2.0");
});


test("V5.1 — les mains séparées ne peuvent pas dépasser les cartes physiques d'un sabot", () => {
  const oneDeck = {...require("../rules"),decks:1};
  let state = SplitHands.createSplitHands(["10","10"]).state;
  state = SplitHands.addCardToSplitHand(state,0,"10",oneDeck).state;
  state = SplitHands.addCardToSplitHand(state,1,"10",oneDeck).state;
  const rejected = SplitHands.addCardToSplitHand(state,0,"10",oneDeck);
  assert.equal(rejected.ok,false);
  assert.match(rejected.error,/sabot configuré/i);
  assert.deepEqual(state.hands.map(hand=>hand.cards),[["10","10"],["10","10"]]);
});

test("V5.1 — le doublement après séparation respecte aussi la quantité physique du sabot", () => {
  const oneDeck = {...require("../rules"),decks:1};
  let state = SplitHands.createSplitHands(["10","10"]).state;
  state = SplitHands.addCardToSplitHand(state,0,"10",oneDeck).state;
  state = SplitHands.addCardToSplitHand(state,1,"10",oneDeck).state;
  const doubled = SplitHands.doubleSplitHand(state,0,"10",oneDeck);
  assert.equal(doubled.ok,false);
  assert.match(doubled.error,/sabot configuré/i);
});

test("V5.1 — un état de séparation déjà corrompu par trop de cartes d'un rang est rejeté", () => {
  const state = SplitHands.createSplitHands(["8","8"]).state;
  const oneDeck = {...require("../rules"),decks:1};
  const corrupted = {
    ...state,
    hands: [
      {cards:["8","8","8"],locked:true},
      {cards:["8","8"],locked:true}
    ]
  };
  assert.equal(SplitHands.addCardToSplitHand(corrupted,0,"2",oneDeck).ok,false);
});


test("V5.2 — l'assurance utilise toutes les cartes des deux mains après séparation", () => {
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  assert.match(html,/const insurancePlayerCards = splitState\s*\? splitState\.hands\.flatMap\(hand => hand\.cards\)\s*: cards/);
  assert.match(html,/playerCards: insurancePlayerCards/);
});


test("V6.0 — l'abandon tardif est conseillé uniquement si les règles l'autorisent", () => {
  const base=require("../rules");
  const surrender={...base,surrender:true};
  assert.equal(analyzeHand({cards:["10","6"],dealerCard:"9"},surrender).action,"ABANDONNER");
  assert.equal(analyzeHand({cards:["10","6"],dealerCard:"10"},surrender).action,"ABANDONNER");
  assert.equal(analyzeHand({cards:["10","6"],dealerCard:"A"},surrender).action,"ABANDONNER");
  assert.equal(analyzeHand({cards:["10","5"],dealerCard:"10"},surrender).action,"ABANDONNER");
  assert.equal(analyzeHand({cards:["10","6"],dealerCard:"10"},base).action,"TIRER");
});

test("V6.0 — l'abandon n'est pas proposé après séparation ni sur une paire à séparer", () => {
  const surrender={...require("../rules"),surrender:true};
  assert.equal(analyzeHand({cards:["10","6"],dealerCard:"10",afterSplit:true},surrender).action,"TIRER");
  assert.equal(analyzeHand({cards:["8","8"],dealerCard:"10"},surrender).action,"SÉPARER");
});

test("V6.0 — l'abandon n'est pas proposé pour une main souple ou un total non couvert", () => {
  const surrender={...require("../rules"),surrender:true};
  assert.notEqual(analyzeHand({cards:["A","5"],dealerCard:"10"},surrender).action,"ABANDONNER");
  assert.notEqual(analyzeHand({cards:["10","4"],dealerCard:"10"},surrender).action,"ABANDONNER");
  assert.notEqual(analyzeHand({cards:["10","7"],dealerCard:"10"},surrender).action,"ABANDONNER");
});

test("V6.0 — le profil doit déclarer explicitement la règle d'abandon", () => {
  const rules={...require("../rules")};
  delete rules.surrender;
  assert.equal(analyzeHand({cards:["10","7"],dealerCard:"6"},rules).action,"RÈGLES INVALIDES");
});


test("V7.0 — le calcul de dépassement du croupier retourne une probabilité valide", () => {
  const DealerOdds=require("../dealer-odds");
  const r=DealerOdds.calculateDealerBust({
    playerCards:["10","7"],otherVisibleCards:[],dealerCard:"6",rules:require("../rules")
  });
  assert.equal(r.available,true);
  assert.ok(r.probability>0 && r.probability<1);
  assert.equal(r.profile,"S17");
  assert.equal(r.percentage,r.probability*100);
});

test("V7.0 — H17 et S17 sont identifiés selon le profil actif", () => {
  const DealerOdds=require("../dealer-odds");
  const base=require("../rules");
  const s17=DealerOdds.calculateDealerBust({playerCards:[],dealerCard:"A",rules:base});
  const h17=DealerOdds.calculateDealerBust({playerCards:[],dealerCard:"A",rules:{...base,dealerHitsSoft17:true}});
  assert.equal(s17.profile,"S17");
  assert.equal(h17.profile,"H17");
  assert.ok(Number.isFinite(s17.probability));
  assert.ok(Number.isFinite(h17.probability));
});

test("V7.0 — les cartes visibles impossibles et les données invalides sont refusées", () => {
  const DealerOdds=require("../dealer-odds");
  const oneDeck={...require("../rules"),decks:1};
  assert.equal(DealerOdds.calculateDealerBust({playerCards:Array(17).fill("K"),dealerCard:"6",rules:oneDeck}).available,false);
  assert.equal(DealerOdds.calculateDealerBust({playerCards:"10,7",dealerCard:"6",rules:oneDeck}).available,false);
  assert.equal(DealerOdds.calculateDealerBust({playerCards:[],dealerCard:"X",rules:oneDeck}).available,false);
});

test("V7.0 — l'interface et le serveur chargent le calcul du risque du croupier", () => {
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  const server=fs.readFileSync(path.join(__dirname,"../serveur.js"),"utf8");
  assert.match(html,/src="\/dealer-odds\.js(?:\?[^"]*)?"/);
  assert.match(html,/DealerOdds\.calculateDealerBust/);
  assert.match(server,/app\.get\('\/dealer-odds\.js'/);
});


test("V8.0 — la distribution des résultats du croupier totalise 100 %", () => {
  const DealerOdds=require("../dealer-odds");
  const r=DealerOdds.calculateDealerBust({playerCards:["10","7"],dealerCard:"6",rules:require("../rules")});
  assert.equal(r.available,true);
  const total=Object.values(r.distribution).reduce((sum,p)=>sum+p,0);
  assert.ok(Math.abs(total-1)<1e-10);
  assert.equal(r.percentage,r.distribution.BUST*100);
  for(const key of ["17","18","19","20","21","BUST"]) assert.ok(r.distribution[key]>=0);
});

test("V8.0 — l'interface affiche les six issues possibles du croupier", () => {
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  assert.match(html,/Object\.entries\(dealerOdds\.distribution\)/);
  assert.match(html,/Dépassement/);
});


test("V9.0 — les probabilités gagner, égalité et perdre en restant totalisent 100 %", () => {
  const DealerOdds=require("../dealer-odds");
  const r=DealerOdds.calculateStandOutcome({
    playerCards:["10","7"],dealerCard:"6",otherVisibleCards:[],rules:require("../rules")
  });
  assert.equal(r.available,true);
  assert.equal(r.playerTotal,17);
  assert.ok(Math.abs(r.win+r.push+r.lose-1)<1e-10);
  assert.equal(r.winPercentage,r.win*100);
  assert.equal(r.pushPercentage,r.push*100);
  assert.equal(r.losePercentage,r.lose*100);
});

test("V9.0 — une main déjà dépassée perd toujours si le joueur reste", () => {
  const DealerOdds=require("../dealer-odds");
  const r=DealerOdds.calculateStandOutcome({
    playerCards:["10","8","5"],dealerCard:"6",rules:require("../rules")
  });
  assert.equal(r.available,true);
  assert.equal(r.playerTotal,23);
  assert.equal(r.win,0);
  assert.equal(r.push,0);
  assert.equal(r.lose,1);
});

test("V9.0 — les cartes des deux mains séparées sont prises en compte dans les résultats si tu restes", () => {
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  assert.match(html,/splitState\.hands\.map/);
  assert.match(html,/calculateStandOutcome/);
  assert.match(html,/Ce calcul suppose que tu restes/);
});


test("V10.0 — la table de stratégie contient les matrices dures, souples et paires", () => {
  const Matrix=require("../strategy-matrix");
  const data=Matrix.buildStrategyMatrix(require("../rules"));
  assert.equal(data.dealerCards.length,10);
  assert.equal(data.hard.length,17);
  assert.equal(data.soft.length,8);
  assert.equal(data.pairs.length,10);
  for(const group of [data.hard,data.soft,data.pairs]){
    for(const row of group) assert.equal(row.actions.length,10);
  }
});

test("V10.0 — la matrice suit les variantes DAS et abandon du profil", () => {
  const Matrix=require("../strategy-matrix");
  const base=require("../rules");
  const noDas={...base,doubleAfterSplit:false};
  const withSurrender={...base,surrender:true};
  const noDasMatrix=Matrix.buildStrategyMatrix(noDas);
  const surrenderMatrix=Matrix.buildStrategyMatrix(withSurrender);
  const pair44=noDasMatrix.pairs.find(row=>row.label==="4,4");
  assert.equal(pair44.actions[3],"TIRER");
  const hard16=surrenderMatrix.hard.find(row=>row.label==="16");
  assert.equal(hard16.actions[8],"ABANDONNER");
});

test("V10.0 — l'interface construit la table de référence à partir du moteur actif", () => {
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  const server=fs.readFileSync(path.join(__dirname,"../serveur.js"),"utf8");
  assert.match(html,/StrategyMatrix\.buildStrategyMatrix\(BlackjackRules\)/);
  assert.match(html,/id="strategyMatrix"/);
  assert.match(html,/src="\/strategy-matrix\.js(?:\?[^"]*)?"/);
  assert.match(server,/app\.get\('\/strategy-matrix\.js'/);
});

test("Audit V10 — la séparation des 6 respecte la règle DAS", () => {
  const base = require("../rules");
  const Matrix = require("../strategy-matrix");
  const pairSixWithDas = analyzeHand({cards:["6","6"],dealerCard:"2"},base);
  const noDas = {...base,doubleAfterSplit:false};
  const pairSixNoDasVs2 = analyzeHand({cards:["6","6"],dealerCard:"2"},noDas);
  const pairSixNoDasVs3 = analyzeHand({cards:["6","6"],dealerCard:"3"},noDas);
  assert.equal(pairSixWithDas.action,"SÉPARER");
  assert.equal(pairSixNoDasVs2.action,"TIRER");
  assert.equal(pairSixNoDasVs3.action,"SÉPARER");
  const row = Matrix.buildStrategyMatrix(noDas).pairs.find(item=>item.label==="6,6");
  assert.equal(row.actions[0],"TIRER");
  assert.equal(row.actions[1],"SÉPARER");
});

test("V10.1 — le calcul du résultat peut réutiliser la distribution du croupier", () => {
  const DealerOdds = require("../dealer-odds");
  const options = {
    playerCards:["7","2","2"],
    visiblePlayerCards:["7","2","2"],
    otherVisibleCards:[],
    dealerCard:"K",
    rules:require("../rules")
  };
  const normal = DealerOdds.calculateStandOutcome(options);
  const dealerResult = DealerOdds.calculateDealerBust({
    playerCards:options.visiblePlayerCards,
    otherVisibleCards:options.otherVisibleCards,
    dealerCard:options.dealerCard,
    rules:options.rules
  });
  const reused = DealerOdds.calculateStandOutcome({...options,dealerResult});
  assert.deepEqual(reused,normal);
  assert.equal(reused.available,true);
  assert.equal(reused.playerTotal,11);
});

test("V10.1 — le verdict principal est calculé avant les statistiques secondaires reportées", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const analyzeStart = html.indexOf("function analyze()");
  const verdict = html.indexOf("show(getPrimaryAdvice(cards,dealerCard))", analyzeStart);
  const deferredStats = html.indexOf("window.setTimeout(() =>", verdict);
  assert.ok(analyzeStart >= 0);
  assert.ok(verdict > analyzeStart);
  assert.ok(deferredStats > verdict);
});


test("Le conseil V1 reste visible si le module avancé est absent ou renvoie un état initial", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  assert.match(html, /function fallbackAdvice\(handCards, dealerCard\)/);
  assert.match(html, /function getPrimaryAdvice\(handCards, dealerCard, options = \{\}\)/);
  assert.match(html, /show\(getPrimaryAdvice\(cards,dealerCard\)\)/);
  assert.match(html, /getPrimaryAdvice\(cards,\$\("dealer"\)\.value\)/);
  const start=html.indexOf("function fallbackAdvice(");
  const end=html.indexOf("function show(result)",start);
  const fallbackSource=html.slice(start,end);
  const sandbox={};
  vm.runInNewContext(fallbackSource+";globalThis.fallbackAdvice=fallbackAdvice;",sandbox);
  const result=sandbox.fallbackAdvice(["7","2","2"],"K");
  assert.equal(result.action,"TIRER");
  assert.equal(result.total,11);
});

test("La main 7+2+2 contre Roi produit un verdict même avec trois cartes", () => {
  const result = advice(["7","2","2"], "K");
  assert.equal(result.action, "TIRER");
  assert.equal(result.total, 11);
});

test("La saisie mobile lit la valeur courante du menu et ne dépend plus d'un ancien pendingCard", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  assert.match(html, /const card = select\.value;/);
  assert.doesNotMatch(html, /pendingCard/);
  assert.match(html, /select\.value = "";/);
});

test("Le serveur interdit la mise en cache des scripts et de la page", () => {
  const server = fs.readFileSync(path.join(__dirname, "../serveur.js"), "utf8");
  assert.match(server, /Cache-Control', 'no-store/);
});


test("Simulation DOM mobile : chaque sélection est consommée une fois et le verdict apparaît", () => {
  class FakeElement {
    constructor(id = "") { this.id=id; this.value=""; this.textContent=""; this.disabled=false; this.hidden=false; this.children=[]; this.listeners={}; this.classList={toggle(){}}; this.selectedOptions=[{textContent:""}]; }
    addEventListener(name,fn){this.listeners[name]=fn;}
    appendChild(child){this.children.push(child);return child;}
    replaceChildren(...children){this.children=children;}
  }
  const elements=new Map();
  const get=id=>{if(!elements.has(id))elements.set(id,new FakeElement(id));return elements.get(id);};
  const context={
    document:{getElementById:get,createElement:()=>new FakeElement()},
    window:{setTimeout:()=>0},
    BlackjackRules:require("../rules"),
    BlackjackStrategy:require("../strategy"),
    BlackjackInsurance:require("../insurance"),
    SplitHands:require("../split-hands"),
    DealerOdds:require("../dealer-odds"),
    StrategyMatrix:require("../strategy-matrix")
  };
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
  const inlineScript=html.split("<script>")[1].split("</script>")[0];
  assert.ok(inlineScript);
  get("dealer").value="K";
  vm.runInNewContext(inlineScript,context);
  const select=get("newCard"), add=get("addBtn");
  const choose=card=>{select.value=card;select.selectedOptions=[{textContent:card}];select.listeners.change();add.listeners.click();};
  choose("7");
  choose("2");
  // Un deuxième clic sans nouvelle sélection ne doit rien ajouter.
  add.listeners.click();
  assert.deepEqual(get("cards").children.map(x=>x.textContent),["7","2"]);
  choose("2");
  assert.deepEqual(get("cards").children.map(x=>x.textContent),["7","2","2"]);
  assert.equal(get("action").textContent,"TIRER");
  assert.equal(get("totalTag").textContent,"Total : 11");
});


test("Tous les scripts navigateur se chargent ensemble sans collision de déclarations globales", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const scriptPaths = html.split('<script src="/').slice(1).map(part => part.split('"')[0].split("?")[0]);
  const context = { window: {} };
  vm.createContext(context);
  for (const scriptPath of scriptPaths) {
    const publicPath = path.join(__dirname, "../public", scriptPath);
    const sourcePath = fs.existsSync(publicPath) ? publicPath : path.join(__dirname, "..", scriptPath);
    const source = fs.readFileSync(sourcePath, "utf8");
    assert.doesNotThrow(() => vm.runInContext(source, context, { filename: scriptPath }), scriptPath);
  }
  assert.equal(fs.readFileSync(path.join(__dirname, "../public/split-hands.js"), "utf8"),
    fs.readFileSync(path.join(__dirname, "../split-hands.js"), "utf8"));
  assert.equal(typeof context.window.BlackjackRules, "object");
  assert.equal(typeof context.window.BlackjackStrategy?.analyzeHand, "function");
  assert.equal(typeof context.window.BlackjackInsurance?.calculateInsurance, "function");
  assert.equal(typeof context.window.SplitHands?.createSplitHands, "function");
  assert.equal(typeof context.window.DealerOdds?.calculateDealerBust, "function");
  assert.equal(typeof context.window.StrategyMatrix?.buildStrategyMatrix, "function");
});


test("L'interface signale une erreur du calcul secondaire au lieu de rester bloquée", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  assert.match(html, /try \{/);
  assert.match(html, /typeof DealerOdds === "undefined"/);
  assert.match(html, /Calcul des probabilités indisponible/);
  assert.match(html, /Le conseil principal reste affiché/);
});
