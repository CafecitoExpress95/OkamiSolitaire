# Okami Solitaire

Okami Solitaire is an installable, offline-friendly browser adaptation of
James Ernest's LOBO solitaire game. Empty the Wolf's hand through Perfect,
Sum, Split, and Over captures while racing it to 100 points.

## Play modes

Every match combines one difficulty with one stock mode:

| Difficulty | Ranks | Deck |
| --- | --- | --- |
| Easy | 1–8 | 40 cards |
| Ordinary | 1–9 | 45 cards |
| Hard | 1–10 | 50 cards |

- **Classic** exposes the remaining stock and unlocks a manual shuffle at
  7, 8, or 9 cards depending on difficulty. A shuffle rebuilds the deck minus
  cards in both active hands. Emptying the stock without shuffling forces a
  fold unless the same capture clears the Wolf.
- **Infinite** begins with two independently shuffled decks and automatically
  appends another complete deck at 39, 44, or 49 cards remaining.

## Development

Requirements: a current Node.js LTS release and npm.

```sh
npm install
npm run dev
```

Useful commands:

```sh
npm run check    # Type-check and run the rules tests
npm run assets   # Rebuild optimized artwork and PWA icons from refs/
npm run build    # Produce the static offline-capable build in dist/
npm run preview  # Preview the production build locally
```

The app has no server or runtime API dependency. Match state is saved to local
storage after every committed action. The service worker precaches the entire
application after the first successful visit, allowing later launches and play
without a network connection.

## Project structure

- `src/game/` — deterministic deck, move, scoring, stock, and persistence logic
- `src/components/` — setup, table, cards, rules, and result interfaces
- `scripts/optimize-assets.mjs` — reproducible artwork and icon optimization
- `refs/` — source rules and supplied Okami artwork

## Credits and license

LOBO was designed by James Ernest and published by Crab Fragment Labs. Okami
Solitaire's source code is distributed under GPL-3.0-only; see `LICENSE`.
