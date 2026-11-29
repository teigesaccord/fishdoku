## MODIFIED Requirements

### Requirement: Puzzle label
The system SHALL display the date being viewed, its puzzle number and its weekday, where the launch date is puzzle #1 and each later day adds one. The weekday shown SHALL be the weekday of the displayed date, not the player's current day.

#### Scenario: Puzzle numbering
- **WHEN** the player views the date three days after launch
- **THEN** the label shows puzzle #4 along with the date

#### Scenario: Weekday in the label
- **WHEN** the player views the Saturday puzzle
- **THEN** the label names Saturday alongside the date and puzzle number

#### Scenario: Browsing to an earlier date updates the weekday
- **WHEN** the player uses the previous-day control to move from a Monday puzzle to the Sunday before it
- **THEN** the label shows that earlier date with Sunday

#### Scenario: Weekday follows the viewed date, not today
- **WHEN** a player whose today is a Wednesday opens a link for a Saturday date
- **THEN** the label names Saturday

## ADDED Requirements

### Requirement: Every day of the week has a puzzle
Every calendar date from the launch date onward SHALL have exactly one Classic puzzle, including Saturdays and Sundays. No day of the week SHALL be skipped, and no day SHALL be treated as a bonus or lesser puzzle.

#### Scenario: Saturday puzzle
- **WHEN** the player opens a Saturday date on or after the launch date
- **THEN** a playable puzzle is shown with its own puzzle number

#### Scenario: Sunday puzzle
- **WHEN** the player opens a Sunday date on or after the launch date
- **THEN** a playable puzzle is shown with its own puzzle number

#### Scenario: Consecutive days are all playable
- **WHEN** the player steps with the next-day control across a full week from a Monday puzzle
- **THEN** seven playable puzzles are seen, one per day, with puzzle numbers increasing by one

### Requirement: Daily puzzle help
The "How to play" screen SHALL state that every day of the week has a puzzle and SHALL show the weekday size ramp, so a player can tell that weekend puzzles are regular daily puzzles rather than optional extras.

#### Scenario: Reading the daily puzzle section
- **WHEN** a player opens "How to play"
- **THEN** the daily puzzle section says a puzzle exists on every day of the week and lists the size for each weekday

#### Scenario: Weekend days named in the ramp
- **WHEN** a player reads the weekday size ramp
- **THEN** Saturday and Sunday appear in it with their sizes

#### Scenario: Ramp matches the puzzles actually played
- **WHEN** a player reads the size listed for a weekday and then opens a puzzle on that weekday
- **THEN** the puzzle's size matches the size listed
