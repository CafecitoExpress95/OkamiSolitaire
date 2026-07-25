import wolfUrl from "../assets/okami-wolf.webp";
import type { GameState, RoundEndReason } from "../game/types";

interface ResultPanelProps {
  game: GameState;
  onNextRound: () => void;
  onNewMatch: () => void;
  onHome: () => void;
}

const reasonCopy: Record<RoundEndReason, string> = {
  "wolf-cleared": "The Wolf has no cards left.",
  fold: "You chose the cheapest way out.",
  "stock-exhausted": "The Classic stock ran dry before you shuffled.",
  "no-moves": "No legal captures remain."
};

export function ResultPanel({
  game,
  onNextRound,
  onNewMatch,
  onHome
}: ResultPanelProps) {
  const result = game.round.result;
  if (!result) {
    return null;
  }

  const matchWinner =
    game.phase === "match-over"
      ? game.playerScore >= game.targetScore
        ? "player"
        : "wolf"
      : null;
  const playerWonRound = result.winner === "player";

  return (
    <div class="modal-backdrop result-backdrop">
      <section
        class="modal result-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
      >
        <img class="result-wolf" src={wolfUrl} alt="" aria-hidden="true" />
        <div class="result-content">
          <p class="eyebrow">
            {matchWinner ? "The hunt is decided" : `Round ${game.roundNumber}`}
          </p>
          <h2 id="result-title">
            {matchWinner
              ? matchWinner === "player"
                ? "You mastered the Wolf"
                : "The Wolf prevailed"
              : playerWonRound
                ? "A clean capture"
                : "The Wolf takes its bite"}
          </h2>
          <p>{reasonCopy[result.reason]}</p>
          <div class="score-award">
            <span>{playerWonRound ? "Your score" : "Wolf score"}</span>
            <strong>+{result.points}</strong>
          </div>
          <div class="result-scoreline">
            <span>
              You <strong>{game.playerScore}</strong>
            </span>
            <i aria-hidden="true" />
            <span>
              Wolf <strong>{game.wolfScore}</strong>
            </span>
          </div>

          {matchWinner ? (
            <div class="result-actions">
              <button class="primary-button" type="button" onClick={onNewMatch}>
                Start a new match
              </button>
              <button class="secondary-button" type="button" onClick={onHome}>
                Return to title
              </button>
            </div>
          ) : (
            <button class="primary-button" type="button" onClick={onNextRound}>
              Deal round {game.roundNumber + 1}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
