## 1. Storage

- [x] 1.1 Add optional `forfeit` and `assist` booleans to `StoredBoard`, `readBoard` and `writeBoard` in `src/storage.ts`. Both default to `false` when missing or not a boolean. Verify with tests in `src/storage.test.ts` that a board saved before this change reads with both `false`, and that both fields survive a write and read back.

## 2. Core rule-out (pure logic)

- [x] 2.1 Add `ruledOutBy(puzzle, board)` to `src/core/rules.ts`. It returns the empty cells that share a row, column or pond with a fish, or are one of its 8 neighbours. Verify with tests in `src/core/rules.test.ts` covering:
  - a fish at (3,3), whose row, column, pond and neighbours are returned;
  - a cell ruled out by two fish, which stays after either one is removed;
  - fish cells and hand-ruled-out cells, which are never returned.
- [x] 2.2 Add `deepRuledOutBy(puzzle, board)` to `src/core/deep/rules.ts`. It applies the same rule within the fish's own layer, plus the cell at the same position in the other layer and the four cells beside it there. Verify with tests in `src/core/deep/rules.test.ts` that a surface fish at (4,4) marks deep (4,4), (3,4), (5,4), (4,3) and (4,5), but not deep (5,5).

## 3. Fish and clear rules in the app

- [x] 3.1 Load and save `forfeit` and `assist` in `src/app.ts`: in `load()`, in the save after each change, and when switching dates or modes. Verify with an app test that Mlee turned on for one `(mode, date)` is off for the other mode on that date and for the next date.
- [x] 3.2 Make `ensureFish()` return `null` when `forfeit` is set, before any aquarium lookup or write, and update its callers. Verify with app tests that solving a Mlee puzzle adds no fish, and that reloading a solved Mlee puzzle still leaves no fish for that `(mode, date)` (no backfill).
- [x] 3.3 Make `clear()` keep `forfeit` and `assist`. Verify with an app test: turn Mlee on, clear, solve; Mlee stayed on and no fish was added.
- [x] 3.4 Add the toggle state rules. If the puzzle has never been solved and is not a Mlee puzzle, turning Mlee on sets both `forfeit` and `assist`. If it is a Mlee puzzle that has never been solved, the toggle can't be turned off. Once solved, the toggle only flips `assist`. Verify with app tests for each case. One test must check that turning Mlee on after a normal solve leaves that solve's fish and recorded solve time unchanged.

## 4. Board rendering

- [x] 4.1 Add an `autoMarks` argument to `ModeAdapter.render`. Pass `ruledOutBy` or `deepRuledOutBy` when `assist` is on and an empty set otherwise. Verify with an app test that placing a fish with Mlee on shows automatic marks, and that with Mlee off none are shown.
- [x] 4.2 In `src/ui/board.ts`, draw automatic marks on empty cells using their own class, separate from hand-placed ruled-out marks, and leave the tap cycle unchanged. Verify with tests in `src/ui/board.test.ts` that:
  - auto-marked cells get the new class;
  - hand-ruled-out cells keep their existing class;
  - tapping an auto-marked cell makes it ruled out.
- [x] 4.3 Do the same in `src/ui/deep-board.ts`, covering both layers and the small layer maps. Verify with a test in `src/ui/deep-board.test.ts` that a surface fish's marks appear on the deep layer and on its layer map.
- [x] 4.4 Add styles to `src/ui/theme.css` for the automatic mark (lighter or dimmer than a hand mark), the Mlee toggle and its held-on state, and the solved badge for a Mlee solve. Verify by checking them in the browser with `npm run dev`, in light and dark and on a phone-sized window.

## 5. Header: toggle, timer and par

- [x] 5.1 Move the two-tap confirmation in `src/app.ts` out of the Clear code into a shared helper, without changing Clear's behaviour. Verify that the existing Clear confirmation tests still pass.
- [x] 5.2 Add the Mlee toggle to `src/ui/header.ts`, on the puzzle page only:
  - The first tap on a puzzle that is unsolved and not yet a Mlee puzzle asks "no fish" and reverts after the timeout. The second tap confirms.
  - While Mlee can't be turned off, the toggle is shown on and disabled, with a title saying why.
  - After a solve, it switches with no confirmation.

  Verify with header and app tests: a single tap without confirming leaves Mlee off, a second tap turns it on, and a disabled toggle ignores taps.
- [x] 5.3 While `assist` is on, hide the elapsed time and leave par out of the puzzle label in both modes. Verify with a header test that a 9×9 puzzle with Mlee on shows the date, number and weekday but no par and no timer, and that both reappear when Mlee is turned off after a solve.
- [x] 5.4 Mark a solved Mlee puzzle's solved badge differently. Verify with a header test that reopening a solved Mlee puzzle shows the Mlee badge style and does not replay the win screen.

## 6. Win screen and share text

- [x] 6.1 Add `mlee` to `WinModel` in `src/ui/win.ts`. When it is set, show "Solved in Mlee Mode" with no time, par result or fish, for both Classic and Deep Water. Verify with tests in `src/ui/win.test.ts` for each mode.
- [x] 6.2 Make share text follow `forfeit`, never `assist`. A Mlee puzzle's share text names the puzzle, its size, "solved in Mlee Mode" and the link, with no time, par result or species. Verify with tests that:
  - the Classic and the Deep Water (`Fishdoku Deep #`, `2×8×8`, `#/deep/<date>`) Mlee share texts have that content;
  - a normal solve shares the same text whether Mlee is on or off.
- [x] 6.3 Make sure the par result and rarity tier code never runs for a Mlee puzzle. Verify with an app test that a Mlee solve records no tier, alongside the existing untimed-solve tests in `src/core/par.test.ts`.

## 7. Help and final checks

- [x] 7.1 Add a "Mlee Mode" section to `src/ui/help.ts`. It says Mlee hides the timer, crosses off cells that can't hold a fish, applies to one puzzle in one mode, and costs that puzzle's fish if turned on before it is solved. Verify with a test in `src/ui/help.test.ts` that the section and those points are present.
- [x] 7.2 Run `npm test` and `npm run build`. Verify that both pass with no type errors.
- [x] 7.3 Play it by hand with `npm run dev`:
  - Turn Mlee on for today's Deep Water and confirm; reload and check it is still on.
  - Clear and check it is still on.
  - Solve; check there is no fish, the Mlee win screen and share text appear, and the badge has the Mlee style.
  - Check that today's Classic still earns a fish normally.
  - Check that the next date starts with Mlee off.
