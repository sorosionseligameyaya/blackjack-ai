"use strict";

const SplitBlackjackRules = typeof module !== "undefined" && module.exports ? require("./rules") : window.BlackjackRules;

const SPLIT_VALID_CARDS = new Set(["A","2","3","4","5","6","7","8","9","10","J","Q","K"]);

function value(card) {
  if (card === "A") return 11;
  if (["J","Q","K"].includes(card)) return 10;
  return Number(card);
}

function total(cards) {
  let sum = cards.reduce((acc, card) => acc + value(card), 0);
  let aces = cards.filter(card => card === "A").length;
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces--;
  }
  return sum;
}

function hasValidShoeComposition(hands, rules = SplitBlackjackRules) {
  if (!rules || !Number.isInteger(rules.decks) || rules.decks < 1) return false;
  const counts = new Map();
  for (const hand of hands) {
    if (!hand || !Array.isArray(hand.cards)) return false;
    for (const card of hand.cards) {
      counts.set(card, (counts.get(card) || 0) + 1);
      if (counts.get(card) > rules.decks * 4) return false;
    }
  }
  return true;
}

function hasCardCapacity(state, card, rules = SplitBlackjackRules) {
  const count = state.hands.reduce(
    (sum, hand) => sum + hand.cards.filter(item => item === card).length, 0
  );
  return Number.isInteger(rules?.decks) && rules.decks >= 1 && count < rules.decks * 4;
}

function isValidState(state, rules = SplitBlackjackRules) {
  if (!state || typeof state !== "object" ||
      !Array.isArray(state.originalCards) || state.originalCards.length !== 2 ||
      state.originalCards.some(card => !SPLIT_VALID_CARDS.has(card)) ||
      !Array.isArray(state.hands) || state.hands.length !== 2 ||
      typeof state.splitAces !== "boolean") return false;

  if (value(state.originalCards[0]) !== value(state.originalCards[1])) return false;
  const aces = state.originalCards[0] === "A" && state.originalCards[1] === "A";
  if (state.splitAces !== aces) return false;

  if (!hasValidShoeComposition(state.hands, rules)) return false;

  return state.hands.every((hand, index) => {
    if (!hand || typeof hand !== "object" ||
        !Array.isArray(hand.cards) || hand.cards.length < 1 || hand.cards.length > 12 ||
        hand.cards.some(card => !SPLIT_VALID_CARDS.has(card)) ||
        hand.cards[0] !== state.originalCards[index] ||
        typeof hand.locked !== "boolean") return false;

    if (state.splitAces) {
      return hand.cards.length <= 2 && hand.locked === (hand.cards.length === 2);
    }
    return total(hand.cards) < 21 || hand.locked;
  });
}

function invalidState() {
  return { ok: false, error: "État des mains séparées invalide." };
}

function createSplitHands(cards) {
  if (!Array.isArray(cards) || cards.length !== 2 ||
      cards.some(card => !SPLIT_VALID_CARDS.has(card)) ||
      value(cards[0]) !== value(cards[1])) {
    return { ok: false, error: "La séparation exige exactement deux cartes de même valeur." };
  }

  return {
    ok: true,
    state: {
      originalCards: cards.slice(),
      splitAces: cards[0] === "A" && cards[1] === "A",
      hands: [
        { cards: [cards[0]], locked: false },
        { cards: [cards[1]], locked: false }
      ]
    }
  };
}

