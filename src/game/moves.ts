import type {
  Card,
  Move,
  RoundState,
  SelectionAnalysis
} from "./types";

function cardsByIds(cards: readonly Card[], ids: readonly string[]): Card[] | null {
  if (new Set(ids).size !== ids.length) {
    return null;
  }

  const byId = new Map(cards.map((card) => [card.id, card]));
  const selected = ids.map((id) => byId.get(id));

  if (selected.some((card) => card === undefined)) {
    return null;
  }

  return selected as Card[];
}

function total(cards: readonly Card[]): number {
  return cards.reduce((sum, card) => sum + card.rank, 0);
}

function rankExpression(cards: readonly Card[]): string {
  return cards.map((card) => card.rank).join(" + ");
}

export function classifySelection(
  round: RoundState,
  playerIds: readonly string[],
  wolfIds: readonly string[]
): SelectionAnalysis {
  if (playerIds.length === 0 && wolfIds.length === 0) {
    return { valid: false, message: "Select cards to make a capture." };
  }

  if (playerIds.length === 0) {
    return { valid: false, message: "Select at least one card from your hand." };
  }

  if (wolfIds.length === 0) {
    return { valid: false, message: "Now select the Wolf card or cards." };
  }

  const playerCards = cardsByIds(round.playerHand, playerIds);
  const wolfCards = cardsByIds(round.wolfHand, wolfIds);

  if (!playerCards || !wolfCards) {
    return {
      valid: false,
      message: "That selection is no longer available."
    };
  }

  const playerTotal = total(playerCards);
  const wolfTotal = total(wolfCards);
  let type: Move["type"] | null = null;
  let replacementCount = 0;

  if (playerCards.length === 1 && wolfCards.length === 1) {
    if (playerTotal === wolfTotal) {
      type = "perfect";
      replacementCount = 1;
    } else if (playerTotal > wolfTotal) {
      type = "over";
      replacementCount = playerTotal - wolfTotal;
    }
  } else if (
    playerCards.length >= 2 &&
    wolfCards.length === 1 &&
    playerTotal === wolfTotal
  ) {
    type = "sum";
    replacementCount = 1;
  } else if (
    playerCards.length === 1 &&
    wolfCards.length >= 2 &&
    playerTotal === wolfTotal
  ) {
    type = "split";
    replacementCount = 1;
  }

  if (!type) {
    if (playerCards.length > 1 && wolfCards.length > 1) {
      return {
        valid: false,
        message: "Use several cards on only one side of a capture."
      };
    }

    return {
      valid: false,
      message: `${playerTotal} does not capture ${wolfTotal}.`
    };
  }

  const equation =
    type === "sum"
      ? `${rankExpression(playerCards)} = ${wolfTotal}`
      : type === "split"
        ? `${playerTotal} = ${rankExpression(wolfCards)}`
        : type === "perfect"
          ? `${playerTotal} = ${wolfTotal}`
          : `${playerTotal} − ${wolfTotal} = ${replacementCount}`;

  const move: Move = {
    type,
    playerIds: [...playerIds],
    wolfIds: [...wolfIds],
    playerTotal,
    wolfTotal,
    replacementCount,
    equation
  };

  const consequence =
    type === "perfect" || type === "sum"
      ? "Draw the cub into your hand."
      : type === "split"
        ? "Deal the cub to the Wolf."
        : `Deal ${replacementCount} card${replacementCount === 1 ? "" : "s"} to the Wolf.`;

  return {
    valid: true,
    move,
    message: `${capitalize(type)} · ${equation}. ${consequence}`
  };
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function playerHasSum(playerHand: readonly Card[], wolfRanks: Set<number>): boolean {
  const combinationCount = 1 << playerHand.length;

  for (let mask = 0; mask < combinationCount; mask += 1) {
    let selectedCount = 0;
    let sum = 0;

    for (let index = 0; index < playerHand.length; index += 1) {
      if ((mask & (1 << index)) !== 0) {
        selectedCount += 1;
        sum += playerHand[index]!.rank;
      }
    }

    if (selectedCount >= 2 && wolfRanks.has(sum)) {
      return true;
    }
  }

  return false;
}

function wolfHasSplit(wolfHand: readonly Card[], target: number): boolean {
  const possible = Array.from({ length: target + 1 }, () =>
    Array<boolean>(target + 1).fill(false)
  );
  possible[0]![0] = true;

  for (const card of wolfHand) {
    if (card.rank > target) {
      continue;
    }

    for (let sum = target; sum >= card.rank; sum -= 1) {
      for (let count = target; count >= 1; count -= 1) {
        if (possible[sum - card.rank]![count - 1]) {
          possible[sum]![count] = true;
        }
      }
    }
  }

  return possible[target]!.some((value, count) => count >= 2 && value);
}

export function hasLegalMove(round: RoundState): boolean {
  if (round.playerHand.length === 0 || round.wolfHand.length === 0) {
    return false;
  }

  const minWolfRank = Math.min(...round.wolfHand.map((card) => card.rank));
  const maxPlayerRank = Math.max(...round.playerHand.map((card) => card.rank));

  if (maxPlayerRank >= minWolfRank) {
    return true;
  }

  const wolfRanks = new Set(round.wolfHand.map((card) => card.rank));
  if (playerHasSum(round.playerHand, wolfRanks)) {
    return true;
  }

  return round.playerHand.some((card) =>
    wolfHasSplit(round.wolfHand, card.rank)
  );
}
