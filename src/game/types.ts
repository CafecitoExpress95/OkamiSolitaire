export type Difficulty = "hard" | "ordinary" | "easy";
export type StockMode = "classic" | "infinite";
export type MoveType = "perfect" | "sum" | "split" | "over";
export type RoundWinner = "player" | "wolf";
export type RoundEndReason =
  | "wolf-cleared"
  | "fold"
  | "stock-exhausted"
  | "no-moves";
export type GamePhase = "playing" | "round-over" | "match-over";

export interface Card {
  id: string;
  rank: number;
}

export interface Move {
  type: MoveType;
  playerIds: string[];
  wolfIds: string[];
  playerTotal: number;
  wolfTotal: number;
  replacementCount: number;
  equation: string;
}

export type SelectionAnalysis =
  | {
      valid: true;
      move: Move;
      message: string;
    }
  | {
      valid: false;
      message: string;
    };

export interface RoundResult {
  winner: RoundWinner;
  points: number;
  reason: RoundEndReason;
}

export interface RoundState {
  playerHand: Card[];
  wolfHand: Card[];
  stock: Card[];
  discarded: Card[];
  deckSerial: number;
  cardsTakenSinceShuffle: number;
  shuffleCount: number;
  autoRefillCount: number;
  actionCount: number;
  result: RoundResult | null;
  lastAction: string;
}

export interface RoundRecord extends RoundResult {
  round: number;
  playerScore: number;
  wolfScore: number;
}

export interface GameState {
  version: 1;
  difficulty: Difficulty;
  stockMode: StockMode;
  targetScore: number;
  playerScore: number;
  wolfScore: number;
  roundNumber: number;
  phase: GamePhase;
  round: RoundState;
  history: RoundRecord[];
}

export type RandomSource = () => number;

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  hard: "Hard",
  ordinary: "Ordinary",
  easy: "Easy"
};

export const STOCK_MODE_LABELS: Record<StockMode, string> = {
  classic: "Classic",
  infinite: "Infinite"
};
