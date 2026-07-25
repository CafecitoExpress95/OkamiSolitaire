interface RulesPanelProps {
  onClose: () => void;
}

export function RulesPanel({ onClose }: RulesPanelProps) {
  return (
    <div class="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        class="modal rules-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rules-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          class="icon-button modal-close"
          type="button"
          aria-label="Close rules"
          onClick={onClose}
        >
          ×
        </button>
        <p class="eyebrow">Field guide</p>
        <h2 id="rules-title">How to hunt the Wolf</h2>
        <p>
          Empty the Wolf’s hand before you run out of captures. Select cards
          from both hands, review the equation, then commit the move.
        </p>

        <div class="rules-grid">
          <article>
            <strong>Perfect</strong>
            <span>One equal card captures one Wolf card. Draw the cub.</span>
          </article>
          <article>
            <strong>Sum</strong>
            <span>Two or more of your cards total one Wolf card. Draw the cub.</span>
          </article>
          <article>
            <strong>Split</strong>
            <span>
              One of your cards totals two or more Wolf cards. Deal the cub to
              the Wolf.
            </span>
          </article>
          <article>
            <strong>Over</strong>
            <span>
              One higher card captures one lower card. Deal the difference to
              the Wolf.
            </span>
          </article>
        </div>

        <h3>Scoring</h3>
        <p>
          Clear the Wolf and score the cards left in your hand. Fold or run out
          of moves and the Wolf scores its remaining hand. First to 100 wins.
        </p>

        <h3>Stock modes</h3>
        <p>
          <strong>Classic:</strong> when the stock is low, manually rebuild it
          from all cards not currently in either hand. Forget to shuffle and
          empty stock forces a fold, unless you clear the Wolf at the same time.
        </p>
        <p>
          <strong>Infinite:</strong> two decks begin the match. A newly shuffled
          deck is automatically added to the bottom whenever only one
          deck-minus-one remains.
        </p>

        <button class="primary-button" type="button" onClick={onClose}>
          Return to the table
        </button>
      </section>
    </div>
  );
}
