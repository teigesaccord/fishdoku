## MODIFIED Requirements

### Requirement: Date in the URL
The URL SHALL identify the date being viewed, so that a link opens that date's puzzle. A URL with a future, pre-launch or malformed date SHALL show today's puzzle instead. The tank page route `#/tank` is the one non-date route and SHALL open the aquarium rather than be treated as a malformed date.

#### Scenario: Shared link
- **WHEN** a player opens a link for 2026-11-10
- **THEN** the puzzle for 2026-11-10 is shown

#### Scenario: Future date in link
- **WHEN** a player opens a link for a date after their current local date
- **THEN** today's puzzle is shown

#### Scenario: Tank route is not a date
- **WHEN** a player opens `#/tank`
- **THEN** the tank page is shown, not today's puzzle

### Requirement: Puzzle label
The system SHALL display the date being viewed, its puzzle number, its weekday and its par time, where the launch date is puzzle #1 and each later day adds one. The weekday shown SHALL be the weekday of the displayed date, not the player's current day.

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
