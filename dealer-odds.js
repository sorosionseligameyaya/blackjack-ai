"use strict";

const DEALER_VALID_CARDS = new Set(["A","2","3","4","5","6","7","8","9","10","J","Q","K"]);
const OUTCOMES = ["17","18","19","20","21","BUST"];

function dealerCardValue(card) {
  if (card === "A") return 1;
  if (["10","J","Q","K"].includes(card)) return 10;
  return Number(card);
}

function addDealerCardState(hardTotal, aceCount, card) {
  return {
    hardTotal: hardTotal + dealerCardValue(card),
    aceCount: aceCount + (card === "A" ? 1 : 0)
  };
}

function dealerHandTotal(hardTotal, aceCount) {
  const soft = aceCount > 0 && hardTotal + 10 <= 21;
  return { total: soft ? hardTotal + 10 : hardTotal, soft };
}

function dealerTerminalOutcome(total) {
  const result = Array(6).fill(0);
  result[total > 21 ? 5 : total - 17] = 1;
  return result;
}

function calculateDealerBust(options = {}) {
  const rules = options.rules;
  const playerCards = options.playerCards === undefined ? [] : options.playerCards;
  const otherVisibleCards = options.otherVisibleCards === undefined ? [] : options.otherVisibleCards;
  const dealerCard = options.dealerCard;

  if (!rules || !Number.isInteger(rules.decks) || rules.decks < 1 ||
      typeof rules.dealerHitsSoft17 !== "boolean" ||
      !Array.isArray(playerCards) || !Array.isArray(otherVisibleCards) ||
      !DEALER_VALID_CARDS.has(dealerCard) ||
      playerCards.some(card => !DEALER_VALID_CARDS.has(card)) ||
      otherVisibleCards.some(card => !DEALER_VALID_CARDS.has(card))) {
    return { available: false, message: "Données insuffisantes ou invalides pour estimer le risque du croupier." };
  }

  const counts = Array(10).fill(0);
  for (let i = 0; i < 9; i++) counts[i] = rules.decks * 4;
  counts[9] = rules.decks * 16;

  const category = card => card === "A" ? 0 :
    ["J","Q","K","10"].includes(card) ? 9 : Number(card) - 1;

  const visible = playerCards.concat(otherVisibleCards, dealerCard);
  for (const card of visible) {
    const index = category(card);
    counts[index]--;
    if (counts[index] < 0) {
      return { available: false, message: "Composition visible impossible pour le nombre de paquets configuré." };
    }
  }

  const memo = new Map();
  function drawToDealer(remaining, hardTotal, aceCount) {
    const { total, soft } = dealerHandTotal(hardTotal, aceCount);
    if (total > 21) return dealerTerminalOutcome(total);
    if (total > 17 || (total === 17 && (!soft || !rules.dealerHitsSoft17))) {
      return dealerTerminalOutcome(total);
    }

    const key = remaining.join(",") + "|" + hardTotal + "|" + aceCount;
    if (memo.has(key)) return memo.get(key);
    const cardsLeft = remaining.reduce((sum, count) => sum + count, 0);
    if (cardsLeft <= 0) return dealerTerminalOutcome(total);

    const result = Array(6).fill(0);
    for (let i = 0; i < remaining.length; i++) {
      const count = remaining[i];
      if (!count) continue;
      const next = remaining.slice();
      next[i]--;
      const card = i === 0 ? "A" : i === 9 ? "10" : String(i + 1);
      const hand = addDealerCardState(hardTotal, aceCount, card);
      const branch = drawToDealer(next, hand.hardTotal, hand.aceCount);
      const weight = count / cardsLeft;
      for (let j = 0; j < result.length; j++) result[j] += weight * branch[j];
    }
    memo.set(key, result);
    return result;
  }

  const up = addDealerCardState(0, 0, dealerCard);
  const cardsLeft = counts.reduce((sum, count) => sum + count, 0);
  if (cardsLeft <= 0) return { available: false, message: "Aucune carte disponible pour compléter le sabot." };

  const distribution = Array(6).fill(0);
  for (let i = 0; i < counts.length; i++) {
    const count = counts[i];
    if (!count) continue;
    const next = counts.slice();
    next[i]--;
    const holeCard = i === 0 ? "A" : i === 9 ? "10" : String(i + 1);
    const hand = addDealerCardState(up.hardTotal, up.aceCount, holeCard);
    const branch = drawToDealer(next, hand.hardTotal, hand.aceCount);
    const weight = count / cardsLeft;
    for (let j = 0; j < distribution.length; j++) distribution[j] += weight * branch[j];
  }

  const outcomes = Object.fromEntries(OUTCOMES.map((label, index) => [label, distribution[index]]));
  return {
    available: true,
    probability: outcomes.BUST,
    percentage: outcomes.BUST * 100,
    distribution: outcomes,
    cardsRemaining: cardsLeft,
    profile: rules.dealerHitsSoft17 ? "H17" : "S17",
    message: "Répartition théorique des résultats du croupier selon les cartes visibles et le profil " +
      (rules.dealerHitsSoft17 ? "H17" : "S17") + "."
  };
}

function calculateStandOutcome(options = {}) {
  const playerCards = options.playerCards;
  const visiblePlayerCards = options.visiblePlayerCards === undefined
    ? playerCards
    : options.visiblePlayerCards;
  if (!Array.isArray(playerCards) || playerCards.length === 0 ||
      playerCards.some(card => !DEALER_VALID_CARDS.has(card)) ||
      !Array.isArray(visiblePlayerCards) ||
      visiblePlayerCards.some(card => !DEALER_VALID_CARDS.has(card))) {
    return { available: false, message: "Cartes du joueur invalides pour calculer le résultat en restant." };
  }

  let hardTotal = 0;
  let aceCount = 0;
  for (const card of playerCards) {
    hardTotal += dealerCardValue(card);
    if (card === "A") aceCount++;
  }
  const total = dealerHandTotal(hardTotal, aceCount).total;
  const dealer = options.dealerResult && options.dealerResult.available
    ? options.dealerResult
    : calculateDealerBust({
        playerCards: visiblePlayerCards,
        otherVisibleCards: options.otherVisibleCards,
        dealerCard: options.dealerCard,
        rules: options.rules
      });
  if (!dealer.available) return dealer;

  let win = 0, push = 0, lose = 0;
  if (total > 21) {
    lose = 1;
  } else {
    for (const [outcome, probability] of Object.entries(dealer.distribution)) {
      if (outcome === "BUST" || Number(outcome) < total) win += probability;
      else if (Number(outcome) === total) push += probability;
      else lose += probability;
    }
  }
  return {
    available: true,
    playerTotal: total,
    win,
    push,
    lose,
    winPercentage: win * 100,
    pushPercentage: push * 100,
    losePercentage: lose * 100,
    message: "Résultat théorique si le joueur reste sur son total."
  };
}

const DealerOdds = { calculateDealerBust, calculateStandOutcome };
if (typeof module !== "undefined" && module.exports) module.exports = DealerOdds;
if (typeof window !== "undefined") window.DealerOdds = DealerOdds;
