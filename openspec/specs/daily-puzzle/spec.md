# daily-puzzle Specification

## Purpose
Gives every player the same puzzle on a given calendar date and lets them go back and play puzzles from earlier dates.

## Requirements

### Requirement: Date determines the puzzle
The puzzle for a calendar date SHALL be derived only from that date, using the generator version assigned to that date. All players who open the same date SHALL get the same puzzle.

#### Scenario: Same date, same puzzle for everyone
- **WHEN** two players on different devices open the puzzle for 2026-11-16
- **THEN** they see identical puzzles

### Requirement: Size by day of week
The puzzle size SHALL be determined by the day of the week of its date:

| Day       | Size    |
|-----------|---------|
| Monday    | 7 x 7   |
| Tuesday   | 8 x 8   |
| Wednesday | 9 x 9   |
| Thursday  | 10 x 10 |
| Friday    | 11 x 11 |
| Saturday  | 9 x 9   |
| Sunday    | 8 x 8   |

#### Scenario: Monday puzzle
- **WHEN** the puzzle for Monday 2026-11-16 is opened
- **THEN** it is a 7 x 7 puzzle

#### Scenario: Friday puzzle
- **WHEN** the puzzle for Friday 2026-11-20 is opened
- **THEN** it is an 11 x 11 puzzle

### Requirement: Today's puzzle by default
When the player opens the site without specifying a date, the system SHALL show the puzzle for the current date in the player's local time zone.

#### Scenario: Opening the site
- **WHEN** a player opens the site with no date in the URL
- **THEN** the puzzle for their current local date is shown

### Requirement: Browsing past puzzles
The player SHALL be able to move to the previous and next date's puzzle. Navigation SHALL NOT go later than the current local date, or earlier than the launch date (the first puzzle).

#### Scenario: Go to previous day
- **WHEN** the player is viewing 2026-11-16 and chooses previous
- **THEN** the puzzle for 2026-11-15 is shown

#### Scenario: Cannot go into the future
- **WHEN** the player is viewing today's puzzle
- **THEN** the next-day control is disabled

#### Scenario: Cannot go before launch
- **WHEN** the player is viewing the launch date's puzzle
- **THEN** the previous-day control is disabled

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
