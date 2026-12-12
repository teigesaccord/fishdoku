## ADDED Requirements

### Requirement: Deep Water automatic rule-out
While Mlee is on for a Deep Water puzzle, the automatic rule-out SHALL cover, for every fish on the board: the cells in the same row, column and pond of its own layer and the 8 cells around it in that layer; the cell at the same position in the other layer (the pillar); and the cells beside that pillar cell in the other layer (the "+" shadow). Cells diagonal to the pillar cell in the other layer SHALL NOT be marked. The marks SHALL be shown on both layers, including on the small layer maps.

#### Scenario: Pillar and shadow crossed off
- **WHEN** Mlee is on and the player places a fish at (row 4, col 4) of the surface layer
- **THEN** (4,4), (3,4), (5,4), (4,3) and (4,5) of the deep layer show the automatic mark

#### Scenario: Diagonal across layers left open
- **WHEN** Mlee is on and the player places a fish at (row 4, col 4) of the surface layer, and no other fish rules out (row 5, col 5) of the deep layer
- **THEN** (5,5) of the deep layer does not show the automatic mark

## MODIFIED Requirements

### Requirement: Deep Water win
When the tank becomes solved, the timer SHALL stop, the board SHALL lock, and a win screen SHALL be shown that names the Deep Water puzzle. If Mlee is off, the win screen SHALL show its solve time, that solve's result against the Deep Water par and the Deep Water fish the solve added to the player's aquarium. If Mlee is on, the win screen SHALL say the tank was solved in Mlee Mode, without a solve time or par result, and SHALL show no fish for a Mlee puzzle. Reopening a solved Deep Water puzzle SHALL show the solved tank and the solved indicator without replaying the win screen.

#### Scenario: Solving the tank
- **WHEN** a player places the last fish so the tank is solved
- **THEN** the win screen is shown with the Deep puzzle number and solve time

#### Scenario: Deep win reports par and the fish earned
- **WHEN** a player solves a Deep Water tank in under its 6:00 par
- **THEN** the win screen shows the solve time, that it was under par, and the Deep Water fish earned

#### Scenario: Solving a Deep Water Mlee puzzle
- **WHEN** a player solves a Deep Water Mlee puzzle
- **THEN** the win screen names the Deep puzzle and says it was solved in Mlee Mode, with no time, par result or fish

### Requirement: Deep Water share text
The share text for a solved Deep Water puzzle SHALL name the mode, puzzle number and tank size, include the first solve time, its result against the Deep Water par and the species of fish it earned, and link to that Deep Water puzzle. It SHALL NOT reveal any fish positions. For a solved Deep Water Mlee puzzle, the share text SHALL say it was solved in Mlee Mode and omit the time, the par result and the species.

#### Scenario: Sharing a Deep result
- **WHEN** a player shares Deep #3, a 2 x 8 x 8 tank solved in 12:04
- **THEN** the copied text contains "Fishdoku Deep #3", "2×8×8", "12:04", that the solve was over par, and a link ending in `#/deep/<date>`

#### Scenario: Deep par shown while playing
- **WHEN** a player is playing an unsolved Deep Water tank with Mlee off
- **THEN** the header shows the elapsed time and the 6:00 par

#### Scenario: Sharing a Deep Mlee solve
- **WHEN** a player shares a solved Deep Water Mlee puzzle
- **THEN** the copied text contains "Fishdoku Deep #" with its number, "2×8×8", that it was solved in Mlee Mode, and a link ending in `#/deep/<date>`, with no time, par result or species
