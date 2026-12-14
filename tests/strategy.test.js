const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createApp(hand, dealer, options = {}) {
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) {
      elements.set(id, {
        id, value: "", textContent: "", className: "",
        listeners: {}, attributes: {},
        setAttribute(name, value) { this.attributes[name] = String(value); },
        focus() { this.focused = true; }, select() { this.selected = true; },
        addEventListener(type, callback) { this.listeners[type] = callback; },
        replaceChildren() {},
        appendChild() {},
        click() { this.listeners.click?.(); }
      });
    }
    return elements.get(id);
  }
  const document = {
    getElementById: element,
    createElement() {
      return { className: "", textContent: "" };
    }
  };
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, "Le script de l'application doit être présent");
  vm.runInNewContext(match[1], { document, localStorage: options.storage, navigator: options.navigator });
  element("newCard");
  element("backupText");

  if (!options.restoreOnly) {
    element("dealer").value = dealer;
    element("dealerRule").value = options.rule || "S17";
    element("das").value = "yes";
    element("surrender").value = "no";
    element("splitAces").value = options.splitAces || "no";
    for (const card of hand) {
      element("newCard").value = card;
      element("addBtn").click();
    }
    if (options.resetAfter) element("resetBtn").click();
  }
  return {
    action: element("action").textContent,
    details: element("details").textContent,
    total: element("totalTag").textContent,
    handType: element("handTag").textContent,
    elements
  };
}

const cases = [
  { hand: ["9", "9"], dealer: "6", expected: "SÉPARER" },
  { hand: ["7", "7"], dealer: "5", expected: "SÉPARER" },
  { hand: ["6", "6"], dealer: "6", das: "yes", expected: "SÉPARER" },
  { hand: ["8", "8"], dealer: "10", expected: "SÉPARER" },
  { hand: ["10", "10"], dealer: "6", expected: "RESTER" },
  { hand: ["10", "K"], dealer: "6", expected: "RESTER" },
  { hand: ["Q", "J"], dealer: "10", expected: "RESTER" },
  { hand: ["5", "5"], dealer: "6", expected: "DOUBLER" },
  { hand: ["A", "7"], dealer: "9", expected: "TIRER" },
  { hand: ["10", "A"], dealer: "6", expected: "BLACKJACK NATUREL" },
  { hand: ["A", "6"], dealer: "4", expected: "DOUBLER" },
  { hand: ["A", "6"], dealer: "4", splitAces: "yes", expected: "RESTER", expectedDetailsIncludes: "Après séparation des As" },
  { hand: ["A", "10"], dealer: "6", splitAces: "yes", expected: "RESTER", expectedDetailsIncludes: "ce n’est pas un blackjack naturel" },
  { hand: ["A", "9"], dealer: "6", splitAces: "yes", expected: "RESTER" },
  { hand: ["A", "2"], dealer: "6", splitAces: "yes", expected: "RESTER" },
  { hand: ["A", "7"], dealer: "2", rule: "S17", expected: "RESTER" },
  { hand: ["10", "A"], dealer: "A", rule: "S17", expected: "BLACKJACK NATUREL", expectedDetailsIncludes: "c'est une égalité" },
  { hand: ["5", "6"], dealer: "A", rule: "S17", expected: "TIRER" },
  { hand: ["10", "6"], dealer: "10", surrender: "no", expected: "TIRER" },
  { hand: ["10", "2"], dealer: "3", expected: "TIRER" },
  { hand: ["10", "2"], dealer: "4", expected: "RESTER" },
  { hand: ["10", "3"], dealer: "6", expected: "RESTER" },
  { hand: ["5", "6"], dealer: "A", rule: "S17", expected: "TIRER" },
  { hand: ["5", "6"], dealer: "2", expected: "DOUBLER" },
  { hand: ["A", "7"], dealer: "2", expected: "RESTER" },
  { hand: ["A", "7"], dealer: "9", expected: "TIRER" },
  { hand: ["6", "6"], dealer: "A", expected: "TIRER" },
  { hand: ["8", "8"], dealer: "A", expected: "SÉPARER" },
  // Hard 9: double against dealer 3–6; otherwise hit.
  { hand: ["4", "5"], dealer: "2", expected: "TIRER" },
  { hand: ["4", "5"], dealer: "3", expected: "DOUBLER" },
  { hand: ["4", "5"], dealer: "4", expected: "DOUBLER" },
  { hand: ["4", "5"], dealer: "5", expected: "DOUBLER" },
  { hand: ["4", "5"], dealer: "6", expected: "DOUBLER" },
  { hand: ["4", "5"], dealer: "7", expected: "TIRER" },
  { hand: ["4", "5"], dealer: "A", expected: "TIRER" },

  // Soft totals: boundary checks for the six-deck reference chart.
  { hand: ["A", "2"], dealer: "5", expected: "DOUBLER" },
  { hand: ["A", "3"], dealer: "6", expected: "DOUBLER" },
  { hand: ["A", "4"], dealer: "4", expected: "DOUBLER" },
  { hand: ["A", "5"], dealer: "6", expected: "DOUBLER" },
  { hand: ["A", "6"], dealer: "3", expected: "DOUBLER" },
  { hand: ["A", "6"], dealer: "7", expected: "TIRER" },
  { hand: ["A", "7"], dealer: "3", rule: "S17", expected: "DOUBLER" },
  { hand: ["A", "7"], dealer: "8", expected: "RESTER" },
  { hand: ["A", "7"], dealer: "A", expected: "TIRER" },
  { hand: ["A", "8"], dealer: "6", rule: "S17", expected: "RESTER" },
  { hand: ["A", "9"], dealer: "A", expected: "RESTER" },

  // Pair decisions: DAS and dealer-upcard boundaries.
  { hand: ["2", "2"], dealer: "2", das: "yes", expected: "SÉPARER" },
  { hand: ["3", "3"], dealer: "3", das: "yes", expected: "SÉPARER" },
  { hand: ["4", "4"], dealer: "5", das: "yes", expected: "SÉPARER" },
  { hand: ["6", "6"], dealer: "2", das: "yes", expected: "SÉPARER" },
  { hand: ["6", "6"], dealer: "7", das: "yes", expected: "TIRER" },
  { hand: ["7", "7"], dealer: "7", expected: "SÉPARER" },
  { hand: ["7", "7"], dealer: "8", expected: "TIRER" },
  { hand: ["9", "9"], dealer: "7", expected: "RESTER" },
  { hand: ["9", "9"], dealer: "8", expected: "SÉPARER" },
  { hand: ["9", "9"], dealer: "A", expected: "RESTER" },
  { hand: ["A", "A"], dealer: "A", expected: "SÉPARER" },
  { hand: ["J", "K"], dealer: "6", expected: "RESTER" },

  // Three-card and longer hands: no split, double, or surrender after drawing.
  { hand: ["10", "2", "2"], dealer: "6", expected: "RESTER", expectedTotal: 14, expectedType: "Dure" },
  { hand: ["7", "3", "2"], dealer: "3", expected: "TIRER", expectedTotal: 12, expectedType: "Dure" },
  { hand: ["A", "2", "3"], dealer: "6", expected: "TIRER", expectedTotal: 16, expectedType: "Souple" },
  { hand: ["A", "A", "9"], dealer: "6", expected: "RESTER", expectedTotal: 21, expectedType: "Souple" },
  { hand: ["A", "A", "4", "4"], dealer: "6", expected: "RESTER", expectedTotal: 20, expectedType: "Souple" },
  { hand: ["A", "9", "5"], dealer: "6", expected: "RESTER", expectedTotal: 15, expectedType: "Dure" },
  { hand: ["A", "6", "9"], dealer: "10", expected: "TIRER", expectedTotal: 16, expectedType: "Dure" },
  { hand: ["A", "2", "4"], dealer: "4", expected: "TIRER", expectedTotal: 17, expectedType: "Souple" },
  { hand: ["10", "6", "2"], dealer: "10", expected: "RESTER", expectedTotal: 18, expectedType: "Dure" },
  { hand: ["10", "8", "5"], dealer: "6", expected: "DÉPASSÉ", expectedTotal: 23, expectedType: "Dure" },
  { hand: ["A", "6"], dealer: "4", expected: "DOUBLER", expectedTotal: 17, expectedType: "Souple" },
];

