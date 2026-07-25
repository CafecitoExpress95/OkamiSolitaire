import {
  browserRandom,
  classicShuffleThreshold,
  createClassicRefillDeck,
  createFullDeck,
  deckSizeForDifficulty,
  infiniteRefillThreshold,
  shuffled
} from "./deck";
import { classifySelection, hasLegalMove } from "./moves";
import type {
  Card,
  Difficulty,
  GameState,
  Move,
  RandomSource,
  RoundEndReason,
  RoundResult,
  RoundState,
  RoundWinner,
  StockMode
} from "./types";

const targetScore = 100;

function handTotal(cards: readonly Card[]): number {
  return cards.reduce((sum, card) => sum + card.rank, 0);
}

function initialStock(
  difficulty: Difficulty,
  stockMode: StockMode,
  random: RandomSource
): { stock: Card[]; deckSerial: number } {
  if (stockMode === "classic") {
    return {
      stock: shuffled(createFullDeck(difficulty, 0), random),
      deckSerial: 1
    };
  }

  const firstDeck = shuffled(createFullDeck(difficulty, 0), random);
  const secondDeck = shuffled(createFullDeck(difficulty, 1), random);
  return {
    stock: [...firstDeck, ...secondDeck],
    deckSerial: 2
  };
}

function dealInitialRound(
  difficulty: Difficulty,
  stockMode: StockMode,
  random: RandomSource
): RoundState {
  const initial = initialStock(difficulty, stockMode, random);
  const stock = [...initial.stock];
  const wolfHand = stock.splice(0, 4);
  const playerHand = stock.splice(0, 4);

  return {
    playerHand,
    wolfHand,
    stock,
    discarded: [],
    deckSerial: initial.deckSerial,
    cardsTakenSinceShuffle: 0,
    shuffleCount: 0,
    autoRefillCount: 0,
    actionCount: 0,
    result: null,
    lastAction: "The Wolf is waiting. Choose your capture."
  };
}

function roundRecord(
  game: GameState,
  winner: RoundWinner,
  reason: RoundEndReason,
  points: number,
  playerScore: number,
  wolfScore: number
) {
  return {
    round: game.roundNumber,
    winner,
    reason,
    points,
    playerScore,
    wolfScore
  };
}

function completeRound(
  game: GameState,
  winner: RoundWinner,
  reason: RoundEndReason
): GameState {
  const points =
    winner === "player"
      ? handTotal(game.round.playerHand)
      : handTotal(game.round.wolfHand);
  const playerScore = game.playerScore + (winner === "player" ? points : 0);
  const wolfScore = game.wolfScore + (winner === "wolf" ? points : 0);
  const result: RoundResult = { winner, points, reason };
  const matchFinished =
    playerScore >= game.targetScore || wolfScore >= game.targetScore;

  return {
    ...game,
    playerScore,
    wolfScore,
    phase: matchFinished ? "match-over" : "round-over",
    round: {
      ...game.round,
      result,
      lastAction:
        winner === "player"
          ? `The Wolf's hand is empty. You score ${points}.`
          : `The Wolf scores ${points}.`
    },
    history: [
      ...game.history,
      roundRecord(game, winner, reason, points, playerScore, wolfScore)
    ]
  };
}

function settleActiveRound(game: GameState): GameState {
  if (game.round.wolfHand.length === 0) {
    return completeRound(game, "player", "wolf-cleared");
  }

  if (game.stockMode === "classic" && game.round.stock.length === 0) {
    return completeRound(game, "wolf", "stock-exhausted");
  }

  if (!hasLegalMove(game.round)) {
    return completeRound(game, "wolf", "no-moves");
  }

  return game;
}

export function createMatch(
  difficulty: Difficulty,
  stockMode: StockMode,
  random: RandomSource = browserRandom
): GameState {
  const game: GameState = {
    version: 1,
    difficulty,
    stockMode,
    targetScore,
    playerScore: 0,
    wolfScore: 0,
    roundNumber: 1,
    phase: "playing",
    round: dealInitialRound(difficulty, stockMode, random),
    history: []
  };

  return settleActiveRound(game);
}

function removeCards(cards: readonly Card[], ids: readonly string[]): Card[] {
  const selected = new Set(ids);
  return cards.filter((card) => !selected.has(card.id));
}

