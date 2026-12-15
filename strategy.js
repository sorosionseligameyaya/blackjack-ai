"use strict";

const StrategyBlackjackRules = typeof module !== "undefined" && module.exports ? require("./rules") : window.StrategyBlackjackRules;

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

function pairAdvice(rank, dealer, rules = StrategyBlackjackRules) {
  if (rank === 11 || rank === 8) return true;
  if (rank === 10 || rank === 5) return false;
  if (rank === 9) return [2,3,4,5,6,8,9].includes(dealer);
  if (rank === 7) return dealer >= 2 && dealer <= 7;
  if (rank === 6) return dealer >= (rules.doubleAfterSplit ? 2 : 3) && dealer <= 6;
  if (rank === 4) return rules.doubleAfterSplit && (dealer === 5 || dealer === 6);
  if (rank === 2 || rank === 3) return dealer >= (rules.doubleAfterSplit ? 2 : 4) && dealer <= 7;
  return false;
}

function validRatio(value) {
  if (typeof value !== "string" || !/^\d+(?:\.\d+)?:\d+(?:\.\d+)?$/.test(value)) return false;
  const [numerator, denominator] = value.split(":").map(Number);
  return numerator > 0 && denominator > 0;
}

function result(action, reason, total = null, type = null) {
  return { action, reason, total, type };
}

