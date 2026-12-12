## MODIFIED Requirements

### Requirement: One fish per solved puzzle
The aquarium SHALL gain exactly one fish the first time a puzzle is solved in a mode, identified by that mode and date, unless that puzzle is a Mlee puzzle. Solving the same date again in the same mode SHALL NOT add another fish. A Mlee puzzle SHALL NOT add a fish when it is solved, when it is reopened, or at any later time.

#### Scenario: First solve adds a fish
- **WHEN** the player solves the Classic puzzle for a date for the first time
- **THEN** the aquarium gains one fish for that date and mode

#### Scenario: Replay after clear adds none
- **WHEN** the player clears a solved puzzle and solves it again
- **THEN** the aquarium still holds one fish for that date and mode

#### Scenario: Same date in both modes
- **WHEN** the player solves both the Classic and the Deep Water puzzle for the same date
- **THEN** the aquarium gains two fish, one per mode

#### Scenario: Mlee solve adds none
- **WHEN** the player solves a Mlee puzzle
- **THEN** the aquarium gains no fish for that date and mode

#### Scenario: Reopening a Mlee solve adds none
- **WHEN** the player reloads the page and reopens a solved Mlee puzzle
- **THEN** the aquarium still holds no fish for that date and mode

### Requirement: Aquarium counts match solved puzzles
The number of fish in the aquarium for a mode SHALL equal the number of distinct dates the player has solved in that mode, not counting Mlee puzzles.

#### Scenario: Count after solving three dates
- **WHEN** a player solves three different Classic dates
- **THEN** the tank page reports 3 Classic fish

#### Scenario: Mlee solves are not counted
- **WHEN** a player solves three different Classic dates, one of them as a Mlee puzzle
- **THEN** the tank page reports 2 Classic fish
