## MODIFIED Requirements

### Requirement: Win
When the board becomes solved, the system SHALL show an ASCII art win screen and stop accepting changes to that puzzle's cells. If Mlee is off, the win screen SHALL report the solve time relative to that puzzle's par and show the fish the solve added to the player's aquarium. If Mlee is on, the win screen SHALL say the puzzle was solved in Mlee Mode and SHALL NOT show a solve time or a par result. For a Mlee puzzle it SHALL NOT show any fish. The player SHALL be able to dismiss the win screen and view the solved board.

#### Scenario: Placing the final fish
- **WHEN** the player places the last fish so that the board is solved
- **THEN** the win screen is shown

#### Scenario: Solved board is locked
- **WHEN** the player taps a cell on a solved puzzle
- **THEN** the cell does not change

#### Scenario: Win screen reports par and the new fish
- **WHEN** the player solves a puzzle faster than its par time
- **THEN** the win screen shows the solve time, that it was under par, and the fish added to the aquarium

#### Scenario: Solving a Mlee puzzle
- **WHEN** the player solves a Mlee puzzle
- **THEN** the win screen says it was solved in Mlee Mode and shows no time, no par result and no fish

### Requirement: Clear board
The player SHALL be able to reset an unsolved puzzle's board to all-empty. The reset SHALL require confirmation so that a single accidental tap cannot wipe progress. Clearing SHALL NOT turn Mlee off for a puzzle where it cannot be turned off, and SHALL NOT change whether the puzzle is a Mlee puzzle.

#### Scenario: Reset with confirmation
- **WHEN** the player chooses clear and confirms
- **THEN** every cell on the board becomes empty

#### Scenario: Reset cancelled
- **WHEN** the player chooses clear and then cancels
- **THEN** the board is unchanged

#### Scenario: Clearing a Mlee puzzle
- **WHEN** the player clears an unsolved Mlee puzzle and then solves it
- **THEN** Mlee stayed on throughout and the solve earns no fish

### Requirement: Solved indicator
The date navigation SHALL indicate whether the puzzle currently being viewed has been solved. A solved Mlee puzzle SHALL be marked differently from a puzzle solved without Mlee.

#### Scenario: Revisiting a solved puzzle
- **WHEN** the player opens a date they previously solved
- **THEN** the solved board is shown with a solved indicator, without replaying the win screen

#### Scenario: Revisiting a puzzle solved in Mlee
- **WHEN** the player opens a Mlee puzzle they previously solved
- **THEN** the solved indicator shows that it was solved in Mlee Mode

### Requirement: Share text
The share text for a solved puzzle SHALL name the puzzle and its size, include the first solve time, its result against that puzzle's par and the species of fish it earned, and link to that puzzle. It SHALL NOT reveal any fish positions. The share text for a solved Mlee puzzle SHALL say it was solved in Mlee Mode and SHALL omit the time, the par result and the species. Whether Mlee is on at the moment of sharing SHALL NOT change the share text.

#### Scenario: Sharing a classic result
- **WHEN** a player shares a 7 x 7 puzzle solved in 0:42
- **THEN** the copied text shows the time, that it was under the 1:00 par, the species earned, and a link to that date

#### Scenario: No positions revealed
- **WHEN** a player shares any solved puzzle
- **THEN** the text does not show where any fish is

#### Scenario: Untimed solve
- **WHEN** a player shares a puzzle that has no recorded solve time
- **THEN** the text omits the time, the par result and the species rather than showing a zero

#### Scenario: Sharing a Mlee solve
- **WHEN** a player shares a solved Mlee puzzle
- **THEN** the copied text names the puzzle and its size, says it was solved in Mlee Mode, links to that date, and shows no time, par result or species

#### Scenario: Sharing a normal solve with Mlee on for replay
- **WHEN** a player who solved a puzzle without Mlee turns Mlee on and shares it
- **THEN** the copied text is the same as for that solve with Mlee off
