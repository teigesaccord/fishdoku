# par-scoring Specification

## Purpose
Gives every puzzle a par time derived from its grid size, compares the player's solve time against it, and turns that comparison into a rarity tier that decides which fish the solve earns.

## Requirements

### Requirement: Par time by grid size
Every puzzle SHALL have a par time determined only by its mode and grid size, taken from a fixed table. Par SHALL NOT depend on the date, the player, or the puzzle's contents.

| Mode | Size | Par |
|------|------|-----|
| Classic 7 x 7 | 1:00 |
| Classic 8 x 8 | 1:30 |
| Classic 9 x 9 | 2:00 |
| Classic 10 x 10 | 3:00 |
| Classic 11 x 11 | 4:00 |
| Deep Water 2 x 8 x 8 | 6:00 |

#### Scenario: Par for a Monday classic puzzle
- **WHEN** the player opens a 7 x 7 Classic puzzle
- **THEN** its par time is 1:00

#### Scenario: Par for a Deep Water puzzle
- **WHEN** the player opens any Deep Water puzzle
- **THEN** its par time is 6:00

#### Scenario: Par does not vary by date
- **WHEN** the player opens two different Friday 11 x 11 puzzles
- **THEN** both have the same par time

### Requirement: Par shown while playing
While an unsolved puzzle is on screen, the system SHALL show that puzzle's par time alongside the running timer, so the player can tell whether they are ahead or behind.

#### Scenario: Reading par during play
- **WHEN** a player views an unsolved 9 x 9 puzzle
- **THEN** the header shows both the elapsed time and the 2:00 par

### Requirement: Par result at the solve
When a puzzle is solved, the system SHALL report the solve time relative to that puzzle's par: whether the player was under or over par, and by how much. A solve with no recorded time SHALL report no par result rather than treating the time as zero.

#### Scenario: Under par
- **WHEN** a player solves a 7 x 7 puzzle in 0:42
- **THEN** the result is reported as under par by 18 seconds

#### Scenario: Over par
- **WHEN** a player solves a 7 x 7 puzzle in 1:20
- **THEN** the result is reported as over par by 20 seconds

#### Scenario: Untimed solve
- **WHEN** a puzzle that was solved before solve times were recorded is opened
- **THEN** no par result and no rarity tier are claimed for it

### Requirement: Rarity tier from the par margin
The system SHALL map each timed solve to one of four rarity tiers by comparing the solve time to that puzzle's par, using the same thresholds for every size: at or under half of par is tier 4, at or under three quarters is tier 3, at or under par is tier 2, over par is tier 1. The tier SHALL follow the ratio of solve time to par, not the absolute time saved.

#### Scenario: Same ratio, same tier at different sizes
- **WHEN** a player solves a 7 x 7 in 0:30 (par 1:00) and an 11 x 11 in 2:00 (par 4:00)
- **THEN** both solves are tier 4

#### Scenario: Slow solve is the common tier
- **WHEN** a player solves a puzzle in more than its par time
- **THEN** the solve is tier 1

#### Scenario: Boundary is inclusive
- **WHEN** a solve time equals exactly three quarters of that puzzle's par
- **THEN** the solve is tier 3, not tier 2

### Requirement: Par is scoring only
Par SHALL NOT affect which puzzle is generated for a date, its size, its puzzle number or its solution. Changing the par table SHALL NOT change any dated puzzle.

#### Scenario: Par table retuned
- **WHEN** the par table is changed and a puzzle from an earlier date is opened
- **THEN** that date's puzzle, size and puzzle number are unchanged

### Requirement: Par result is stable for a solved puzzle
Once a solve has been scored, its par result and rarity tier SHALL be kept with that solve and SHALL NOT be recomputed from a later par table.

#### Scenario: Par lowered after a solve
- **WHEN** the par for a size is reduced after the player has already solved a puzzle of that size
- **THEN** the fish already earned for that puzzle keeps its original tier
