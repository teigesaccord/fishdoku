## Purpose

Mlee Mode is an opt-in assist that makes one puzzle easier. It hides the timer and par, and it crosses off the cells that placed fish rule out. In exchange, a puzzle that uses it before its first solve earns no fish.

## ADDED Requirements

### Requirement: Mlee toggle per puzzle
Each puzzle, identified by its mode and date, SHALL have its own Mlee Mode toggle on the puzzle page, in both Classic and Deep Water. The toggle SHALL be off for any puzzle the player has not turned it on for. Turning Mlee on for one puzzle SHALL NOT turn it on for the other mode on the same date or for any other date.

#### Scenario: Off by default
- **WHEN** the player opens a puzzle they have never turned Mlee on for
- **THEN** Mlee Mode is off and the timer and par are shown

#### Scenario: Next day starts off
- **WHEN** the player turned Mlee on for yesterday's Classic puzzle and opens today's Classic puzzle
- **THEN** Mlee Mode is off for today's puzzle

#### Scenario: Modes are independent
- **WHEN** the player solves today's Classic puzzle without Mlee and then turns Mlee on for today's Deep Water puzzle
- **THEN** the Classic puzzle keeps its fish and Mlee is on only for the Deep Water puzzle

### Requirement: Turning Mlee on before the first solve is permanent
For a puzzle that has never been solved, turning Mlee on SHALL require a confirmation that tells the player the puzzle will not earn a fish. A single tap SHALL NOT be enough. Once confirmed, the puzzle becomes a Mlee puzzle. Until that puzzle is first solved, Mlee SHALL stay on and the player SHALL NOT be able to turn it off. A puzzle SHALL stay a Mlee puzzle after reloads, revisits, clearing the board and solving it.

#### Scenario: Confirmation required
- **WHEN** the player taps the Mlee toggle once on an unsolved puzzle and does not confirm
- **THEN** Mlee stays off and the puzzle can still earn a fish

#### Scenario: Confirmed
- **WHEN** the player turns Mlee on and confirms on an unsolved puzzle
- **THEN** Mlee is on and the toggle cannot be turned off for that puzzle

#### Scenario: Clear does not undo it
- **WHEN** the player clears the board of an unsolved Mlee puzzle
- **THEN** Mlee is still on and the puzzle is still a Mlee puzzle

#### Scenario: Reload keeps it
- **WHEN** the player turns Mlee on for a puzzle, reloads and opens the same puzzle
- **THEN** Mlee is still on

### Requirement: Free toggle after the first solve
Once a puzzle has been solved, whether with or without Mlee, the player SHALL be able to turn Mlee on and off freely, without a confirmation. Doing so SHALL NOT change whether the puzzle is a Mlee puzzle, the fish it earned, its recorded solve time, its par result or its share text.

#### Scenario: Mlee on a replay of a normal solve
- **WHEN** the player solved a puzzle without Mlee, clears it and turns Mlee on
- **THEN** Mlee turns on without a confirmation and the fish earned by the first solve is unchanged

#### Scenario: Mlee off after a Mlee solve
- **WHEN** the player solved a Mlee puzzle and turns Mlee off
- **THEN** Mlee turns off and the puzzle still has no fish

### Requirement: Automatic rule-out
While Mlee is on, every empty cell that cannot hold a fish because of a fish already on the board SHALL be shown crossed off. In Classic these are the cells in the same row, the same column or the same pond as a fish, and the 8 cells around it. The automatic marks SHALL be worked out from the fish currently on the board. They SHALL look different from the player's own ruled-out marks, and they SHALL NOT change any cell's saved state. When a fish is removed, the marks it caused SHALL disappear unless another fish also rules out that cell. The player's own marks SHALL be unaffected. While Mlee is off, no automatic marks SHALL be shown.

#### Scenario: Placing a fish crosses off its lines, pond and neighbours
- **WHEN** Mlee is on and the player places a fish at (row 3, col 3) of a Classic puzzle
- **THEN** every other empty cell in row 3, column 3, that fish's pond and the 8 cells around (3,3) is shown with the automatic mark

#### Scenario: Removing the fish removes its marks
- **WHEN** Mlee is on and the player removes the only fish on the board
- **THEN** no automatic marks are shown, and every cell the player marked ruled out by hand is still ruled out

#### Scenario: Marks shared by two fish
- **WHEN** two fish both rule out a cell and the player removes one of them
- **THEN** that cell still shows the automatic mark

#### Scenario: Automatic marks are not saved as player marks
- **WHEN** Mlee is on, the player places a fish and then turns Mlee off on a solved puzzle
- **THEN** only the cells the player marked by hand are shown ruled out

#### Scenario: Tap cycle unchanged
- **WHEN** Mlee is on and the player taps an empty cell that shows the automatic mark
- **THEN** the cell becomes ruled out as on any empty cell, following the normal tap cycle

### Requirement: Timer and par hidden in Mlee
While Mlee is on, the puzzle page SHALL NOT show the elapsed time or the par time.

#### Scenario: Playing with Mlee
- **WHEN** the player views a puzzle with Mlee on
- **THEN** neither the timer nor the par time is shown

#### Scenario: Turning Mlee off after a solve
- **WHEN** the player turns Mlee off on a solved puzzle
- **THEN** the timer and par are shown again

### Requirement: Mlee help
The "How to play" screen SHALL explain Mlee Mode: what it does, that it applies to one puzzle in one mode, and that a puzzle where Mlee is turned on before it is solved earns no fish.

#### Scenario: Reading about Mlee
- **WHEN** a player opens "How to play"
- **THEN** it includes a Mlee Mode section saying it hides the timer, crosses off impossible cells, and costs that puzzle's fish