function selectedCards(cards: readonly Card[], ids: readonly string[]): Card[] {
  const selected = new Set(ids);
  return cards.filter((card) => selected.has(card.id));
}

function takeFromStock(round: RoundState, count: number): Card[] {
  const taken = round.stock.splice(0, count);
  round.cardsTakenSinceShuffle += taken.length;
  return taken;
}

function refillInfiniteStock(
  round: RoundState,
  difficulty: Difficulty,
  random: RandomSource
): void {
  const threshold = infiniteRefillThreshold(difficulty);

  while (round.stock.length <= threshold) {
    const extension = shuffled(
      createFullDeck(difficulty, round.deckSerial),
      random
    );
    round.deckSerial += 1;
    round.stock.push(...extension);
    round.autoRefillCount += 1;
  }
}

function actionLabel(move: Move): string {
  return move.type.charAt(0).toUpperCase() + move.type.slice(1);
}

export function playMove(
  game: GameState,
  move: Move,
  random: RandomSource = browserRandom
): GameState {
  if (game.phase !== "playing") {
    return game;
  }

  const current = classifySelection(
    game.round,
    move.playerIds,
    move.wolfIds
  );

  if (!current.valid || current.move.type !== move.type) {
    throw new Error("The selected move is no longer legal.");
  }

  const played = selectedCards(game.round.playerHand, move.playerIds);
  const captured = selectedCards(game.round.wolfHand, move.wolfIds);
  const round: RoundState = {
    ...game.round,
    playerHand: removeCards(game.round.playerHand, move.playerIds),
    wolfHand: removeCards(game.round.wolfHand, move.wolfIds),
    stock: [...game.round.stock],
    discarded: [...game.round.discarded, ...played, ...captured],
    actionCount: game.round.actionCount + 1,
    result: null
  };

  if (move.type === "perfect" || move.type === "sum") {
    round.playerHand.push(...takeFromStock(round, 1));
  } else {
    round.wolfHand.push(...takeFromStock(round, move.replacementCount));
  }

  if (game.stockMode === "infinite") {
    refillInfiniteStock(round, game.difficulty, random);
  }

  round.lastAction = `${actionLabel(move)} · ${move.equation}`;

  return settleActiveRound({
    ...game,
    round
  });
}

export function foldRound(game: GameState): GameState {
  if (game.phase !== "playing") {
    return game;
  }

  if (game.round.wolfHand.length === 0) {
    return completeRound(game, "player", "wolf-cleared");
  }

  return completeRound(game, "wolf", "fold");
}

export function canShuffleClassic(game: GameState): boolean {
  return (
    game.phase === "playing" &&
    game.stockMode === "classic" &&
    game.round.stock.length <= classicShuffleThreshold(game.difficulty) &&
    game.round.cardsTakenSinceShuffle > 0
  );
}

export function shuffleClassicStock(
  game: GameState,
  random: RandomSource = browserRandom
): GameState {
  if (!canShuffleClassic(game)) {
    return game;
  }

  const activeCards = [...game.round.playerHand, ...game.round.wolfHand];
  const stock = shuffled(
    createClassicRefillDeck(
      game.difficulty,
      game.round.deckSerial,
      activeCards
    ),
    random
  );
  const round: RoundState = {
    ...game.round,
    stock,
    deckSerial: game.round.deckSerial + 1,
    cardsTakenSinceShuffle: 0,
    shuffleCount: game.round.shuffleCount + 1,
    lastAction: `Stock reshuffled with ${stock.length} available cards.`
  };

  return settleActiveRound({ ...game, round });
}

export function startNextRound(
  game: GameState,
  random: RandomSource = browserRandom
): GameState {
  if (game.phase !== "round-over") {
    return game;
  }

  return settleActiveRound({
    ...game,
    roundNumber: game.roundNumber + 1,
    phase: "playing",
    round: dealInitialRound(game.difficulty, game.stockMode, random)
  });
}

export function stockCapacityLabel(game: GameState): string {
  if (game.stockMode === "infinite") {
    return `Auto-refill at ${infiniteRefillThreshold(game.difficulty)}`;
  }

  return `Shuffle at ${classicShuffleThreshold(game.difficulty)} or fewer`;
}

export function configuredDeckSize(game: GameState): number {
  return deckSizeForDifficulty(game.difficulty);
}
