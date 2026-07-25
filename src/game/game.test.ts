import { describe, expect, it } from "vitest";
import {
  classicShuffleThreshold,
  createFullDeck,
  deckSizeForDifficulty,
  infiniteRefillThreshold,
  maxRankForDifficulty
} from "./deck";
import {
  canShuffleClassic,
  createMatch,
  playMove,
  shuffleClassicStock,
  startNextRound
} from "./engine";
import { classifySelection, hasLegalMove } from "./moves";
import type {
  Card,
  Difficulty,
  GameState,
  RoundState,
  StockMode
} from "./types";

const fixedRandom = () => 0.314159;

function card(id: string, rank: number): Card {
  return { id, rank };
}

function round(
  playerHand: Card[],
  wolfHand: Card[],
  stock: Card[] = [card("stock-1", 1)]
): RoundState {
  return {
    playerHand,
    wolfHand,
    stock,
    discarded: [],
    deckSerial: 10,
    cardsTakenSinceShuffle: 1,
    shuffleCount: 0,
    autoRefillCount: 0,
    actionCount: 0,
    result: null,
    lastAction: ""
  };
}

function game(
  roundState: RoundState,
  difficulty: Difficulty = "hard",
  stockMode: StockMode = "classic"
): GameState {
  return {
    version: 1,
    difficulty,
    stockMode,
    targetScore: 100,
    playerScore: 0,
    wolfScore: 0,
    roundNumber: 1,
    phase: "playing",
    round: roundState,
    history: []
  };
}

describe("deck setup", () => {
  it.each([
    ["hard", 10, 50],
    ["ordinary", 9, 45],
    ["easy", 8, 40]
  ] as const)(
    "builds the %s deck with five copies per rank",
    (difficulty, maxRank, size) => {
      const deck = createFullDeck(difficulty, 0);
      expect(maxRankForDifficulty(difficulty)).toBe(maxRank);
      expect(deckSizeForDifficulty(difficulty)).toBe(size);
      expect(deck).toHaveLength(size);

      for (let rank = 1; rank <= maxRank; rank += 1) {
        expect(deck.filter((item) => item.rank === rank)).toHaveLength(5);
      }
    }
  );

  it.each([
    ["hard", "classic", 42],
    ["ordinary", "classic", 37],
    ["easy", "classic", 32],
    ["hard", "infinite", 92],
    ["ordinary", "infinite", 82],
    ["easy", "infinite", 72]
  ] as const)(
    "deals a playable %s/%s opening with the correct stock",
    (difficulty, stockMode, expectedStock) => {
      const match = createMatch(difficulty, stockMode, fixedRandom);
      expect(match.round.playerHand).toHaveLength(4);
      expect(match.round.wolfHand).toHaveLength(4);
      expect(match.round.stock).toHaveLength(expectedStock);
    }
  );
});

describe("move classification", () => {
  const state = round(
    [card("p2", 2), card("p4", 4), card("p6", 6)],
    [card("w2", 2), card("w4", 4), card("w6", 6)]
  );

  it.each([
    [["p6"], ["w6"], "perfect", "6 = 6"],
    [["p2", "p4"], ["w6"], "sum", "2 + 4 = 6"],
    [["p6"], ["w2", "w4"], "split", "6 = 2 + 4"],
    [["p6"], ["w4"], "over", "6 − 4 = 2"]
  ] as const)("recognizes %s against %s as %s", (player, wolf, type, equation) => {
    const analysis = classifySelection(state, player, wolf);
    expect(analysis.valid).toBe(true);
    if (analysis.valid) {
      expect(analysis.move.type).toBe(type);
      expect(analysis.move.equation).toBe(equation);
    }
  });

  it("rejects selections with several cards on both sides", () => {
    const analysis = classifySelection(
      state,
      ["p2", "p4"],
      ["w2", "w4"]
    );
    expect(analysis.valid).toBe(false);
  });

  it("detects sums and truly blocked hands", () => {
    expect(
      hasLegalMove(round([card("p1a", 1), card("p1b", 1)], [card("w2", 2)]))
    ).toBe(true);
    expect(hasLegalMove(round([card("p1", 1)], [card("w3", 3)]))).toBe(
      false
    );
  });
});