test("Le suivi des deux mains après séparation fonctionne", () => {
  const app = createApp(["8", "8"], "10");
  app.elements.get("startSplitBtn").click();
  assert.equal(app.elements.get("splitManager").hidden, false);
  assert.equal(app.elements.get("splitAces").disabled, true);
  assert.equal(app.elements.get("splitStatus").textContent.includes("deux mains"), true);
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 10");
  assert.match(app.elements.get("splitHand0Btn").textContent, /8\+2 \(10\)/);
  app.elements.get("splitHand1Btn").click();
  app.elements.get("newCard").value = "3";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 11");
  assert.equal(app.elements.get("splitHand1Btn").textContent.includes("active"), true);
});

test("Après séparation des As, chaque main reçoit une seule carte et reste", () => {
  const app = createApp(["A", "A"], "6");
  app.elements.get("startSplitBtn").click();
  app.elements.get("newCard").value = "10";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("action").textContent, "RESTER");
  assert.equal(app.elements.get("totalTag").textContent, "Total : 21");
  app.elements.get("newCard").value = "5";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 21");
  assert.match(app.elements.get("cardStatus").textContent, /Cette main est terminée/);
  app.elements.get("splitHand1Btn").click();
  app.elements.get("newCard").value = "9";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("action").textContent, "RESTER");
  assert.equal(app.elements.get("totalTag").textContent, "Total : 20");
});

test("Une main séparée ne peut pas être terminée avant sa deuxième carte", () => {
  const app = createApp(["8", "8"], "6");
  app.elements.get("startSplitBtn").click();
  assert.equal(app.elements.get("finishHandBtn").hidden, true);
  app.elements.get("finishHandBtn").click();
  assert.match(app.elements.get("cardStatus").textContent, /deuxième carte obligatoire/);
  app.elements.get("newCard").value = "9";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("finishHandBtn").hidden, false);
  app.elements.get("finishHandBtn").click();
  assert.match(app.elements.get("splitStatus").textContent, /Cette main est terminée/);
});

test("Une main d'As séparés doit recevoir sa carte avant toute fin", () => {
  const app = createApp(["A", "A"], "6");
  app.elements.get("startSplitBtn").click();
  assert.equal(app.elements.get("finishHandBtn").hidden, true);
  app.elements.get("finishHandBtn").click();
  assert.match(app.elements.get("cardStatus").textContent, /deuxième carte obligatoire/);
  app.elements.get("newCard").value = "10";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("action").textContent, "RESTER");
  assert.equal(app.elements.get("finishHandBtn").hidden, true);
});

test("Une main séparée peut être terminée et verrouillée", () => {
  const app = createApp(["8", "8"], "6");
  app.elements.get("startSplitBtn").click();
  app.elements.get("newCard").value = "9";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("action").textContent, "RESTER");
  app.elements.get("finishHandBtn").click();
  assert.match(app.elements.get("splitStatus").textContent, /Cette main est terminée/);
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 17");
  assert.match(app.elements.get("cardStatus").textContent, /main est terminée/);
});

test("Le doublement souple après séparation est accepté et se termine en une carte", () => {
  const app = createApp(["2", "2"], "6");
  app.elements.get("startSplitBtn").click();
  app.elements.get("newCard").value = "A";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("action").textContent, "DOUBLER");
  app.elements.get("finishHandBtn").click();
  app.elements.get("newCard").value = "5";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 18");
  assert.match(app.elements.get("splitStatus").textContent, /Cette main est terminée/);
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 18");
});

test("Un doublement après séparation se termine après une seule carte", () => {
  const app = createApp(["8", "8"], "6");
  app.elements.get("startSplitBtn").click();
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("action").textContent, "DOUBLER");
  app.elements.get("finishHandBtn").click();
  assert.match(app.elements.get("cardStatus").textContent, /Doublement confirmé/);
  app.elements.get("newCard").value = "5";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 15");
  assert.match(app.elements.get("splitStatus").textContent, /Cette main est terminée/);
  app.elements.get("newCard").value = "3";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 15");
});

