import logoUrl from "../assets/okami-logo.webp";
import wolfUrl from "../assets/okami-wolf.webp";
import {
  DIFFICULTY_LABELS,
  STOCK_MODE_LABELS,
  type Difficulty,
  type GameState,
  type StockMode
} from "../game/types";

interface SetupScreenProps {
  savedGame: GameState | null;
  difficulty: Difficulty;
  stockMode: StockMode;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onStockModeChange: (stockMode: StockMode) => void;
  onStart: () => void;
  onContinue: () => void;
  onRules: () => void;
}

const difficultyDetails: Record<Difficulty, string> = {
  hard: "Ranks 1–10 · 50 cards",
  ordinary: "Ranks 1–9 · 45 cards",
  easy: "Ranks 1–8 · 40 cards"
};

const modeDetails: Record<StockMode, string> = {
  classic: "Watch the stock and choose when to reshuffle.",
  infinite: "Fresh cards are added automatically before stock runs dry."
};

export function SetupScreen({
  savedGame,
  difficulty,
  stockMode,
  onDifficultyChange,
  onStockModeChange,
  onStart,
  onContinue,
  onRules
}: SetupScreenProps) {
  return (
    <main class="setup-screen">
      <div class="setup-art" aria-hidden="true">
        <img src={wolfUrl} alt="" />
      </div>

      <section class="setup-content">
        <img class="brand-logo" src={logoUrl} alt="Okami Solitaire" />
        <p class="tagline">Outwit the Wolf. Know when to fold.</p>

        {savedGame && (
          <button class="resume-card" type="button" onClick={onContinue}>
            <span>
              <small>Saved hunt · Round {savedGame.roundNumber}</small>
              <strong>
                You {savedGame.playerScore} — {savedGame.wolfScore} Wolf
              </strong>
            </span>
            <span class="resume-meta">
              {DIFFICULTY_LABELS[savedGame.difficulty]} ·{" "}
              {STOCK_MODE_LABELS[savedGame.stockMode]}
            </span>
            <span class="resume-arrow" aria-hidden="true">
              Continue →
            </span>
          </button>
        )}

        <div class="setup-form">
          <fieldset>
            <legend>Choose your trail</legend>
            <div class="choice-grid difficulty-choices">
              {(["easy", "ordinary", "hard"] as const).map((option) => (
                <button
                  type="button"
                  class={`choice-button${difficulty === option ? " active" : ""}`}
                  aria-pressed={difficulty === option}
                  onClick={() => onDifficultyChange(option)}
                >
                  <strong>{DIFFICULTY_LABELS[option]}</strong>
                  <span>{difficultyDetails[option]}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Choose your stock</legend>
            <div class="choice-grid stock-choices">
              {(["classic", "infinite"] as const).map((option) => (
                <button
                  type="button"
                  class={`choice-button${stockMode === option ? " active" : ""}`}
                  aria-pressed={stockMode === option}
                  onClick={() => onStockModeChange(option)}
                >
                  <strong>{STOCK_MODE_LABELS[option]}</strong>
                  <span>{modeDetails[option]}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <button class="primary-button start-button" type="button" onClick={onStart}>
            Begin a new hunt
          </button>
        </div>

        <div class="setup-links">
          <button class="text-button" type="button" onClick={onRules}>
            Read the rules
          </button>
          <span aria-hidden="true">•</span>
          <span>Playable offline after the first visit</span>
        </div>
      </section>

      <footer class="setup-footer">
        LOBO created by James Ernest · Adapted as Okami Solitaire
      </footer>
    </main>
  );
}