function analyzeHand(input = {}, rules = StrategyBlackjackRules) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return result("SAISIE INVALIDE", "Les données de la main sont invalides.");
  }
  if (!rules || typeof rules !== "object" ||
      typeof rules.doubleOnFirstTwoCards !== "boolean" ||
      typeof rules.doubleAfterSplit !== "boolean" ||
      typeof rules.dealerHitsSoft17 !== "boolean" ||
      typeof rules.splitAcesOneCard !== "boolean" ||
      typeof rules.splitBySameValue !== "boolean" ||
      typeof rules.surrender !== "boolean" ||
      !Number.isInteger(rules.decks) || rules.decks < 1 ||
      !validRatio(rules.blackjackPayout) || !validRatio(rules.insurancePayout) ||
      !Number.isInteger(rules.maxSplitsPerBettingSpot) ||
      rules.maxSplitsPerBettingSpot < 0) {
    return result("RÈGLES INVALIDES", "Le profil de règles est incomplet ou incorrect.");
  }
  if (input.cards !== undefined && !Array.isArray(input.cards)) {
    return result("SAISIE INVALIDE", "Les cartes du joueur doivent être fournies sous forme de liste.");
  }
  const cards = input.cards === undefined ? [] : input.cards;
  const dealerCard = input.dealerCard;
  const afterSplit = input.afterSplit === true;
  const splitsUsed = Number.isInteger(input.splitsUsed) ? input.splitsUsed : (afterSplit ? 1 : 0);
  if (splitsUsed < 0 ||
      splitsUsed > rules.maxSplitsPerBettingSpot ||
      (input.splitsUsed !== undefined && !Number.isInteger(input.splitsUsed)) ||
      (afterSplit && splitsUsed === 0)) {
    return result("SAISIE INVALIDE", "Le nombre de séparations indiqué est invalide ou incompatible avec l'état de la main.");
  }
  if ((input.afterSplit !== undefined && typeof input.afterSplit !== "boolean") ||
      (input.splitAces !== undefined && typeof input.splitAces !== "boolean")) {
    return result("SAISIE INVALIDE", "Les paramètres de séparation sont invalides.");
  }
  const splitAces = rules.splitAcesOneCard && afterSplit && input.splitAces === true;

  if (cards.length > 12) {
    return result("SAISIE INVALIDE", "Une main ne peut pas contenir plus de 12 cartes dans cette application.");
  }
  if (cards.some(card => !VALID_CARDS.has(card))) {
    return result("SAISIE INVALIDE", "Une ou plusieurs cartes du joueur ne sont pas reconnues.");
  }
  if (!VALID_CARDS.has(dealerCard)) {
    return result("SAISIE INVALIDE", "La carte visible du croupier n'est pas reconnue.");
  }
  const visibleRankCounts = new Map();
  for (const card of cards.concat(dealerCard)) {
    visibleRankCounts.set(card, (visibleRankCounts.get(card) || 0) + 1);
  }
  if ([...visibleRankCounts.values()].some(count => count > rules.decks * 4)) {
    return result("SAISIE INVALIDE", "La composition de la main est impossible pour le nombre de paquets indiqué.");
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
      `As + carte valant 10 : blackjack naturel. Paiement ${rules.blackjackPayout} si le croupier n'a pas aussi un blackjack ; sinon, c'est une égalité.`,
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

  const samePair = two && (rules.splitBySameValue
    ? cardValue(cards[0]) === cardValue(cards[1])
    : cards[0] === cards[1]);
  if (samePair && splitsUsed < rules.maxSplitsPerBettingSpot &&
      pairAdvice(cardValue(cards[0]), dealer, rules)) {
    let reason = "La stratégie de base recommande de séparer cette paire.";
    if (cards[0] === "A") {
      reason += " Avec deux As séparés, chaque main reçoit une seule carte selon les règles indiquées.";
    } else {
      reason += " Le doublement après séparation est autorisé par les règles NetEnt, sauf après séparation des As. Après la séparation, joue chaque main indépendamment.";
    }
    return result("SÉPARER", reason, total, "Paire");
  }

  if (!afterSplit && rules.surrender && two && !soft) {
    if (total === 16 && [9, 10, 11].includes(dealer)) {
      return result("ABANDONNER", "Abandon tardif : avec 16 dur contre 9, 10 ou As, abandonner limite la perte selon cette variante.", total, kind);
    }
    if (total === 15 && dealer === 10) {
      return result("ABANDONNER", "Abandon tardif : avec 15 dur contre 10, abandonner limite la perte selon cette variante.", total, kind);
    }
  }

  const doubleOr = (reason, alternative, action = "DOUBLER") => {
    const canDouble = two && rules.doubleOnFirstTwoCards && (!afterSplit || rules.doubleAfterSplit);
    return result(canDouble ? action : alternative,
      canDouble ? reason : reason + " Le doublement n'est pas autorisé dans cette situation : " + alternative.toLowerCase() + ".",
      total, kind);
  };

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
      if (two && dealer >= (rules.dealerHitsSoft17 ? 2 : 3) && dealer <= 6) return doubleOr(rules.dealerHitsSoft17 ? "17 souple contre 2 à 6 en règle H17." : "17 souple contre 3 à 6 en règle S17.", "TIRER");
      return result("TIRER", `17 souple : tire contre cette carte du croupier en règle ${rules.dealerHitsSoft17 ? "H17" : "S17"}.`, total, kind);
    }
    if (total === 18) {
      if (dealer === 2 && rules.dealerHitsSoft17) {
        if (two) return doubleOr("18 souple contre 2 en règle H17.", "RESTER");
        return result("RESTER", "Avec 18 souple après un tirage, reste contre 2.", total, kind);
      }
      if (dealer === 2 || [7,8].includes(dealer)) {
        return result("RESTER", "Avec 18 souple, reste contre 2, 7 ou 8 en règle S17.", total, kind);
      }
      if (dealer >= 3 && dealer <= 6) {
        if (two) return doubleOr("18 souple contre 3 à 6 en règle S17.", "RESTER");
        return result("RESTER", "Avec 18 souple après un tirage, reste contre 3 à 6 : le doublement n'est plus possible.", total, kind);
      }
      return result("TIRER", "Avec 18 souple, tire contre 9, 10 ou As.", total, kind);
    }
    if (total === 19) {
      if (dealer === 6 && rules.dealerHitsSoft17 && two) return doubleOr("19 souple contre 6 en règle H17.", "RESTER");
      return result("RESTER", "Avec 19 souple, reste : le doublement contre 6 concerne la variante H17, pas S17.", total, kind);
    }
    return result("RESTER", "Ta main souple vaut 19 ou plus : reste.", total, kind);
  }

  if (two && total === 11) {
    if (dealer === 11 && !rules.dealerHitsSoft17) return result("TIRER", "Avec 11 contre un As, tire selon la stratégie de base de référence S17.", total, kind);
    return doubleOr("Avec 11, double contre 2 à 10 et contre As en règle H17.", "TIRER");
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

const BlackjackStrategy = { analyzeHand, handInfo, cardValue, pairAdvice, rules: StrategyBlackjackRules };
if (typeof module !== "undefined" && module.exports) module.exports = BlackjackStrategy;
if (typeof window !== "undefined") window.BlackjackStrategy = BlackjackStrategy;