test("Le doublement en attente peut être annulé sans supprimer la carte initiale", () => {
  const app = createApp(["8", "8"], "6");
  app.elements.get("startSplitBtn").click();
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("action").textContent, "DOUBLER");
  app.elements.get("finishHandBtn").click();
  app.elements.get("removeBtn").click();
  assert.match(app.elements.get("cardStatus").textContent, /Doublement annulé/);
  assert.equal(app.elements.get("totalTag").textContent, "Total : 10");
  app.elements.get("removeBtn").click();
  assert.match(app.elements.get("cardStatus").textContent, /Dernière carte retirée/);
  assert.equal(app.elements.get("totalTag").textContent, "Total : 8");
  app.elements.get("removeBtn").click();
  assert.match(app.elements.get("cardStatus").textContent, /carte initiale/);
  assert.equal(app.elements.get("totalTag").textContent, "Total : 8");
});

test("Une main issue d'une séparation ne peut pas être séparée à nouveau", () => {
  const app = createApp(["8", "8"], "6");
  app.elements.get("startSplitBtn").click();
  app.elements.get("newCard").value = "8";
  app.elements.get("addBtn").click();
  assert.notEqual(app.elements.get("action").textContent, "SÉPARER");
  assert.equal(app.elements.get("startSplitBtn").hidden, true);
});

test("Nouvelle main réinitialise le suivi des deux mains", () => {
  const app = createApp(["8", "8"], "6");
  app.elements.get("startSplitBtn").click();
  assert.equal(app.elements.get("splitManager").hidden, false);
  app.elements.get("resetBtn").click();
  assert.equal(app.elements.get("splitManager").hidden, true);
  assert.equal(app.elements.get("splitAces").disabled, false);
  assert.equal(app.elements.get("action").textContent, "AJOUTE TES CARTES");
  app.elements.get("newCard").value = "10";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 10");
});

