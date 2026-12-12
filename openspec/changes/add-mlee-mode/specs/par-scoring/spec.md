## MODIFIED Requirements

### Requirement: Par shown while playing
While an unsolved puzzle is on screen with Mlee off, the system SHALL show that puzzle's par time alongside the running timer, so the player can tell whether they are ahead or behind. While Mlee is on, neither SHALL be shown.

#### Scenario: Reading par during play
- **WHEN** a player views an unsolved 9 x 9 puzzle
- **THEN** the header shows both the elapsed time and the 2:00 par

#### Scenario: Par hidden in Mlee
- **WHEN** a player views an unsolved 9 x 9 puzzle with Mlee on
- **THEN** the header shows neither the elapsed time nor the par

### Requirement: Par result at the solve
When a puzzle is solved, the system SHALL report the solve time relative to that puzzle's par: whether the player was under or over par, and by how much. A solve with no recorded time SHALL report no par result rather than treating the time as zero. A Mlee puzzle SHALL report no par result and claim no rarity tier.

#### Scenario: Under par
- **WHEN** a player solves a 7 x 7 puzzle in 0:42
- **THEN** the result is reported as under par by 18 seconds

#### Scenario: Over par
- **WHEN** a player solves a 7 x 7 puzzle in 1:20
- **THEN** the result is reported as over par by 20 seconds

#### Scenario: Untimed solve
- **WHEN** a puzzle that was solved before solve times were recorded is opened
- **THEN** no par result and no rarity tier are claimed for it

#### Scenario: Mlee solve
- **WHEN** a player solves a Mlee puzzle
- **THEN** no par result and no rarity tier are claimed for it
