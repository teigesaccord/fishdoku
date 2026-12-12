## MODIFIED Requirements

### Requirement: Puzzle label
The system SHALL display the date being viewed, its puzzle number, its weekday and its par time, where the launch date is puzzle #1 and each later day adds one. The weekday shown SHALL be the weekday of the displayed date, not the player's current day. While Mlee is on, the label SHALL omit the par time.

#### Scenario: Puzzle numbering
- **WHEN** the player views the date three days after launch
- **THEN** the label shows puzzle #4 along with the date

#### Scenario: Weekday in the label
- **WHEN** the player views the Saturday puzzle
- **THEN** the label names Saturday alongside the date and puzzle number

#### Scenario: Browsing to an earlier date updates the weekday
- **WHEN** the player uses the previous-day control to move from a Monday puzzle to the Sunday before it
- **THEN** the label shows that earlier date with Sunday

#### Scenario: Par shown in the label
- **WHEN** the player views a 9 x 9 puzzle
- **THEN** the label shows the date, the puzzle number, the weekday and the 2:00 par

#### Scenario: Weekday follows the viewed date, not today
- **WHEN** a player whose today is a Wednesday opens a link for a Saturday date
- **THEN** the label names Saturday, with that date's par alongside it

#### Scenario: Par omitted in Mlee
- **WHEN** the player views a 9 x 9 puzzle with Mlee on
- **THEN** the label shows the date, the puzzle number and the weekday, without the par