test("Matrice exhaustive 2 et 3 cartes : 7982 décisions", () => {
  const dealers = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
  const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const hands = [];
  for (const first of ranks) {
    for (const second of ranks) hands.push([first, second]);
  }
  const value = card => card === "A" ? 11 : ["J", "Q", "K"].includes(card) ? 10 : Number(card);
  function expected(hand, dealerCard) {
    const dealer = value(dealerCard);
    if (hand.length === 2 && value(hand[0]) === value(hand[1])) {
      const rank = value(hand[0]);
      const split = rank === 11 || rank === 8 ||
        (rank === 9 && [2,3,4,5,6,8,9].includes(dealer)) ||
        (rank === 7 && dealer >= 2 && dealer <= 7) ||
        (rank === 6 && dealer >= 2 && dealer <= 6) ||
        (rank === 4 && [5,6].includes(dealer)) ||
        ([2,3].includes(rank) && dealer >= 2 && dealer <= 7);
      if (split) return "SÉPARER";
    }
    let total = hand.reduce((sum, card) => sum + value(card), 0);
    let aces = hand.filter(card => card === "A").length;
    while (total > 21 && aces > 0) { total -= 10; aces--; }
    if (hand.length === 2 && hand.includes("A") && hand.some(card => value(card) === 10)) return "BLACKJACK NATUREL";
    if (total > 21) return "DÉPASSÉ";
    if (total === 21) return "RESTER";
    const soft = hand.includes("A") && hand.reduce((sum, card) => sum + (card === "A" ? 1 : value(card)), 0) + 10 === total;
    if (soft) {
      if (total <= 14) return hand.length===2 && [5,6].includes(dealer) ? "DOUBLER" : "TIRER";
      if (total === 15 || total === 16) return hand.length===2 && dealer >= 4 && dealer <= 6 ? "DOUBLER" : "TIRER";
      if (total === 17) return hand.length===2 && dealer >= 3 && dealer <= 6 ? "DOUBLER" : "TIRER";
      if (total === 18) {
        if (hand.length===2 && dealer >= 3 && dealer <= 6) return "DOUBLER";
        return dealer>=3 && dealer<=6 || [2,7,8].includes(dealer) ? "RESTER" : "TIRER";
      }
      return "RESTER";
    }
    if (hand.length === 2 && total === 9 && dealer >= 3 && dealer <= 6) return "DOUBLER";
    if (hand.length === 2 && total === 10 && dealer >= 2 && dealer <= 9) return "DOUBLER";
    if (hand.length === 2 && total === 11 && dealer >= 2 && dealer <= 10) return "DOUBLER";
    if (total >= 17) return "RESTER";
    if (total >= 13 && total <= 16 && dealer >= 2 && dealer <= 6) return "RESTER";
    if (total === 12 && dealer >= 4 && dealer <= 6) return "RESTER";
    return "TIRER";
  }
  for (const hand of hands) {
    for (const dealer of dealers) {
      const result = createApp(hand, dealer);
      const context=hand.join("+")+" contre "+dealer;
      assert.equal(result.action, expected(hand, dealer), context);
      assert.ok(result.details.trim().length>0,"Explication absente : "+context);
      if(result.action==="DOUBLER"){
        assert.match(result.details,/Si le doublement n'est pas autorisé/,"Alternative de doublement absente : "+context);
      }
      if(result.action==="SÉPARER"){
        assert.match(result.details,/séparer cette paire/,"Explication de séparation absente : "+context);
      }
    }
  }
  for (let a=0;a<ranks.length;a++) {
    for (let b=a;b<ranks.length;b++) {
      for (let d=b;d<ranks.length;d++) {
        const hand=[ranks[a],ranks[b],ranks[d]];
        // A natural blackjack in the first two cards ends the hand; a third card cannot be dealt.
        if(hand[0]==="A"&&value(hand[1])===10)continue;
        for (const dealer of dealers) {
          const result=createApp(hand,dealer);
          const context=hand.join("+")+" contre "+dealer;
          assert.equal(result.action,expected(hand,dealer),context);
          assert.ok(result.details.trim().length>0,"Explication absente : "+context);
          assert.notEqual(result.action,"DOUBLER","Aucun doublement après trois cartes : "+context);
          assert.notEqual(result.action,"SÉPARER","Aucune séparation après trois cartes : "+context);
        }
      }
    }
  }
});

test("Les trois positions conservent chacune leur propre main", () => {
  const app = createApp(["8", "8"], "6");
  app.elements.get("startSplitBtn").click();
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  app.elements.get("spot1Btn").click();
  app.elements.get("newCard").value = "10";
  app.elements.get("addBtn").click();
  app.elements.get("newCard").value = "6";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 16");
  app.elements.get("spot2Btn").click();
  app.elements.get("newCard").value = "A";
  app.elements.get("addBtn").click();
  app.elements.get("newCard").value = "7";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 18");
  app.elements.get("spot0Btn").click();
  assert.equal(app.elements.get("splitManager").hidden, false);
  assert.equal(app.elements.get("totalTag").textContent, "Total : 10");
  assert.match(app.elements.get("spot0Btn").textContent, /8\+2=10/);
  app.elements.get("spot1Btn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 16");
  app.elements.get("spot2Btn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 18");
});

test("Réinitialiser une position ne supprime pas les autres", () => {
  const app = createApp(["10", "6"], "6");
  app.elements.get("spot1Btn").click();
  app.elements.get("newCard").value = "9";
  app.elements.get("addBtn").click();
  app.elements.get("resetBtn").click();
  app.elements.get("spot0Btn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 16");
  app.elements.get("spot1Btn").click();
  assert.equal(app.elements.get("action").textContent, "AJOUTE TES CARTES");
});

test("Le résumé des positions affiche les totaux et les mains terminées", () => {
  const app = createApp(["8", "8"], "6");
  app.elements.get("startSplitBtn").click();
  app.elements.get("newCard").value = "9";
  app.elements.get("addBtn").click();
  assert.match(app.elements.get("spot0Btn").textContent, /8\+9=17/);
  app.elements.get("finishHandBtn").click();
  assert.match(app.elements.get("spot0Btn").textContent, /8\+9=17 ✓/);
});

test("Réinitialiser toute la table efface les trois positions", () => {
  const app = createApp(["8", "8"], "6");
  app.elements.get("startSplitBtn").click();
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  app.elements.get("spot1Btn").click();
  app.elements.get("newCard").value = "10";
  app.elements.get("addBtn").click();
  app.elements.get("resetAllSpotsBtn").click();
  assert.equal(app.elements.get("splitManager").hidden, true);
  assert.match(app.elements.get("spot0Btn").textContent, /Position 1 · vide · active/);
  assert.match(app.elements.get("spot1Btn").textContent, /Position 2 · vide/);
  assert.match(app.elements.get("spot2Btn").textContent, /Position 3 · vide/);
  assert.match(app.elements.get("cardStatus").textContent, /trois positions ont été réinitialisées/);
});

test("Une main normale ne peut plus tirer après 21 ou dépassement", () => {
  const natural = createApp(["10", "A"], "6");
  natural.elements.get("newCard").value = "2";
  natural.elements.get("addBtn").click();
  assert.equal(natural.elements.get("totalTag").textContent, "Total : 21");
  assert.match(natural.elements.get("cardStatus").textContent, /Main terminée/);
  const bust = createApp(["10", "8", "5"], "6");
  bust.elements.get("newCard").value = "2";
  bust.elements.get("addBtn").click();
  assert.equal(bust.elements.get("totalTag").textContent, "Total : 23");
  assert.match(bust.elements.get("cardStatus").textContent, /Main terminée/);
});

test("Le mode manuel As séparés bloque toute troisième carte", () => {
  const app = createApp(["A", "9"], "6", { splitAces: "yes" });
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 20");
  assert.match(app.elements.get("cardStatus").textContent, /une seule carte supplémentaire/);
});

test("La session locale restaure les trois positions après rechargement", () => {
  const storage = {
    value: null,
    getItem() { return this.value; },
    setItem(key, value) { this.value = value; }
  };
  const first = createApp(["8", "8"], "6", { storage });
  first.elements.get("startSplitBtn").click();
  first.elements.get("newCard").value = "2";
  first.elements.get("addBtn").click();
  assert.equal(first.elements.get("action").textContent, "DOUBLER");
  first.elements.get("finishHandBtn").click();
  assert.match(first.elements.get("cardStatus").textContent, /Doublement confirmé/);
  first.elements.get("spot1Btn").click();
  first.elements.get("newCard").value = "10";
  first.elements.get("addBtn").click();
  first.elements.get("newCard").value = "6";
  first.elements.get("addBtn").click();
  first.elements.get("spot2Btn").click();
  first.elements.get("newCard").value = "A";
  first.elements.get("addBtn").click();
  first.elements.get("newCard").value = "7";
  first.elements.get("addBtn").click();

  const restored = createApp([], "2", { storage, restoreOnly: true });
  assert.equal(restored.elements.get("dealer").value, "6");
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 18");
  restored.elements.get("spot0Btn").click();
  assert.equal(restored.elements.get("splitManager").hidden, false);
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 10");
  assert.equal(restored.elements.get("finishHandBtn").disabled, true);
  assert.match(restored.elements.get("finishHandBtn").textContent, /Doublement confirmé/);
  restored.elements.get("newCard").value = "5";
  restored.elements.get("addBtn").click();
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 15");
  assert.match(restored.elements.get("splitStatus").textContent, /Cette main est terminée/);
  restored.elements.get("spot1Btn").click();
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 16");
});

test("L'application indique si la sauvegarde locale fonctionne", () => {
  const storage = { value: null, getItem() { return this.value; }, setItem(key, value) { this.value = value; } };
  const saved = createApp([], "6", { storage });
  assert.match(saved.elements.get("storageStatus").textContent, /Sauvegarde locale active/);
  const unavailable = createApp([], "6");
  assert.match(unavailable.elements.get("storageStatus").textContent, /Sauvegarde locale indisponible/);
});

test("Une session locale corrompue ne bloque pas le démarrage", () => {
  const storage = { getItem() { return "{bad json"; }, setItem() {} };
  const app = createApp([], "6", { storage, restoreOnly: true });
  assert.equal(app.elements.get("action").textContent, "AJOUTE TES CARTES");
});

test("Une session peut être exportée puis importée sur un autre appareil", () => {
  const source = createApp(["8", "8"], "6");
  source.elements.get("startSplitBtn").click();
  source.elements.get("newCard").value = "2";
  source.elements.get("addBtn").click();
  source.elements.get("spot1Btn").click();
  source.elements.get("newCard").value = "10";
  source.elements.get("addBtn").click();
  source.elements.get("newCard").value = "6";
  source.elements.get("addBtn").click();
  source.elements.get("exportBtn").click();
  const backup = source.elements.get("backupText").value;
  const parsed = JSON.parse(backup);
  assert.equal(parsed.schemaVersion, 1);
  assert.equal(parsed.activeSpot, 1);

  const target = createApp([], "2", { restoreOnly: true });
  target.elements.get("backupText").value = backup;
  target.elements.get("importBtn").click();
  assert.equal(target.elements.get("dealer").value, "6");
  assert.equal(target.elements.get("totalTag").textContent, "Total : 16");
  assert.match(target.elements.get("backupStatus").textContent, /importée avec succès/);
  target.elements.get("spot0Btn").click();
  assert.equal(target.elements.get("splitManager").hidden, false);
  assert.equal(target.elements.get("totalTag").textContent, "Total : 10");
});

test("Un refus du presse-papiers déclenche la sélection manuelle sur téléphone", async () => {
  const navigator = { clipboard: { writeText() { return Promise.reject(new Error("Accès refusé")); } } };
  const app = createApp(["10", "6"], "6", { navigator });
  app.elements.get("exportBtn").click();
  app.elements.get("copyBackupBtn").click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(app.elements.get("backupText").focused, true);
  assert.equal(app.elements.get("backupText").selected, true);
  assert.match(app.elements.get("backupStatus").textContent, /choisis Copier/);
});

test("La sauvegarde peut être sélectionnée pour copie sur téléphone", () => {
  const app = createApp(["10", "6"], "6");
  app.elements.get("exportBtn").click();
  assert.ok(app.elements.get("backupText").value.length > 0);
  app.elements.get("copyBackupBtn").click();
  assert.match(app.elements.get("backupStatus").textContent, /Texte sélectionné/);
});

test("Le bouton copie la sauvegarde lorsque le presse-papiers est disponible", async () => {
  let copied = "";
  const navigator = { clipboard: { writeText(value) { copied = value; return Promise.resolve(); } } };
  const app = createApp(["10", "6"], "6", { navigator });
  app.elements.get("exportBtn").click();
  app.elements.get("copyBackupBtn").click();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(copied.length > 0);
  assert.match(app.elements.get("backupStatus").textContent, /copiée dans le presse-papiers/);
});

test("Un import invalide ne modifie pas la session active", () => {
  const app = createApp(["10", "6"], "6");
  app.elements.get("backupText").value = "{ceci n'est pas du JSON";
  app.elements.get("importBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 16");
  assert.match(app.elements.get("backupStatus").textContent, /Import impossible/);
});

test("Les sauvegardes locales antérieures sans schemaVersion restent compatibles", () => {
  const storage = { value: null, getItem() { return this.value; }, setItem(key, value) { this.value = value; } };
  createApp(["10", "6"], "6", { storage });
  const oldFormat = JSON.parse(storage.value);
  delete oldFormat.schemaVersion;
  storage.value = JSON.stringify(oldFormat);
  const restored = createApp([], "2", { storage, restoreOnly: true });
  assert.equal(restored.elements.get("dealer").value, "6");
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 16");
});

test("Un export dont les deux cartes initiales ne correspondent pas est refusé", () => {
  const source = createApp(["8", "8"], "6");
  source.elements.get("startSplitBtn").click();
  source.elements.get("exportBtn").click();
  const backup = JSON.parse(source.elements.get("backupText").value);
  backup.spotStates[0].splitHands[1][0] = "9";
  const target = createApp(["10", "6"], "6");
  target.elements.get("backupText").value = JSON.stringify(backup);
  target.elements.get("importBtn").click();
  assert.equal(target.elements.get("totalTag").textContent, "Total : 16");
  assert.match(target.elements.get("backupStatus").textContent, /Import impossible/);
});

test("Un export incohérent entre main active et cartes est refusé", () => {
  const source = createApp(["8", "8"], "6");
  source.elements.get("startSplitBtn").click();
  source.elements.get("newCard").value = "2";
  source.elements.get("addBtn").click();
  source.elements.get("exportBtn").click();
  const backup = JSON.parse(source.elements.get("backupText").value);
  backup.spotStates[0].activeSplitHand = 1;
  const target = createApp(["10", "6"], "6");
  target.elements.get("backupText").value = JSON.stringify(backup);
  target.elements.get("importBtn").click();
  assert.equal(target.elements.get("totalTag").textContent, "Total : 16");
  assert.match(target.elements.get("backupStatus").textContent, /Import impossible/);
});

test("Un schema de sauvegarde inconnu est refusé sans changer la main", () => {
  const app = createApp(["10", "6"], "6");
  app.elements.get("backupText").value = JSON.stringify({
    schemaVersion: 99, activeSpot: 0, spotStates: [null, null, null], dealer: "A"
  });
  app.elements.get("importBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 16");
  assert.match(app.elements.get("backupStatus").textContent, /Import impossible/);
});

test("18 souple sur trois cartes reste contre 3 à 6 sans doublement possible", () => {
  const app = createApp(["A", "2", "5"], "4");
  assert.equal(app.action, "RESTER");
  const second = createApp(["A", "3", "4"], "6");
  assert.equal(second.action, "RESTER");
});

test("Les mains de quatre cartes sont réévaluées sans doublement ni séparation", () => {
  const scenarios = [
    { hand: ["A", "2", "2", "3"], dealer: "6", action: "RESTER", total: 18, type: "Souple" },
    { hand: ["A", "2", "3", "4"], dealer: "10", action: "RESTER", total: 20, type: "Souple" },
    { hand: ["A", "2", "3", "5"], dealer: "6", action: "RESTER", total: 21, type: "Souple" },
    { hand: ["10", "2", "2", "2"], dealer: "6", action: "RESTER", total: 16, type: "Dure" },
    { hand: ["10", "2", "2", "2"], dealer: "10", action: "TIRER", total: 16, type: "Dure" },
    { hand: ["2", "2", "2", "3"], dealer: "3", action: "TIRER", total: 9, type: "Dure" },
    { hand: ["5", "3", "2", "2"], dealer: "4", action: "RESTER", total: 12, type: "Dure" },
    { hand: ["10", "5", "3", "2"], dealer: "6", action: "RESTER", total: 20, type: "Dure" },
    { hand: ["A", "A", "4", "4"], dealer: "6", action: "RESTER", total: 20, type: "Souple" }
  ];
  for (const scenario of scenarios) {
    const result = createApp(scenario.hand, scenario.dealer);
    assert.equal(result.action, scenario.action, scenario.hand.join("+"));
    assert.equal(result.total, "Total : " + scenario.total);
    assert.equal(result.handType, "Type : " + scenario.type);
  }
});

test("Les mains de cinq cartes gèrent correctement les As et les totaux", () => {
  const scenarios = [
    { hand: ["A", "A", "2", "3", "4"], dealer: "6", action: "RESTER", total: 21, type: "Souple" },
    { hand: ["A", "2", "2", "2", "3"], dealer: "6", action: "RESTER", total: 20, type: "Souple" },
    { hand: ["A", "2", "3", "4", "2"], dealer: "4", action: "RESTER", total: 12, type: "Dure" },
    { hand: ["10", "2", "2", "2", "2"], dealer: "10", action: "RESTER", total: 18, type: "Dure" },
    { hand: ["2", "3", "2", "3", "4"], dealer: "6", action: "RESTER", total: 14, type: "Dure" },
    { hand: ["10", "2", "3", "4", "2"], dealer: "6", action: "RESTER", total: 21, type: "Dure" }
  ];
  for (const scenario of scenarios) {
    const result = createApp(scenario.hand, scenario.dealer);
    assert.equal(result.action, scenario.action, scenario.hand.join("+"));
    assert.equal(result.total, "Total : " + scenario.total);
    assert.equal(result.handType, "Type : " + scenario.type);
  }
});

test("Une main longue de onze As atteint 21 et se verrouille", () => {
  const app = createApp(Array(11).fill("A"), "6");
  assert.equal(app.total, "Total : 21");
  assert.equal((app.elements.get("spot0Btn").textContent.match(/A/g)||[]).length, 11);
  app.elements.get("newCard").value = "A";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 21");
  assert.match(app.elements.get("cardStatus").textContent, /Main terminée/);
  assert.equal((app.elements.get("spot0Btn").textContent.match(/A/g)||[]).length, 11);
});

test("Tous les identifiants DOM utilisés par le script existent et sont uniques", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size, "Identifiants HTML dupliqués");
  const references = [...html.matchAll(/\$\("([^"]+)"\)/g)].map(match => match[1]);
  for (const id of references) assert.ok(ids.includes(id), "Identifiant DOM absent : " + id);
  for (const id of ["spot0Btn","spot1Btn","spot2Btn","resetAllSpotsBtn","exportBtn","importBtn","copyBackupBtn"]) {
    assert.ok(ids.includes(id), "Contrôle de position ou de sauvegarde absent : " + id);
  }
});