function addCardToSplitHand(state, index, card, rules = SplitBlackjackRules) {
  if (!isValidState(state, rules) || ![0, 1].includes(index) || !SPLIT_VALID_CARDS.has(card)) {
    return !isValidState(state, rules) ? invalidState() :
      { ok: false, error: "Carte ou main invalide." };
  }

  const hand = state.hands[index];
  if (hand.locked) return { ok: false, error: "Cette main est déjà terminée." };
  if (!hasCardCapacity(state, card, rules)) {
    return { ok: false, error: "Carte indisponible : le nombre de cartes de ce rang dépasse le sabot configuré." };
  }
  if (state.splitAces && hand.cards.length >= 2) {
    return { ok: false, error: "Après séparation des As, une seule carte supplémentaire est autorisée." };
  }
  if (hand.cards.length >= 12 || total(hand.cards) >= 21) {
    return { ok: false, error: "Cette main ne peut plus recevoir de carte." };
  }

  const next = {
    originalCards: state.originalCards.slice(),
    splitAces: state.splitAces,
    hands: state.hands.map((item, i) => ({
      cards: i === index ? item.cards.concat(card) : item.cards.slice(),
      locked: item.locked
    }))
  };
  const updated = next.hands[index];
  if (next.splitAces || total(updated.cards) >= 21) updated.locked = true;

  return {
    ok: true,
    state: next,
    message: next.splitAces
      ? "Carte reçue : cette main d’As est terminée."
      : updated.locked
        ? "21 ou plus : cette main est terminée."
        : "Carte ajoutée à la main sélectionnée."
  };
}

function doubleSplitHand(state, index, card, rules = SplitBlackjackRules) {
  if (!isValidState(state, rules)) return invalidState();
  if (![0, 1].includes(index) || !SPLIT_VALID_CARDS.has(card)) {
    return { ok: false, error: "Carte ou main invalide." };
  }
  if (!rules || rules.doubleOnFirstTwoCards !== true || rules.doubleAfterSplit !== true) {
    return { ok: false, error: "Le doublement après séparation n'est pas autorisé par le profil de règles." };
  }
  const hand = state.hands[index];
  if (hand.locked) return { ok: false, error: "Cette main est déjà terminée." };
  if (!hasCardCapacity(state, card, rules)) {
    return { ok: false, error: "Carte indisponible : le nombre de cartes de ce rang dépasse le sabot configuré." };
  }
  if (state.splitAces) return { ok: false, error: "Le doublement est interdit après séparation des As." };
  if (hand.cards.length !== 2) return { ok: false, error: "Le doublement exige exactement deux cartes dans cette main." };

  const next = {
    originalCards: state.originalCards.slice(),
    splitAces: state.splitAces,
    hands: state.hands.map((item, i) => ({
      cards: i === index ? item.cards.concat(card) : item.cards.slice(),
      locked: i === index ? true : item.locked
    }))
  };
  return {
    ok: true,
    state: next,
    message: "Doublement enregistré : une seule carte supplémentaire a été ajoutée et la main est terminée."
  };
}

function standSplitHand(state, index) {
  if (!isValidState(state)) return invalidState();
  if (![0, 1].includes(index)) return { ok: false, error: "Carte ou main invalide." };
  const hand = state.hands[index];
  if (hand.locked) return { ok: false, error: "Cette main est déjà terminée." };
  if (state.splitAces) return { ok: false, error: "Après séparation des As, la main se termine automatiquement après sa carte unique." };
  if (hand.cards.length < 2) return { ok: false, error: "Ajoute d'abord la deuxième carte de cette main avant de terminer ton tour." };

  const next = {
    originalCards: state.originalCards.slice(),
    splitAces: state.splitAces,
    hands: state.hands.map((item, i) => ({
      cards: item.cards.slice(),
      locked: i === index ? true : item.locked
    }))
  };
  return { ok: true, state: next, message: "Main terminée : le joueur reste sur ce total." };
}

function removeLastCard(state, index) {
  if (!isValidState(state)) return invalidState();
  if (![0, 1].includes(index)) return { ok: false, error: "Carte ou main invalide." };
  if (state.hands[index].cards.length <= 1) {
    return { ok: false, error: "Aucune carte ajoutée à retirer." };
  }

  const next = {
    originalCards: state.originalCards.slice(),
    splitAces: state.splitAces,
    hands: state.hands.map((hand, i) => ({
      cards: i === index ? hand.cards.slice(0, -1) : hand.cards.slice(),
      locked: i === index ? false : hand.locked
    }))
  };
  return { ok: true, state: next };
}

const SplitHands = { createSplitHands, addCardToSplitHand, doubleSplitHand, standSplitHand, removeLastCard };
if (typeof module !== "undefined" && module.exports) module.exports = SplitHands;
if (typeof window !== "undefined") window.SplitHands = SplitHands;
