# AGENTS.md

Rules for every agent (and human) working in this repo. If something here conflicts with a request, ask before deviating.

## Project

**Door Wars** (working title): a browser Battleship game themed around property management. Two rival property management (PM) companies try to win each other's doors. One human plays against a computer opponent.

- Must be playable from a public link, on desktop and phones.
- The repo is public: never commit secrets, tokens, or personal data.

## Game rules

### Theme vocabulary

Use these terms consistently in UI copy, code, and tests.

| Battleship  | Door Wars                          |
| ----------- | ---------------------------------- |
| Board       | Portfolio                          |
| Ship        | Property                           |
| Ship cell   | Door                               |
| Hit         | Door won                           |
| Miss        | Vacant lot                         |
| Sunk        | Property acquired                  |
| Win         | Won every door (all 17)            |

### Properties

Each player's portfolio is a 10×10 grid (columns A–J, rows 1–10) holding exactly these 5 properties, 17 doors total:

| Property           | Doors |
| ------------------ | ----- |
| Apartment Community | 5    |
| HOA                | 4     |
| Mixed-Use Building | 3     |
| Townhomes          | 3     |
| Duplex             | 2     |

### Placement

- Properties are horizontal or vertical, fully on the grid, and do not overlap.
- Properties may not touch, including diagonally.
- The player can place each property manually (with rotate) or press **Randomize**. Both paths must work with touch, mouse, and keyboard (no drag-only interactions).
- The computer's placement is random and follows the same rules.

### Turns

- One shot per turn, alternating. A hit does not grant an extra shot.
- The human goes first.
- Shooting an already-targeted cell is not allowed (the UI prevents it; the game logic rejects it).
- When a property is fully won, announce which property was acquired (e.g., "You acquired their Duplex"). Do not reveal which property a single hit belongs to until it is acquired.
- The first company to win all 17 doors wins. Offer **Play again** at the end.

## Computer opponent

Three difficulties, chosen before the game starts. **The computer never cheats.** It may only use information a human would have: its own shot history, hit/miss results, which properties have been acquired (and their cells), and the placement rules (including no-touching).

- **Easy:** fires at random untargeted cells. Does not follow up on hits.
- **Medium:** hunt/target. It hunts on a checkerboard pattern sized to the smallest remaining property. After a hit, it targets neighboring cells, then extends along the line once the orientation is known, until the property is acquired.
- **Hard:** a real competitor. Uses probability density. On each turn it counts every legal placement of each remaining property given all known information (misses, unresolved hits, acquired properties, and the no-touch rule, so cells around an acquired property are known to be empty) and fires at the highest-scoring cell. Unresolved hits get a strong weight so it finishes properties it has found.

Required benchmark (automated, fixed seeds, at least 1,000 simulated games against random placements): mean shots to win must satisfy **Hard < Medium < Easy**, and Hard must average **under 50 shots**. A change that weakens Hard below this benchmark fails CI.

## Tech stack

- **Vite + TypeScript** (strict mode), no UI framework. Plain DOM and CSS.
- **npm** with a committed `package-lock.json`. Node version is pinned in `.nvmrc` (current LTS).
- No runtime dependencies unless there is a clear reason, stated in the PR description.
- No analytics, tracking, cookies, external fonts or CDNs, or sound.
- No real PM company names or logos. Company names in the game are fictional.

### Layout

```
src/
  game/   # pure rules: board, placement, shots, win detection. No DOM.
  ai/     # Easy/Medium/Hard opponents. Pure functions of the information they are allowed to see.
  ui/     # DOM rendering and input handling only.
  main.ts
tests/
  unit/   # Vitest
  e2e/    # Playwright
```

- `game/` and `ai/` must not import from `ui/` or touch the DOM.
- All randomness goes through an injectable seeded RNG so games are reproducible. `?seed=<n>` in the URL fixes the seed (used by e2e tests and bug reports).

### Mobile and accessibility

- Must work on a 360px-wide viewport with no horizontal scrolling. On narrow screens, show one portfolio at a time with a clear toggle, or stack them.
- Tap targets stay usable on phones. The full 10×10 grid fits the viewport width.
- Do not rely on color alone: hits, misses, and acquired properties also get distinct symbols or patterns.
- Every action works by keyboard. Grid cells have accessible labels (e.g., "B7, door won"). Turn results are announced via an `aria-live` region.

## Commands

These are the canonical scripts. Keep them working.

| Command              | Purpose                                 |
| -------------------- | --------------------------------------- |
| `npm ci`             | Install                                 |
| `npm run dev`        | Local dev server                        |
| `npm run build`      | Production build to `dist/`             |
| `npm run typecheck`  | `tsc --noEmit`                          |
| `npm run lint`       | ESLint + Prettier check                 |
| `npm test`           | Vitest unit tests (including AI benchmark) |
| `npm run test:e2e`   | Playwright tests                        |

## Testing

"Fully debugged" means all of the following pass in CI on every PR:

- **Unit tests (Vitest)** for all of `game/` and `ai/`: placement validity (bounds, overlap, no-touch), randomized placement always legal, shot handling, duplicate-shot rejection, acquisition and win detection, and each AI never firing at an already-targeted cell or using hidden information.
- **AI benchmark** as specified above.
- **End-to-end tests (Playwright)** on desktop Chromium plus a mobile viewport (e.g., Pixel 7 and iPhone 14 emulation): place properties manually and by Randomize, play a full seeded game to a win and to a loss, check Play again, and verify no horizontal scroll on mobile.
- **Typecheck, lint, and build** succeed.
- **No console errors** during e2e runs. Treat any as a test failure.

Every bug fix comes with a test that fails without the fix.

## Deployment

- Hosted on **GitHub Pages** via a GitHub Actions workflow that builds and deploys on every push to `main`.
- Public URL: https://swinterweather29104.github.io/Friday11th/ (Vite `base` must be `/Friday11th/`).
- Pages must be set to "Source: GitHub Actions" in the repo settings (a one-time step for the repo owner).
- After a deploy, smoke-check the live URL on desktop and mobile widths.

## Working together

- **Branches:** `devin/<unix-timestamp>-<short-slug>`. Never push to `main`.
- **PRs:** one feature or fix per PR, kept small and reviewable. The description says what changed and how it was tested, and includes screenshots for UI changes (desktop and mobile).
- **CI must be green** before asking for review. Fix failures yourself.
- **Merging:** the repo owner reviews and merges (squash merge). Agents never merge their own PRs.
- **Scope:** don't make unrelated refactors or add dependencies or features beyond the request. Raise ideas in the PR or chat instead.
- **Ask before** changing game rules, AI difficulty definitions, the stack, hosting, or anything in this file. Changes to AGENTS.md go through a PR like any other change.