test("Chaque bouton HTML possède un gestionnaire d'événement", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const buttons = [...html.matchAll(/<button[^>]*id="([^"]+)"/g)].map(match => match[1]);
  assert.ok(buttons.length > 0);
  for (const id of buttons) {
    assert.ok(html.includes('$("' + id + '").addEventListener('), "Bouton sans action : " + id);
  }
});

test("Les positions et les mains actives exposent leur état accessible", () => {
  const app = createApp(["8", "8"], "6");
  assert.equal(app.elements.get("spot0Btn").attributes["aria-pressed"], "true");
  assert.equal(app.elements.get("spot1Btn").attributes["aria-pressed"], "false");
  app.elements.get("spot1Btn").click();
  assert.equal(app.elements.get("spot1Btn").attributes["aria-pressed"], "true");
  app.elements.get("spot0Btn").click();
  app.elements.get("startSplitBtn").click();
  assert.equal(app.elements.get("splitHand0Btn").attributes["aria-pressed"], "true");
  app.elements.get("splitHand1Btn").click();
  assert.equal(app.elements.get("splitHand1Btn").attributes["aria-pressed"], "true");
});

test("Les messages de statut sont annoncés aux technologies d'assistance", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  for (const id of ["cardStatus","splitStatus","storageStatus","backupStatus"]) {
    const tag = html.match(new RegExp('<[^>]*id="' + id + '"[^>]*>'));
    assert.ok(tag, "Zone de statut absente : " + id);
    assert.match(tag[0], /role="status"/);
    assert.match(tag[0], /aria-live="polite"/);
  }
});

