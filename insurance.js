"use strict";

const InsuranceCards = new Set(["A","2","3","4","5","6","7","8","9","10","J","Q","K"]);

function ratio(value) {
  if (typeof value !== "string" || !/^\d+(?:\.\d+)?:\d+(?:\.\d+)?$/.test(value)) return null;
  const parts = value.split(":").map(Number);
  return parts[1] > 0 ? parts[0] / parts[1] : null;
}

function isNatural(cards, afterSplit) {
  if (afterSplit || !Array.isArray(cards) || cards.length !== 2) return false;
  return (cards[0] === "A" && ["10","J","Q","K"].includes(cards[1])) ||
    (cards[1] === "A" && ["10","J","Q","K"].includes(cards[0]));
}

function invalid(message) {
  return { available:false, recommendation:"INDÉTERMINÉ", message };
}

function calculateInsurance({ playerCards = [], otherVisibleCards = [], dealerCard, afterSplit = false, rules } = {}) {
  if (!Array.isArray(playerCards) || playerCards.length > 12 ||
      playerCards.some(card => !InsuranceCards.has(card)) ||
      !Array.isArray(otherVisibleCards) || otherVisibleCards.length > 12 ||
      otherVisibleCards.some(card => !InsuranceCards.has(card)) || typeof afterSplit !== "boolean") {
    return invalid("Calcul de l'assurance impossible : vérifie les cartes saisies.");
  }
  if (dealerCard !== "A") {
    return { available:false, recommendation:"NON DISPONIBLE", message:"Le croupier ne montre pas d'As : l'assurance n'est pas proposée." };
  }
  if (!rules || !Number.isInteger(rules.decks) || rules.decks < 1 ||
      !Number.isFinite(ratio(rules.insurancePayout)) ||
      !Number.isFinite(ratio(rules.blackjackPayout))) {
    return invalid("Calcul de l'assurance impossible : profil de règles invalide.");
  }

  const totalCards = rules.decks * 52;
  const initialTenCards = rules.decks * 16;
  const exposedCards = playerCards.concat(otherVisibleCards, dealerCard);
  const rankCounts = new Map();
  for (const card of exposedCards) {
    rankCounts.set(card, (rankCounts.get(card) || 0) + 1);
  }
  if ([...rankCounts.values()].some(count => count > rules.decks * 4)) {
    return invalid("Calcul de l'assurance impossible : le nombre de cartes d'une même valeur dépasse la composition du sabot.");
  }
  const knownTenCards = playerCards.concat(otherVisibleCards)
    .filter(card => ["10","J","Q","K"].includes(card)).length;
  const remainingTenCards = initialTenCards - knownTenCards;
  const remainingUnknownCards = totalCards - exposedCards.length;

  if (remainingTenCards < 0 || remainingUnknownCards <= 0 || remainingTenCards > remainingUnknownCards) {
    return invalid("Calcul de l'assurance impossible : composition des cartes incohérente.");
  }

  const probability = remainingTenCards / remainingUnknownCards;
  const insurancePayout = ratio(rules.insurancePayout);
  const insuranceExpectedValue = probability * insurancePayout - (1 - probability);
  const naturalBlackjack = isNatural(playerCards, afterSplit);
  const blackjackPayout = ratio(rules.blackjackPayout);
  const naturalExpectedValue = naturalBlackjack ? (1 - probability) * blackjackPayout : null;

  let recommendation;
  let message;
  if (naturalBlackjack) {
    const difference = naturalExpectedValue - 1;
    recommendation = Math.abs(difference) < 1e-10 ? "INDIFFÉRENT" :
      difference > 0 ? "REFUSER EVEN MONEY" : "ACCEPTER EVEN MONEY";
    const naturalText = "Probabilité estimée de blackjack du croupier : " + (probability * 100).toFixed(1) + " %.";
    const valueText = "Valeur attendue du blackjack conservé : " + naturalExpectedValue.toFixed(3) + " mise(s) initiale(s), contre 1,000 avec Even Money.";
    message = recommendation + ". " + naturalText + " " + valueText + " Estimation tenant compte des cartes du joueur et des autres cartes visibles saisies.";
  } else {
    recommendation = insuranceExpectedValue > 1e-10 ? "ACCEPTER L'ASSURANCE" :
      insuranceExpectedValue < -1e-10 ? "REFUSER L'ASSURANCE" : "INDIFFÉRENT";
    const breakEven = 1 / (insurancePayout + 1);
    const evPercent = insuranceExpectedValue * 100;
    message = recommendation + ". Probabilité estimée d'une carte valant 10 : " +
      (probability * 100).toFixed(1) + " % (seuil de rentabilité : " +
      (breakEven * 100).toFixed(1) + " %). Valeur attendue : " +
      (evPercent >= 0 ? "+" : "") + evPercent.toFixed(1) +
      " % de la mise d'assurance. Estimation fondée sur les cartes saisies uniquement.";
  }

  return {
    available:true,
    recommendation,
    probability,
    expectedValue:insuranceExpectedValue,
    naturalBlackjack,
    naturalExpectedValue,
    decks:rules.decks,
    remainingTenCards,
    remainingUnknownCards,
    message
  };
}

const BlackjackInsurance = { calculateInsurance };
if (typeof module !== "undefined" && module.exports) module.exports = BlackjackInsurance;
if (typeof window !== "undefined") window.BlackjackInsurance = BlackjackInsurance;
