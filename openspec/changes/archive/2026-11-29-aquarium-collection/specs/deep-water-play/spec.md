## MODIFIED Requirements

### Requirement: Deep Water win
When the tank becomes solved, the timer SHALL stop, the board SHALL lock, and a win screen SHALL be shown that names the Deep Water puzzle, its solve time and that solve's result against the Deep Water par. The win screen SHALL show the Deep Water fish the solve added to the player's aquarium. Reopening a solved Deep Water puzzle SHALL show the solved tank and the solved indicator without replaying the win screen.

#### Scenario: Solving the tank
- **WHEN** a player places the last fish so the tank is solved
- **THEN** the win screen is shown with the Deep puzzle number and solve time

#### Scenario: Deep win reports par and the fish earned
- **WHEN** a player solves a Deep Water tank in under its 6:00 par
- **THEN** the win screen shows the solve time, that it was under par, and the Deep Water fish earned

### Requirement: Deep Water share text
The share text for a solved Deep Water puzzle SHALL name the mode, puzzle number and tank size, include the first solve time, its result against the Deep Water par and the species of fish it earned, and link to that Deep Water puzzle. It SHALL NOT reveal any fish positions.

#### Scenario: Sharing a Deep result
- **WHEN** a player shares Deep #3, a 2 x 8 x 8 tank solved in 12:04
- **THEN** the copied text contains "Fishdoku Deep #3", "2×8×8", "12:04", that the solve was over par, and a link ending in `#/deep/<date>`

#### Scenario: Deep par shown while playing
- **WHEN** a player is playing an unsolved Deep Water tank
- **THEN** the header shows the elapsed time and the 6:00 par
