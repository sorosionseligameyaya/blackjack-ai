"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("dealer odds remains correct when the page defines its own addCard function", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "dealer-odds.js"), "utf8");
  const browserContext = { window: {} };

  // Simulate the global function declared by the page's card-entry interface.
  vm.runInNewContext(source + "\nfunction addCard() { return undefined; }", browserContext);

  const odds = browserContext.window.DealerOdds.calculateDealerBust({
    playerCards: ["7", "2"],
    otherVisibleCards: [],
    dealerCard: "6",
    rules: { decks: 6, dealerHitsSoft17: false }
  });

  assert.equal(odds.available, true);
  const sum = Object.values(odds.distribution).reduce((total, probability) => total + probability, 0);
  assert.ok(Math.abs(sum - 1) < 1e-10);

  const stand = browserContext.window.DealerOdds.calculateStandOutcome({
    playerCards: ["7", "2"],
    visiblePlayerCards: ["7", "2"],
    dealerCard: "6",
    rules: { decks: 6, dealerHitsSoft17: false },
    dealerResult: odds
  });
  assert.equal(stand.available, true);
  assert.equal(stand.playerTotal, 9);
});
