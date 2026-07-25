import type { Card as GameCard } from "../game/types";

interface CardProps {
  card: GameCard;
  owner: "player" | "wolf";
  selected: boolean;
  onToggle: (id: string) => void;
}

export function Card({ card, owner, selected, onToggle }: CardProps) {
  return (
    <button
      type="button"
      class={`playing-card ${owner}-card${selected ? " selected" : ""}`}
      aria-label={`${owner === "player" ? "Your" : "Wolf"} card, rank ${card.rank}`}
      aria-pressed={selected}
      onClick={() => onToggle(card.id)}
    >
      <span class="card-rank top-rank">{card.rank}</span>
      <span class="card-emblem" aria-hidden="true">
        狼
      </span>
      <span class="card-rank bottom-rank">{card.rank}</span>
      {selected && (
        <span class="selected-mark" aria-hidden="true">
          ✓
        </span>
      )}
    </button>
  );
}

interface CubCardProps {
  card: GameCard | undefined;
}

export function CubCard({ card }: CubCardProps) {
  if (!card) {
    return (
      <div class="playing-card cub-card empty-card" aria-label="Stock empty">
        <span>Empty</span>
      </div>
    );
  }

  return (
    <div class="playing-card cub-card" aria-label={`The cub is rank ${card.rank}`}>
      <span class="card-rank top-rank">{card.rank}</span>
      <span class="card-emblem" aria-hidden="true">
        狼
      </span>
      <span class="card-rank bottom-rank">{card.rank}</span>
    </div>
  );
}
