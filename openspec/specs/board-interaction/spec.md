# board-interaction Specification

## Purpose
How the player marks cells, sees rule conflicts, wins a puzzle, and keeps their progress on each day's puzzle.

## Requirements

### Requirement: Tap cycle
Each cell SHALL be in one of three states: empty, ruled out or fish. Tapping or clicking a cell SHALL advance its state in the order empty -> ruled out -> fish -> empty. Touch, mouse and keyboard activation SHALL all behave the same way.

#### Scenario: Mark a cell ruled out
- **WHEN** the player taps an empty cell
- **THEN** the cell becomes ruled out

#### Scenario: Place a fish
- **WHEN** the player taps a ruled-out cell
- **THEN** the cell holds a fish

#### Scenario: Clear a cell
- **WHEN** the player taps a cell holding a fish
- **THEN** the cell becomes empty

### Requirement: Conflict feedback
Any fish that is in conflict under `puzzle-rules` SHALL be visibly distinguished from non-conflicting fish. The feedback SHALL update immediately after each change.

#### Scenario: Conflict appears
- **WHEN** the player places a fish in the same row as an existing fish
- **THEN** both fish are shown in the conflict style

#### Scenario: Conflict clears
- **WHEN** the player removes one of two conflicting fish
- **THEN** the remaining fish is no longer shown in the conflict style

### Requirement: Win
When the board becomes solved, the system SHALL show an ASCII art win screen and stop accepting changes to that puzzle's cells. The win screen SHALL report the solve time relative to that puzzle's par and show the fish the solve added to the player's aquarium. The player SHALL be able to dismiss the win screen and view the solved board.

#### Scenario: Placing the final fish
- **WHEN** the player places the last fish so that the board is solved
- **THEN** the win screen is shown

#### Scenario: Solved board is locked
- **WHEN** the player taps a cell on a solved puzzle
- **THEN** the cell does not change

#### Scenario: Win screen reports par and the new fish
- **WHEN** the player solves a puzzle faster than its par time
- **THEN** the win screen shows the solve time, that it was under par, and the fish added to the aquarium

### Requirement: Clear board
The player SHALL be able to reset an unsolved puzzle's board to all-empty. The reset SHALL require confirmation so that a single accidental tap cannot wipe progress.

#### Scenario: Reset with confirmation
- **WHEN** the player chooses clear and confirms
- **THEN** every cell on the board becomes empty

#### Scenario: Reset cancelled
- **WHEN** the player chooses clear and then cancels
- **THEN** the board is unchanged

### Requirement: Progress persistence
Board state and solved status SHALL be saved per date in the player's browser after every change, and restored when that date's puzzle is opened again. The fish a solved date earned SHALL be saved with it, so that reopening that date does not add another fish. If browser storage is unavailable, the game SHALL remain fully playable without saving.

#### Scenario: Resume after reload
- **WHEN** the player marks some cells, reloads the page and opens the same date
- **THEN** the same cells are marked

#### Scenario: Progress kept per date
- **WHEN** the player makes progress on two different dates and switches between them
- **THEN** each date shows its own progress

#### Scenario: Storage blocked
- **WHEN** browser storage is unavailable
- **THEN** the puzzle still loads and can be played and solved

#### Scenario: Reopening a solved date adds no fish
- **WHEN** the player reopens a date they had already solved
- **THEN** the aquarium still holds one fish for that date and mode

### Requirement: Solved indicator
The date navigation SHALL indicate whether the puzzle currently being viewed has been solved.

#### Scenario: Revisiting a solved puzzle
- **WHEN** the player opens a date they previously solved
- **THEN** the solved board is shown with a solved indicator, without replaying the win screen

### Requirement: Share text
The share text for a solved puzzle SHALL name the puzzle and its size, include the first solve time, its result against that puzzle's par and the species of fish it earned, and link to that puzzle. It SHALL NOT reveal any fish positions.

#### Scenario: Sharing a classic result
- **WHEN** a player shares a 7 x 7 puzzle solved in 0:42
- **THEN** the copied text shows the time, that it was under the 1:00 par, the species earned, and a link to that date

#### Scenario: No positions revealed
- **WHEN** a player shares any solved puzzle
- **THEN** the text does not show where any fish is

#### Scenario: Untimed solve
- **WHEN** a player shares a puzzle that has no recorded solve time
- **THEN** the text omits the time, the par result and the species rather than showing a zero
