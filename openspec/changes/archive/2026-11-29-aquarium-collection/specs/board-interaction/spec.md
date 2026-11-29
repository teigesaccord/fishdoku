## MODIFIED Requirements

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

## ADDED Requirements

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