describe("round resolution", () => {
  it("applies replacement cards for every move type", () => {
    const scenarios = [
      {
        player: [card("p6", 6), card("p1", 1)],
        wolf: [card("w6", 6), card("w1", 1)],
        playerIds: ["p6"],
        wolfIds: ["w6"],
        expectedPlayer: 2,
        expectedWolf: 1
      },
      {
        player: [card("p2", 2), card("p4", 4), card("p1", 1)],
        wolf: [card("w6", 6), card("w1", 1)],
        playerIds: ["p2", "p4"],
        wolfIds: ["w6"],
        expectedPlayer: 2,
        expectedWolf: 1
      },
      {
        player: [card("p6", 6), card("p1", 1)],
        wolf: [card("w2", 2), card("w4", 4), card("w1", 1)],
        playerIds: ["p6"],
        wolfIds: ["w2", "w4"],
        expectedPlayer: 1,
        expectedWolf: 2
      },
      {
        player: [card("p6", 6), card("p1", 1)],
        wolf: [card("w4", 4), card("w1", 1)],
        playerIds: ["p6"],
        wolfIds: ["w4"],
        expectedPlayer: 1,
        expectedWolf: 3
      }
    ];

    for (const scenario of scenarios) {
      const roundState = round(scenario.player, scenario.wolf, [
        card("s1", 1),
        card("s2", 2),
        card("s3", 3)
      ]);
      const analysis = classifySelection(
        roundState,
        scenario.playerIds,
        scenario.wolfIds
      );
      expect(analysis.valid).toBe(true);
      if (!analysis.valid) {
        continue;
      }

      const next = playMove(game(roundState), analysis.move, fixedRandom);
      expect(next.round.playerHand).toHaveLength(scenario.expectedPlayer);
      expect(next.round.wolfHand).toHaveLength(scenario.expectedWolf);
    }
  });

  it("deals remaining stock and then forces a Classic fold", () => {
    const roundState = round(
      [card("p10", 10)],
      [card("w1", 1), card("w2", 2)],
      [card("cub", 3)]
    );
    const analysis = classifySelection(roundState, ["p10"], ["w1"]);
    expect(analysis.valid).toBe(true);
    if (!analysis.valid) {
      return;
    }

    const next = playMove(game(roundState), analysis.move, fixedRandom);
    expect(next.round.stock).toHaveLength(0);
    expect(next.phase).toBe("round-over");
    expect(next.round.result).toEqual({
      winner: "wolf",
      points: 5,
      reason: "stock-exhausted"
    });
  });

  it("gives Wolf-cleared precedence over empty stock", () => {
    const roundState = round(
      [card("p5", 5), card("p2", 2)],
      [card("w5", 5)],
      []
    );
    const analysis = classifySelection(roundState, ["p5"], ["w5"]);
    expect(analysis.valid).toBe(true);
    if (!analysis.valid) {
      return;
    }

    const next = playMove(game(roundState), analysis.move, fixedRandom);
    expect(next.round.result).toEqual({
      winner: "player",
      points: 2,
      reason: "wolf-cleared"
    });
  });

  it("ends a round after an action leaves no legal move", () => {
    const roundState = round(
      [card("p1", 1), card("p2", 2)],
      [card("w1", 1), card("w10", 10)],
      [card("cub", 1), card("mother", 3)]
    );
    const analysis = classifySelection(roundState, ["p1"], ["w1"]);
    expect(analysis.valid).toBe(true);
    if (!analysis.valid) {
      return;
    }

    const next = playMove(game(roundState), analysis.move, fixedRandom);
    expect(next.round.result?.reason).toBe("no-moves");
    expect(next.round.result?.points).toBe(10);
  });

  it("ends the match as soon as either score reaches 100", () => {
    const roundState = round(
      [card("p5", 5), card("p2", 2)],
      [card("w5", 5)],
      [card("cub", 1)]
    );
    const starting = { ...game(roundState), playerScore: 99 };
    const analysis = classifySelection(roundState, ["p5"], ["w5"]);
    expect(analysis.valid).toBe(true);
    if (!analysis.valid) {
      return;
    }

    const next = playMove(starting, analysis.move, fixedRandom);
    expect(next.playerScore).toBe(102);
    expect(next.phase).toBe("match-over");
  });

  it("starts the next round without resetting match scores", () => {
    const match = createMatch("hard", "classic", fixedRandom);
    const ended: GameState = {
      ...match,
      phase: "round-over",
      playerScore: 12,
      round: {
        ...match.round,
        result: { winner: "player", points: 12, reason: "wolf-cleared" }
      }
    };
    const next = startNextRound(ended, fixedRandom);
    expect(next.roundNumber).toBe(2);
    expect(next.playerScore).toBe(12);
    expect(next.phase).toBe("playing");
  });
});

describe("stock modes", () => {
  it.each([
    ["hard", 9],
    ["ordinary", 8],
    ["easy", 7]
  ] as const)("unlocks Classic shuffle at the %s threshold", (difficulty, threshold) => {
    const match = createMatch(difficulty, "classic", fixedRandom);
    const eligible: GameState = {
      ...match,
      phase: "playing",
      round: {
        ...match.round,
        stock: match.round.stock.slice(0, threshold),
        cardsTakenSinceShuffle: 1
      }
    };
    expect(classicShuffleThreshold(difficulty)).toBe(threshold);
    expect(canShuffleClassic(eligible)).toBe(true);

    const reshuffled = shuffleClassicStock(eligible, fixedRandom);
    const active = [...reshuffled.round.playerHand, ...reshuffled.round.wolfHand];
    expect(reshuffled.round.stock).toHaveLength(
      deckSizeForDifficulty(difficulty) - active.length
    );
    expect(reshuffled.round.cardsTakenSinceShuffle).toBe(0);

    for (let rank = 1; rank <= maxRankForDifficulty(difficulty); rank += 1) {
      const count = [...active, ...reshuffled.round.stock].filter(
        (item) => item.rank === rank
      ).length;
      expect(count).toBe(5);
    }
  });

  it.each([
    ["hard", 50],
    ["ordinary", 45],
    ["easy", 40]
  ] as const)(
    "appends a full %s deck after Infinite stock reaches its threshold",
    (difficulty, appendedSize) => {
      const threshold = infiniteRefillThreshold(difficulty);
      const player = [card("p5", 5), card("p8", 8)];
      const wolf = [card("w5", 5), card("w1", 1)];
      const stock = Array.from({ length: threshold + 1 }, (_, index) =>
        card(`s-${index}`, 1)
      );
      const roundState = round(player, wolf, stock);
      const current = game(roundState, difficulty, "infinite");
      const analysis = classifySelection(roundState, ["p5"], ["w5"]);
      expect(analysis.valid).toBe(true);
      if (!analysis.valid) {
        return;
      }

      const next = playMove(current, analysis.move, fixedRandom);
      expect(next.round.stock).toHaveLength(threshold + appendedSize);
      expect(next.round.autoRefillCount).toBe(1);
    }
  );
});
