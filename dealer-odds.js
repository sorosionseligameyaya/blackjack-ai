"use strict";

const VALID = new Set(["A","2","3","4","5","6","7","8","9","10","J","Q","K"]);

function value(card) {
  if (card === "A") return 1;
  if (["10","J","Q","K"].includes(card)) return 10;
  return Number(card);
}

function addCard(hardTotal, aceCount, card) {
  return {
    hardTotal: hardTotal + value(card),
    aceCount: aceCount + (card === "A" ? 1 : 0)
  };
}

function handTotal(hardTotal, aceCount) {
  const soft = aceCount > 0 && hardTotal + 10 <= 21;
  return { total: soft ? hardTotal + 10 : hardTotal, soft };
}

function calculateDealerBust(options = {}) {
  const rules = options.rules;
  const playerCards = options.playerCards === undefined ? [] : options.playerCards;
  const otherVisibleCards = options.otherVisibleCards === undefined ? [] : options.otherVisibleCards;
  const dealerCard = options.dealerCard;

  if (!rules || !Number.isInteger(rules.decks) || rules.decks < 1 ||
      typeof rules.dealerHitsSoft17 !== "boolean" ||
      !Array.isArray(playerCards) || !Array.isArray(otherVisibleCards) ||
      !VALID.has(dealerCard) ||
      playerCards.some(card => !VALID.has(card)) ||
      otherVisibleCards.some(card => !VALID.has(card))) {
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
    const { total, soft } = handTotal(hardTotal, aceCount);
    if (total > 21) return 1;
    if (total > 17 || (total === 17 && (!soft || !rules.dealerHitsSoft17))) return 0;

    const key = remaining.join(",") + "|" + hardTotal + "|" + aceCount;
    if (memo.has(key)) return memo.get(key);
    const cardsLeft = remaining.reduce((sum, count) => sum + count, 0);
    if (cardsLeft <= 0) return 0;

    let bust = 0;
    for (let i = 0; i < remaining.length; i++) {
      const count = remaining[i];
      if (!count) continue;
      const next = remaining.slice();
      next[i]--;
      const card = i === 0 ? "A" : i === 9 ? "10" : String(i + 1);
      const hand = addCard(hardTotal, aceCount, card);
      bust += (count / cardsLeft) * drawToDealer(next, hand.hardTotal, hand.aceCount);
    }
    memo.set(key, bust);
    return bust;
  }

  const up = addCard(0, 0, dealerCard);
  const cardsLeft = counts.reduce((sum, count) => sum + count, 0);
  if (cardsLeft <= 0) return { available: false, message: "Aucune carte disponible pour compléter le sabot." };

  let probability = 0;
  for (let i = 0; i < counts.length; i++) {
    const count = counts[i];
    if (!count) continue;
    const next = counts.slice();
    next[i]--;
    const holeCard = i === 0 ? "A" : i === 9 ? "10" : String(i + 1);
    const hand = addCard(up.hardTotal, up.aceCount, holeCard);
    probability += (count / cardsLeft) * drawToDealer(next, hand.hardTotal, hand.aceCount);
  }

  return {
    available: true,
    probability,
    percentage: probability * 100,
    cardsRemaining: cardsLeft,
    profile: rules.dealerHitsSoft17 ? "H17" : "S17",
    message: "Probabilité théorique que le croupier dépasse 21, selon les cartes visibles et le profil " +
      (rules.dealerHitsSoft17 ? "H17" : "S17") + "."
  };
}

const DealerOdds = { calculateDealerBust };
if (typeof module !== "undefined" && module.exports) module.exports = DealerOdds;
if (typeof window !== "undefined") window.DealerOdds = DealerOdds;
