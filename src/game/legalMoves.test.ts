import { describe, expect, it } from "vitest";
import { classifySelection, hasLegalMove } from "./moves";
import type { Card, RoundState } from "./types";

function makeRound(playerRanks: number[], wolfRanks: number[]): RoundState {
  return {
    playerHand: playerRanks.map((rank, index) => ({
      id: `p-${index}`,
      rank
    })),
    wolfHand: wolfRanks.map((rank, index) => ({
      id: `w-${index}`,
      rank
    })),
    stock: [{ id: "cub", rank: 1 }],
    discarded: [],
    deckSerial: 1,
    cardsTakenSinceShuffle: 0,
    shuffleCount: 0,
    autoRefillCount: 0,
    actionCount: 0,
    result: null,
    lastAction: ""
  };
}

function idsForMask(cards: Card[], mask: number): string[] {
  return cards
    .filter((_, index) => (mask & (1 << index)) !== 0)
    .map((card) => card.id);
}

function bruteForceHasMove(round: RoundState): boolean {
  const playerMasks = 1 << round.playerHand.length;
  const wolfMasks = 1 << round.wolfHand.length;

  for (let playerMask = 1; playerMask < playerMasks; playerMask += 1) {
    for (let wolfMask = 1; wolfMask < wolfMasks; wolfMask += 1) {
      if (
        classifySelection(
          round,
          idsForMask(round.playerHand, playerMask),
          idsForMask(round.wolfHand, wolfMask)
        ).valid
      ) {
        return true;
      }
    }
  }

  return false;
}

function deterministicRanks(seed: number, count: number): number[] {
  let value = seed;
  return Array.from({ length: count }, () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return (value % 10) + 1;
  });
}

describe("legal move search", () => {
  it("agrees with exhaustive selection validation across varied hands", () => {
    for (let sample = 1; sample <= 400; sample += 1) {
      const playerCount = (sample % 4) + 1;
      const wolfCount = ((sample * 3) % 7) + 1;
      const playerRanks = deterministicRanks(sample * 17, playerCount);
      const wolfRanks = deterministicRanks(sample * 31, wolfCount);
      const round = makeRound(playerRanks, wolfRanks);

      expect(hasLegalMove(round), `sample ${sample}`).toBe(
        bruteForceHasMove(round)
      );
    }
  });
});
