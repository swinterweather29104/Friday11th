# Door Wars bug log

Every bug found while building Door Wars, how it was found, and how it was
fixed. Newest first.

| #   | Bug                                                          | Found by                  | Fixed in                                                          |
| --- | ------------------------------------------------------------ | ------------------------- | ----------------------------------------------------------------- |
| 6   | No tab icon; browsers got a 404 for it                       | Bug hunt on the live site | [PR #7](https://github.com/swinterweather29104/Friday11th/pull/7) |
| 5   | Property lists lost list navigation in Safari screen readers | Devin Review              | [PR #6](https://github.com/swinterweather29104/Friday11th/pull/6) |
| 4   | "Game seed" link replayed the first match after Play again   | Devin Review              | [PR #5](https://github.com/swinterweather29104/Friday11th/pull/5) |
| 3   | Repeat-shot browser test timed out                           | Browser tests             | [PR #5](https://github.com/swinterweather29104/Friday11th/pull/5) |
| 2   | Medium opponent could fire off the board                     | 1,000-game simulation     | [PR #4](https://github.com/swinterweather29104/Friday11th/pull/4) |
| 1   | A placement test used an off-board property                  | Unit tests                | [PR #3](https://github.com/swinterweather29104/Friday11th/pull/3) |

## 6. No tab icon

- **Symptom:** the browser tab and phone bookmarks showed a blank icon, and
  every visit requested `favicon.ico` and got a 404.
- **Cause:** the page never declared an icon.
- **Fix:** added `public/favicon.svg` (a door) and linked it from `index.html`.
- **Guard:** browser tests now fail on any failed or 4xx/5xx request, and one
  test fetches the icon.

## 5. Property lists lost list navigation in Safari

- **Symptom:** VoiceOver users on iPhone or Mac could read the "Their
  properties" and "Your properties" entries but could not navigate them as
  lists.
- **Cause:** the restyle removed the bullets with `list-style: none`, and
  Safari stops treating such a list as a list.
- **Fix:** both lists now set `role="list"` explicitly.

## 4. "Game seed" link replayed the wrong match

- **Symptom:** after Play again, the "Game seed" link in the footer still
  opened the first match, so it could not reproduce a rematch for a bug
  report.
- **Cause:** the seed was fixed at page load and rematches kept drawing from
  the same random streams.
- **Fix:** each rematch gets its own seed from a separate `next-match` stream,
  and the footer link updates to it.
- **Guard:** the full-game browser test checks the link after Play again.

## 3. Repeat-shot browser test timed out

- **Symptom:** the test for firing twice at the same cell hung on desktop,
  Android and iPhone.
- **Cause:** a test bug, not a game bug. Targeted cells are disabled on
  purpose, so nothing changed, and the test waited for a change.
- **Fix:** the test now checks that the cell is disabled and the status line
  is unchanged.

## 2. Medium opponent could fire off the board

- **Symptom:** when a line of hits reached the board edge, Medium could pick a
  cell past the edge. That position wrapped around to a real cell on the next
  row, for example "column K of row 1" became A2, a wasted or illegal shot.
- **Cause:** Medium extended a line of hits without checking the board edge.
- **Fix:** every cell Medium considers is bounds-checked first
  (`src/ai/medium.ts`).
- **Guard:** a regression test for a line of hits at the edge, and the
  simulator throws on any illegal shot across 1,000 games per difficulty.

## 1. A placement test used an off-board property

- **Symptom:** a unit test for valid portfolios failed.
- **Cause:** a test bug. The test placed a property starting in column J
  horizontally, which runs off the board. The rules were right to reject it.
- **Fix:** the test places that property vertically.

## Latest bug hunt: what was checked

- 3,000 complete simulated matches across Easy, Medium and Hard: no illegal
  shot, no repeat shot, no match that failed to finish.
- 12,600 random taps, double-taps and key presses across desktop, Android and
  iPhone sizes at 360px wide: no errors, no sideways scrolling, no stuck
  screen.
- The live site in Chromium and WebKit (Safari's engine) on phone portrait
  and landscape sizes.

The only issue found was #6.
