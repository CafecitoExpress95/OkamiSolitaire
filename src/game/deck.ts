import type { Card, Difficulty, RandomSource } from "./types";

export const copiesPerRank = 5;

export function maxRankForDifficulty(difficulty: Difficulty): number {
  switch (difficulty) {
    case "hard":
      return 10;
    case "ordinary":
      return 9;
    case "easy":
      return 8;
  }
}

export function deckSizeForDifficulty(difficulty: Difficulty): number {
  return maxRankForDifficulty(difficulty) * copiesPerRank;
}

export function classicShuffleThreshold(difficulty: Difficulty): number {
  return maxRankForDifficulty(difficulty) - 1;
}

export function infiniteRefillThreshold(difficulty: Difficulty): number {
  return deckSizeForDifficulty(difficulty) - 1;
}

export function browserRandom(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0]! / 0x1_0000_0000;
}

export function shuffled<T>(items: readonly T[], random: RandomSource): T[] {
  const result = [...items];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [
      result[swapIndex]!,
      result[index]!
    ];
  }

  return result;
}

export function createFullDeck(
  difficulty: Difficulty,
  serial: number
): Card[] {
  const cards: Card[] = [];
  const maxRank = maxRankForDifficulty(difficulty);

  for (let rank = 1; rank <= maxRank; rank += 1) {
    for (let copy = 0; copy < copiesPerRank; copy += 1) {
      cards.push({
        id: `deck-${serial}-rank-${rank}-copy-${copy}`,
        rank
      });
    }
  }

  return cards;
}

export function createClassicRefillDeck(
  difficulty: Difficulty,
  serial: number,
  activeCards: readonly Card[]
): Card[] {
  const activeRankCounts = new Map<number, number>();

  for (const card of activeCards) {
    activeRankCounts.set(card.rank, (activeRankCounts.get(card.rank) ?? 0) + 1);
  }

  return createFullDeck(difficulty, serial).filter((card) => {
    const activeCount = activeRankCounts.get(card.rank) ?? 0;
    const copyIndex = Number(card.id.split("-").at(-1));
    return copyIndex >= activeCount;
  });
}