test("Chaque champ de saisie possède un libellé accessible", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const controls = [...html.matchAll(/<(select|input|textarea)[^>]*id="([^"]+)"/g)];
  assert.ok(controls.length > 0);
  for (const control of controls) {
    const id = control[2];
    const hasLabel = html.includes('for="' + id + '"');
    const hasAriaLabel = /aria-label=/.test(control[0]);
    assert.ok(hasLabel || hasAriaLabel, "Champ sans libellé : " + id);
  }
});

test("L'interface n'utilise pas d'évaluation dynamique ni d'injection HTML", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  assert.equal(html.includes("eval("), false);
  assert.equal(html.includes("new Function"), false);
  assert.equal(html.includes("innerHTML"), false);
  assert.equal(html.includes("document.write("), false);
});

test("Scénario complet : trois positions, séparation, doubles et transfert", () => {
  const app = createApp(["8", "8"], "6");
  app.elements.get("startSplitBtn").click();
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("action").textContent, "DOUBLER");
  app.elements.get("finishHandBtn").click();
  app.elements.get("newCard").value = "5";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 15");
  app.elements.get("splitHand1Btn").click();
  app.elements.get("newCard").value = "9";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("action").textContent, "RESTER");
  app.elements.get("finishHandBtn").click();

  app.elements.get("spot1Btn").click();
  app.elements.get("newCard").value = "10";
  app.elements.get("addBtn").click();
  app.elements.get("newCard").value = "6";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 16");

  app.elements.get("spot2Btn").click();
  app.elements.get("newCard").value = "A";
  app.elements.get("addBtn").click();
  app.elements.get("newCard").value = "7";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("action").textContent, "DOUBLER");
  app.elements.get("finishHandBtn").click();
  app.elements.get("newCard").value = "3";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 21");

  app.elements.get("exportBtn").click();
  const backup = app.elements.get("backupText").value;
  const restored = createApp([], "2", { restoreOnly: true });
  restored.elements.get("backupText").value = backup;
  restored.elements.get("importBtn").click();
  assert.equal(restored.elements.get("dealer").value, "6");
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 21");
  restored.elements.get("spot0Btn").click();
  assert.equal(restored.elements.get("splitManager").hidden, false);
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 17");
  restored.elements.get("splitHand0Btn").click();
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 15");
  restored.elements.get("spot1Btn").click();
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 16");
});

