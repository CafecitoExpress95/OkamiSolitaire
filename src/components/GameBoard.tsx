import { useMemo, useState } from "preact/hooks";
import {
  canShuffleClassic,
  configuredDeckSize,
  foldRound,
  playMove,
  shuffleClassicStock,
  stockCapacityLabel
} from "../game/engine";
import { classifySelection } from "../game/moves";
import {
  DIFFICULTY_LABELS,
  STOCK_MODE_LABELS,
  type GameState
} from "../game/types";
import { Card, CubCard } from "./Card";

interface GameBoardProps {
  game: GameState;
  onChange: (game: GameState) => void;
  onHome: () => void;
  onRules: () => void;
}

function total(cards: readonly { rank: number }[]): number {
  return cards.reduce((sum, card) => sum + card.rank, 0);
}

function toggleInSet(current: Set<string>, id: string): Set<string> {
  const next = new Set(current);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
}

export function GameBoard({
  game,
  onChange,
  onHome,
  onRules
}: GameBoardProps) {
  const [selectedPlayer, setSelectedPlayer] = useState<Set<string>>(new Set());
  const [selectedWolf, setSelectedWolf] = useState<Set<string>>(new Set());
  const playerIds = [...selectedPlayer];
  const wolfIds = [...selectedWolf];
  const analysis = useMemo(
    () => classifySelection(game.round, playerIds, wolfIds),
    [game.round, selectedPlayer, selectedWolf]
  );
  const shuffleAvailable = canShuffleClassic(game);
  const selectedMove = analysis.valid ? analysis.move : null;
  const exhaustsStock =
    game.stockMode === "classic" &&
    selectedMove !== null &&
    selectedMove.replacementCount > game.round.stock.length;

  const clearSelection = () => {
    setSelectedPlayer(new Set());
    setSelectedWolf(new Set());
  };

  const commitMove = () => {
    if (!analysis.valid) {
      return;
    }
    onChange(playMove(game, analysis.move));
    clearSelection();
  };

  const confirmFold = () => {
    const wolfPoints = total(game.round.wolfHand);
    if (
      window.confirm(
        `Fold this round? The Wolf will score ${wolfPoints} point${wolfPoints === 1 ? "" : "s"}.`
      )
    ) {
      onChange(foldRound(game));
      clearSelection();
    }
  };

  const confirmHome = () => {
    if (window.confirm("Return to the title? Your current match is saved.")) {
      onHome();
    }
  };

  return (
    <main class="game-screen">
      <header class="game-header">
        <div class="header-actions">
          <button class="icon-button" type="button" onClick={confirmHome}>
            <span aria-hidden="true">‹</span> Title
          </button>
          <button class="icon-button" type="button" onClick={onRules}>
            Rules
          </button>
        </div>

        <div class="scoreboard" aria-label="Match score">
          <div>
            <small>You</small>
            <strong>{game.playerScore}</strong>
          </div>
          <span class="score-target">First to {game.targetScore}</span>
          <div>
            <small>Wolf</small>
            <strong>{game.wolfScore}</strong>
          </div>
        </div>

        <div class="match-meta">
          <span>Round {game.roundNumber}</span>
          <span>{DIFFICULTY_LABELS[game.difficulty]}</span>
          <span>{STOCK_MODE_LABELS[game.stockMode]}</span>
        </div>
      </header>

      <section class="table" aria-label="Okami Solitaire table">
        <section class="hand-zone wolf-zone" aria-labelledby="wolf-hand-title">
          <div class="zone-heading">
            <div>
              <p class="eyebrow">The quarry</p>
              <h1 id="wolf-hand-title">Wolf’s hand</h1>
            </div>
            <div class="hand-summary">
              <strong>{game.round.wolfHand.length}</strong> cards ·{" "}
              <strong>{total(game.round.wolfHand)}</strong> points
            </div>
          </div>
          <div class="card-strip wolf-strip">
            {game.round.wolfHand.map((card) => (
              <Card
                key={card.id}
                card={card}
                owner="wolf"
                selected={selectedWolf.has(card.id)}
                onToggle={(id) => setSelectedWolf(toggleInSet(selectedWolf, id))}
              />
            ))}
          </div>
        </section>

        <section class="stock-zone" aria-labelledby="stock-title">
          <div class="stock-copy">
            <p class="eyebrow">Face-up stock</p>
            <h2 id="stock-title">The cub</h2>
            <p>{stockCapacityLabel(game)}</p>
          </div>

          <div class="stock-stack">
            <div class="stock-shadow stock-shadow-two" aria-hidden="true" />
            <div class="stock-shadow stock-shadow-one" aria-hidden="true" />
            <CubCard card={game.round.stock[0]} />
            <span class="stock-count" aria-live="polite">
              {game.round.stock.length} remaining
            </span>
          </div>

          <div class="stock-controls">
            {game.stockMode === "classic" ? (
              <>
                <button
                  class={`secondary-button shuffle-button${shuffleAvailable ? " urgent" : ""}`}
                  type="button"
                  disabled={!shuffleAvailable}
                  onClick={() => {
                    onChange(shuffleClassicStock(game));
                    clearSelection();
                  }}
                >
                  {shuffleAvailable ? "Shuffle stock" : "Shuffle locked"}
                </button>
                <small>
                  Rebuilds one {configuredDeckSize(game)}-card deck minus both
                  hands.
                </small>
              </>
            ) : (
              <div class="infinite-badge">
                <span aria-hidden="true">∞</span>
                <div>
                  <strong>Stock sustains itself</strong>
                  <small>{game.round.autoRefillCount} decks added this round</small>
                </div>
              </div>
            )}
          </div>
        </section>

        <section class="hand-zone player-zone" aria-labelledby="player-hand-title">
          <div class="zone-heading">
            <div>
              <p class="eyebrow">Your cards</p>
              <h2 id="player-hand-title">Your hand</h2>
            </div>
            <div class="hand-summary">
              <strong>{game.round.playerHand.length}</strong> cards ·{" "}
              <strong>{total(game.round.playerHand)}</strong> points
            </div>
          </div>
          <div class="card-strip player-strip">
            {game.round.playerHand.map((card) => (
              <Card
                key={card.id}
                card={card}
                owner="player"
                selected={selectedPlayer.has(card.id)}
                onToggle={(id) =>
                  setSelectedPlayer(toggleInSet(selectedPlayer, id))
                }
              />
            ))}
          </div>
        </section>
      </section>

      <section class="action-dock" aria-label="Selected action">
        <div class="action-status" aria-live="polite">
          <span class={`action-mark${analysis.valid ? " valid" : ""}`}>
            {analysis.valid ? "✓" : "?"}
          </span>
          <div>
            <strong>{analysis.valid ? "Capture ready" : "Choose a capture"}</strong>
            <p>{analysis.message}</p>
            {exhaustsStock && (
              <p class="danger-text">
                Only {game.round.stock.length} cards remain. This will exhaust
                Classic stock and force a fold unless the Wolf is cleared.
              </p>
            )}
          </div>
        </div>
        <div class="action-buttons">
          {(selectedPlayer.size > 0 || selectedWolf.size > 0) && (
            <button class="text-button" type="button" onClick={clearSelection}>
              Clear
            </button>
          )}
          <button
            class="primary-button play-button"
            type="button"
            disabled={!analysis.valid}
            onClick={commitMove}
          >
            Play capture
          </button>
          <button class="fold-button" type="button" onClick={confirmFold}>
            Fold · Wolf {total(game.round.wolfHand)}
          </button>
        </div>
      </section>

      <div class="event-line" aria-live="polite">
        {game.round.lastAction}
      </div>
    </main>
  );
}
