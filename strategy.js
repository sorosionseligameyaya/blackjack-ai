"use strict";

const VALID_CARDS = new Set(["A","2","3","4","5","6","7","8","9","10","J","Q","K"]);

function cardValue(card) {
  if (card === "A") return 11;
  if (["K","Q","J"].includes(card)) return 10;
  return Number(card);
}

function handInfo(cards) {
  let total = cards.reduce((sum, card) => sum + cardValue(card), 0);
  let aces = cards.filter(card => card === "A").length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  const lowTotal = cards.reduce((sum, card) => sum + (card === "A" ? 1 : cardValue(card)), 0);
  const soft = cards.includes("A") && lowTotal + 10 === total;
  return { total, soft };
}

function pairAdvice(rank, dealer) {
  if (rank === 11 || rank === 8) return true;
  if (rank === 10 || rank === 5) return false;
  if (rank === 9) return [2,3,4,5,6,8,9].includes(dealer);
  if (rank === 7) return dealer >= 2 && dealer <= 7;
  if (rank === 6) return dealer >= 2 && dealer <= 6;
  if (rank === 4) return dealer === 5 || dealer === 6;
  if (rank === 2 || rank === 3) return dealer >= 2 && dealer <= 7;
  return false;
}

function result(action, reason, total = null, type = null) {
  return { action, reason, total, type };
}

function analyzeHand(input = {}) {
  const cards = Array.isArray(input.cards) ? input.cards : [];
  const dealerCard = input.dealerCard;
  const afterSplit = input.afterSplit === true;
  const splitAces = afterSplit && input.splitAces === true;

  if (cards.some(card => !VALID_CARDS.has(card))) {
    return result("SAISIE INVALIDE", "Une ou plusieurs cartes du joueur ne sont pas reconnues.");
  }
  if (!VALID_CARDS.has(dealerCard)) {
    return result("SAISIE INVALIDE", "La carte visible du croupier n'est pas reconnue.");
  }
  if (cards.length === 0) {
    return result("AJOUTE TES CARTES", "Sélectionne tes cartes et la carte visible du croupier.");
  }

  const dealer = cardValue(dealerCard);
  const { total, soft } = handInfo(cards);
  const two = cards.length === 2;
  const kind = soft ? "Souple" : "Dure";

  if (!afterSplit && two &&
      ((cards[0] === "A" && cardValue(cards[1]) === 10) ||
       (cards[1] === "A" && cardValue(cards[0]) === 10))) {
    return result("BLACKJACK NATUREL",
      "As + carte valant 10 : blackjack naturel. Paiement 3:2 si le croupier n'a pas aussi un blackjack ; sinon, c'est une égalité.",
      21, "Naturelle");
  }

  if (total > 21) return result("DÉPASSÉ", "Ton total dépasse 21 : la main est perdante.", total, kind);

  if (splitAces) {
    return result("RESTER",
      total === 21
        ? "Après séparation des As, tu as 21 mais pas un blackjack naturel. Une seule carte est distribuée à chaque As : la main doit ensuite s'arrêter."
        : "Après séparation des As, une seule carte est distribuée à chaque As : la main doit ensuite s'arrêter.",
      total, kind);
  }

  if (total === 21) return result("RESTER", "Tu as 21. Ne tire plus de carte.", total, kind);

  if (!afterSplit && two && cardValue(cards[0]) === cardValue(cards[1]) &&
      pairAdvice(cardValue(cards[0]), dealer)) {
    let reason = "La stratégie de base recommande de séparer cette paire.";
    if (cards[0] === "A") {
      reason += " Avec deux As séparés, chaque main reçoit une seule carte selon les règles indiquées.";
    } else {
      reason += " Le doublement après séparation est autorisé par les règles NetEnt, sauf après séparation des As. Après la séparation, joue chaque main indépendamment.";
    }
    return result("SÉPARER", reason, total, "Paire");
  }

  const doubleOr = (reason, alternative, action = "DOUBLER") =>
    result(action, reason + " Si le doublement n'est pas autorisé : " + alternative + ".", total, kind);

  if (soft) {
    if (total <= 14) {
      if ((total === 13 || total === 14) && two && dealer >= 5 && dealer <= 6) {
        return doubleOr("Main souple de 13 ou 14 contre 5 ou 6.", "TIRER");
      }
      return result("TIRER", "Main souple faible : tire une carte pour améliorer ton total.", total, kind);
    }
    if (total === 15 || total === 16) {
      if (two && dealer >= 4 && dealer <= 6) return doubleOr("Main souple de 15 ou 16 contre 4 à 6.", "TIRER");
      return result("TIRER", "Avec cette main souple, tire une carte.", total, kind);
    }
    if (total === 17) {
      if (two && dealer >= 3 && dealer <= 6) return doubleOr("17 souple contre 3 à 6.", "TIRER");
      return result("TIRER", "17 souple : tire contre cette carte du croupier.", total, kind);
    }
    if (total === 18) {
      if (dealer >= 2 && dealer <= 6) {
        if (two) return doubleOr("18 souple contre 2 à 6.", "RESTER");
        return result("RESTER", "Avec 18 souple après avoir tiré, reste contre 2 à 6 : le doublement n'est plus possible.", total, kind);
      }
      if ([7,8].includes(dealer)) return result("RESTER", "Avec 18 souple, reste contre 7 ou 8.", total, kind);
      return result("TIRER", "Avec 18 souple, tire contre 9, 10 ou As.", total, kind);
    }
    if (total === 19 && dealer === 6) {
      if (two) return doubleOr("19 souple contre 6.", "RESTER");
      return result("RESTER", "Avec 19 souple après avoir tiré, reste : le doublement n'est plus possible.", total, kind);
    }
    return result("RESTER", "Ta main souple vaut 19 ou plus : reste.", total, kind);
  }

  if (two && total === 11) {
    if (dealer === 11) return result("TIRER", "Avec 11 contre un As, tire selon la stratégie de base de référence S17.", total, kind);
    return doubleOr("Avec 11, double contre 2 à 10.", "TIRER");
  }
  if (two && total === 10 && dealer >= 2 && dealer <= 9) {
    return doubleOr("Avec 10, double contre 2 à 9.", "TIRER");
  }
  if (two && total === 9 && dealer >= 3 && dealer <= 6) {
    return doubleOr("Avec 9, double contre 3 à 6.", "TIRER");
  }
  if (total >= 17) return result("RESTER", "Avec 17 ou plus, reste.", total, kind);
  if (total >= 13 && total <= 16 && dealer >= 2 && dealer <= 6) {
    return result("RESTER", "Avec 13 à 16, reste contre 2 à 6.", total, kind);
  }
  if (total === 12 && dealer >= 4 && dealer <= 6) {
    return result("RESTER", "Avec 12, reste contre 4, 5 ou 6.", total, kind);
  }
  return result("TIRER", "La stratégie de base recommande de tirer avec ce total contre cette carte du croupier.", total, kind);
}

const BlackjackStrategy = { analyzeHand, handInfo, cardValue, pairAdvice };
if (typeof module !== "undefined" && module.exports) module.exports = BlackjackStrategy;
if (typeof window !== "undefined") window.BlackjackStrategy = BlackjackStrategy;
