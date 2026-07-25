import { useEffect, useState } from "preact/hooks";
import { GameBoard } from "./components/GameBoard";
import { ResultPanel } from "./components/ResultPanel";
import { RulesPanel } from "./components/RulesPanel";
import { SetupScreen } from "./components/SetupScreen";
import { createMatch, startNextRound } from "./game/engine";
import {
  clearSavedGame,
  loadSavedGame,
  saveGame
} from "./game/storage";
import type { Difficulty, GameState, StockMode } from "./game/types";

export function App() {
  const [game, setGame] = useState<GameState | null>(null);
  const [savedGame, setSavedGame] = useState<GameState | null>(() =>
    loadSavedGame()
  );
  const [difficulty, setDifficulty] = useState<Difficulty>("ordinary");
  const [stockMode, setStockMode] = useState<StockMode>("classic");
  const [rulesOpen, setRulesOpen] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [updateAction, setUpdateAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    const onOfflineReady = () => setOfflineReady(true);
    const onUpdateReady = (event: Event) => {
      const customEvent = event as CustomEvent<() => void>;
      setUpdateAction(() => customEvent.detail);
    };

    window.addEventListener("okami:offline-ready", onOfflineReady);
    window.addEventListener("okami:update-ready", onUpdateReady);
    return () => {
      window.removeEventListener("okami:offline-ready", onOfflineReady);
      window.removeEventListener("okami:update-ready", onUpdateReady);
    };
  }, []);

  useEffect(() => {
    if (game) {
      saveGame(game);
      setSavedGame(game);
    }
  }, [game]);

  const startNewMatch = () => {
    if (
      savedGame &&
      savedGame.phase !== "match-over" &&
      !window.confirm("Replace the saved match with a new hunt?")
    ) {
      return;
    }

    const next = createMatch(difficulty, stockMode);
    setGame(next);
    setSavedGame(next);
  };

  const clearAndStartNew = () => {
    clearSavedGame();
    const next = createMatch(
      game?.difficulty ?? difficulty,
      game?.stockMode ?? stockMode
    );
    setGame(next);
    setSavedGame(next);
  };

  return (
    <>
      {game ? (
        <>
          <GameBoard
            key={`${game.roundNumber}-${game.round.actionCount}-${game.round.shuffleCount}`}
            game={game}
            onChange={setGame}
            onHome={() => setGame(null)}
            onRules={() => setRulesOpen(true)}
          />
          <ResultPanel
            game={game}
            onNextRound={() => setGame(startNextRound(game))}
            onNewMatch={clearAndStartNew}
            onHome={() => setGame(null)}
          />
        </>
      ) : (
        <SetupScreen
          savedGame={savedGame}
          difficulty={difficulty}
          stockMode={stockMode}
          onDifficultyChange={setDifficulty}
          onStockModeChange={setStockMode}
          onStart={startNewMatch}
          onContinue={() => savedGame && setGame(savedGame)}
          onRules={() => setRulesOpen(true)}
        />
      )}

      {rulesOpen && <RulesPanel onClose={() => setRulesOpen(false)} />}

      {offlineReady && (
        <button
          class="system-toast"
          type="button"
          onClick={() => setOfflineReady(false)}
        >
          Ready to play offline <span aria-hidden="true">×</span>
        </button>
      )}

      {updateAction && (
        <div class="update-toast" role="status">
          <span>A new version is ready.</span>
          <button
            type="button"
            onClick={() => {
              if (game) {
                saveGame(game);
              } else if (savedGame) {
                saveGame(savedGame);
              }
              updateAction();
            }}
          >
            Update now
          </button>
          <button
            type="button"
            aria-label="Dismiss update"
            onClick={() => setUpdateAction(null)}
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
