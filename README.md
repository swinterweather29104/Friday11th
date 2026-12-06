# Door Wars

A property-management take on Battleship: two rival PM companies battle for each other's doors. Play in the browser against a computer opponent.

**Play:** https://swinterweather29104.github.io/Friday11th/

## Development

Requires Node (version in `.nvmrc`).

```sh
npm ci
npm run dev        # local dev server
npm run typecheck
npm run lint
npm test           # unit tests
npm run test:e2e   # browser tests (first run: npx playwright install chromium webkit)
npm run build
```

Project rules for contributors and agents live in [AGENTS.md](AGENTS.md).