test("350 cellules sont comparées ; 315 correspondent directement au profil peek", () => {
  // Reference: PlayCorrect 6-deck S17, DAS, no surrender chart.
  const dealers = ["2","3","4","5","6","7","8","9","10","A"];
  const actions = { H:"TIRER", S:"RESTER", D:"DOUBLER", P:"SÉPARER" };
  const hardRows = {
    5:"HHHHHHHHHH", 6:"HHHHHHHHHH", 7:"HHHHHHHHHH", 8:"HHHHHHHHHH",
    9:"HDDDDHHHHH", 10:"DDDDDDDDHH", 11:"DDDDDDDDDH",
    12:"HHSSSHHHHH", 13:"SSSSSHHHHH", 14:"SSSSSHHHHH",
    15:"SSSSSHHHHH", 16:"SSSSSHHHHH",
    17:"SSSSSSSSSS", 18:"SSSSSSSSSS", 19:"SSSSSSSSSS",
    20:"SSSSSSSSSS", 21:"SSSSSSSSSS"
  };
  const hardHands = {
    5:["2","3"],6:["2","4"],7:["2","5"],8:["3","5"],9:["4","5"],
    10:["4","6"],11:["5","6"],12:["5","7"],13:["6","7"],14:["6","8"],
    15:["7","8"],16:["7","9"],17:["7","10"],18:["8","10"],
    19:["9","10"],20:["10","J"],21:["10","5","6"]
  };
  const softRows = {
    2:"HHHDDHHHHH",3:"HHHDDHHHHH",4:"HHDDDHHHHH",
    5:"HHDDDHHHHH",6:"HDDDDHHHHH",7:"SDDDDSSHHH",
    8:"SSSSSSSSSS",9:"SSSSSSSSSS"
  };
  const pairRows = {
    A:"PPPPPPPPPP",10:"SSSSSSSSSS",9:"PPPPPSPPSS",
    8:"PPPPPPPPPP",7:"PPPPPPHHHH",6:"PPPPPHHHHH",
    5:"DDDDDDDDHH",4:"HHHPPHHHHH",3:"PPPPPPHHHH",2:"PPPPPPHHHH"
  };
  let checked=0,directlyComparable=0,aceComparisons=0;
  for(const [total,row] of Object.entries(hardRows)){
    for(let i=0;i<dealers.length;i++){
      const result=createApp(hardHands[total],dealers[i]);
      assert.equal(result.action,actions[row[i]],"Hard "+total+" vs "+dealers[i]);
      checked++;if(dealers[i]==="A")aceComparisons++;else directlyComparable++;
    }
  }
  for(const [soft,row] of Object.entries(softRows)){
    for(let i=0;i<dealers.length;i++){
      const result=createApp(["A",String(Number(soft))],dealers[i]);
      assert.equal(result.action,actions[row[i]],"Soft A"+soft+" vs "+dealers[i]);
      checked++;if(dealers[i]==="A")aceComparisons++;else directlyComparable++;
    }
  }
  const pairHands={A:["A","A"],10:["10","10"],9:["9","9"],8:["8","8"],7:["7","7"],6:["6","6"],5:["5","5"],4:["4","4"],3:["3","3"],2:["2","2"]};
  for(const [rank,row] of Object.entries(pairRows)){
    for(let i=0;i<dealers.length;i++){
      const result=createApp(pairHands[rank],dealers[i]);
      assert.equal(result.action,actions[row[i]],"Pair "+rank+" vs "+dealers[i]);
      checked++;if(dealers[i]==="A")aceComparisons++;else directlyComparable++;
    }
  }
  assert.equal(checked,350);
  assert.equal(directlyComparable,315);
  assert.equal(aceComparisons,35);
});

test("Une paire reçue après séparation ne propose jamais une deuxième séparation", () => {
  const eights = createApp(["8", "8"], "6");
  eights.elements.get("startSplitBtn").click();
  eights.elements.get("newCard").value = "8";
  eights.elements.get("addBtn").click();
  assert.equal(eights.elements.get("action").textContent, "RESTER");
  assert.doesNotMatch(eights.elements.get("details").textContent, /recommande de séparer/);
  assert.equal(eights.elements.get("startSplitBtn").hidden, true);

  const twos = createApp(["2", "2"], "6");
  twos.elements.get("startSplitBtn").click();
  twos.elements.get("newCard").value = "2";
  twos.elements.get("addBtn").click();
  assert.equal(twos.elements.get("action").textContent, "TIRER");
});

test("Le doublement d'une main normale exige une confirmation et une seule carte", () => {
  const app = createApp(["5", "6"], "6");
  assert.equal(app.elements.get("action").textContent, "DOUBLER");
  assert.equal(app.elements.get("finishHandBtn").hidden, false);
  assert.equal(app.elements.get("finishHandBtn").textContent, "Confirmer le doublement");
  app.elements.get("finishHandBtn").click();
  assert.equal(app.elements.get("finishHandBtn").disabled, true);
  assert.match(app.elements.get("cardStatus").textContent, /ajoute exactement une carte/);
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 13");
  assert.equal(app.elements.get("action").textContent, "RESTER");
  assert.equal(app.elements.get("finishHandBtn").hidden, true);
  app.elements.get("newCard").value = "4";
  app.elements.get("addBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 13");
  assert.match(app.elements.get("cardStatus").textContent, /Doublement terminé/);
});

test("Le libellé du bouton distingue le retrait de carte et l'annulation du doublement", () => {
  const normal = createApp(["5", "6"], "6");
  assert.equal(normal.elements.get("removeBtn").textContent, "Retirer la dernière carte");
  normal.elements.get("finishHandBtn").click();
  assert.equal(normal.elements.get("removeBtn").textContent, "Annuler le doublement");
  normal.elements.get("removeBtn").click();
  assert.equal(normal.elements.get("removeBtn").textContent, "Retirer la dernière carte");

  const split = createApp(["2", "2"], "6");
  split.elements.get("startSplitBtn").click();
  split.elements.get("newCard").value = "9";
  split.elements.get("addBtn").click();
  split.elements.get("finishHandBtn").click();
  assert.equal(split.elements.get("removeBtn").textContent, "Annuler le doublement");
  split.elements.get("removeBtn").click();
  assert.equal(split.elements.get("removeBtn").textContent, "Retirer la dernière carte");
});

