import type { GameState } from "./types";

const saveKey = "okami-solitaire:match:v1";

function isGameState(value: unknown): value is GameState {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<GameState>;
  return (
    candidate.version === 1 &&
    ["hard", "ordinary", "easy"].includes(candidate.difficulty ?? "") &&
    ["classic", "infinite"].includes(candidate.stockMode ?? "") &&
    ["playing", "round-over", "match-over"].includes(candidate.phase ?? "") &&
    typeof candidate.playerScore === "number" &&
    typeof candidate.wolfScore === "number" &&
    typeof candidate.roundNumber === "number" &&
    Array.isArray(candidate.history) &&
    Boolean(candidate.round)
  );
}

export function loadSavedGame(): GameState | null {
  try {
    const serialized = localStorage.getItem(saveKey);
    if (!serialized) {
      return null;
    }

    const parsed: unknown = JSON.parse(serialized);
    return isGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveGame(game: GameState): void {
  try {
    localStorage.setItem(saveKey, JSON.stringify(game));
  } catch {
    // Private browsing and constrained webviews may reject local storage.
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(saveKey);
  } catch {
    // The game still works for the current session without persistence.
  }
}