test("Le doublement normal peut être annulé avant la carte puis corrigé après", () => {
  const app = createApp(["5", "6"], "6");
  app.elements.get("finishHandBtn").click();
  app.elements.get("removeBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 11");
  assert.equal(app.elements.get("action").textContent, "DOUBLER");
  assert.equal(app.elements.get("finishHandBtn").hidden, false);
  app.elements.get("finishHandBtn").click();
  app.elements.get("newCard").value = "2";
  app.elements.get("addBtn").click();
  app.elements.get("removeBtn").click();
  assert.equal(app.elements.get("totalTag").textContent, "Total : 11");
  assert.equal(app.elements.get("action").textContent, "DOUBLER");
});

test("Le transfert JSON conserve un doublement normal en attente puis terminé", () => {
  const source = createApp(["5", "6"], "6");
  source.elements.get("finishHandBtn").click();
  source.elements.get("exportBtn").click();
  const target = createApp([], "2", { restoreOnly: true });
  target.elements.get("backupText").value = source.elements.get("backupText").value;
  target.elements.get("importBtn").click();
  assert.equal(target.elements.get("finishHandBtn").disabled, true);
  target.elements.get("newCard").value = "2";
  target.elements.get("addBtn").click();
  target.elements.get("exportBtn").click();

  const finalRestore = createApp([], "2", { restoreOnly: true });
  finalRestore.elements.get("backupText").value = target.elements.get("backupText").value;
  finalRestore.elements.get("importBtn").click();
  assert.equal(finalRestore.elements.get("totalTag").textContent, "Total : 13");
  assert.equal(finalRestore.elements.get("action").textContent, "RESTER");
  finalRestore.elements.get("newCard").value = "4";
  finalRestore.elements.get("addBtn").click();
  assert.equal(finalRestore.elements.get("totalTag").textContent, "Total : 13");
});

test("Une sauvegarde ne peut pas déclarer un doublement en attente avec une seule carte", () => {
  const source = createApp(["5", "6"], "6");
  source.elements.get("exportBtn").click();
  const backup = JSON.parse(source.elements.get("backupText").value);
  backup.spotStates[0].cards = ["5"];
  backup.spotStates[0].normalDoublePending = true;
  const target = createApp(["10", "6"], "6");
  target.elements.get("backupText").value = JSON.stringify(backup);
  target.elements.get("importBtn").click();
  assert.equal(target.elements.get("totalTag").textContent, "Total : 16");
  assert.match(target.elements.get("backupStatus").textContent, /Import impossible/);
});

test("Le doublement normal en attente et terminé est sauvegardé puis restauré", () => {
  const storage = { value: null, getItem() { return this.value; }, setItem(key, value) { this.value = value; } };
  const app = createApp(["5", "6"], "6", { storage });
  app.elements.get("finishHandBtn").click();
  const pending = createApp([], "2", { storage, restoreOnly: true });
  assert.equal(pending.elements.get("action").textContent, "DOUBLER");
  assert.equal(pending.elements.get("finishHandBtn").disabled, true);
  pending.elements.get("newCard").value = "2";
  pending.elements.get("addBtn").click();
  const restored = createApp([], "2", { storage, restoreOnly: true });
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 13");
  assert.equal(restored.elements.get("action").textContent, "RESTER");
  restored.elements.get("newCard").value = "4";
  restored.elements.get("addBtn").click();
  assert.equal(restored.elements.get("totalTag").textContent, "Total : 13");
});

for (const scenario of cases) {
  test(`${scenario.hand.join("+")} contre ${scenario.dealer} → ${scenario.expected}`, () => {
    const result = createApp(scenario.hand, scenario.dealer, { das: scenario.das, rule: scenario.rule, surrender: scenario.surrender, resetAfter: scenario.resetAfter, splitAces: scenario.splitAces });
    assert.equal(result.action, scenario.expected);
    if (scenario.expectedDetailsIncludes) {
      assert.ok(result.details.includes(scenario.expectedDetailsIncludes));
    }
    if (scenario.expectedDetailsExcludes) {
      assert.ok(!result.details.includes(scenario.expectedDetailsExcludes));
    }
    if (scenario.expectedTotal !== undefined) {
      assert.equal(result.total, "Total : " + scenario.expectedTotal);
      assert.equal(result.handType, "Type : " + scenario.expectedType);
    }
  });
}


test("La version applicative est synchronisée en 6.0.0", () => {
  const packageInfo = require("../package.json");
  assert.equal(packageInfo.version, "6.0.0");
});

test("Le guide explique le suivi des positions et les actions après séparation", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  assert.match(html, /Choisis une position parmi les trois/);
  assert.match(html, /confirme le doublement puis ajoute exactement une carte/);
  assert.match(html, /Réinitialiser les 3 positions/);
  assert.match(html, /Terminer cette main/);
});

test("Le profil de règles est verrouillé sur NetEnt Classic Blackjack Touch", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  assert.match(html, /6 paquets/);
  assert.match(html, /blackjack 3:2/);
  assert.match(html, /jusqu'à trois emplacements de pari/);
  assert.match(html, /suit les deux mains après séparation/);
  assert.ok(html.includes("Perfect Pairs et 21+3 ne sont pas analysés"));
  assert.ok(html.includes("L’abandon n’est pas proposé dans le profil de règles utilisé."));
  assert.ok(html.includes("Aide à la stratégie de base uniquement"));
  assert.ok(html.includes("le moment du contrôle avec un As n'est pas explicite"));
  assert.ok(html.includes("pas de comptage de cartes"));
  assert.ok(html.includes("de calcul de probabilités, de mises ou de gains"));


  assert.match(html, /tous les 17 \(S17\)/);
  assert.match(html, /assurance 2:1/);
  assert.match(html, /une séparation par emplacement/);
  assert.match(html, /remélangées avant chaque manche/);
  assert.match(html, /splitAces/);
  assert.doesNotMatch(html, /id="dealerRule"|id="das"|id="surrender"/);
  assert.doesNotMatch(html, /H17|DAS inconnu|ABANDONNER/);
});
