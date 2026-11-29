## MODIFIED Requirements

### Requirement: Daily Deep Water puzzle
Each calendar date on or after the Deep Water launch date SHALL have one Deep Water puzzle, the same for every player, derived from that date. Deep Water SHALL have its own launch date, which is the date the mode is released. The puzzle label SHALL read "Deep #K", where K is 1 on the Deep Water launch date and increases by one per day, and SHALL also name the weekday of the displayed date.

#### Scenario: Same date, same tank for everyone
- **WHEN** two players open the Deep Water puzzle for the same date
- **THEN** they see the same tank

#### Scenario: Numbering
- **WHEN** the Deep Water puzzle for the day after the Deep Water launch date is opened
- **THEN** it is labeled "Deep #2"

#### Scenario: Weekday in the Deep label
- **WHEN** the player views a Deep Water puzzle dated on a Saturday
- **THEN** the label names Saturday alongside the Deep puzzle number and date

#### Scenario: Deep size does not follow the weekday
- **WHEN** the player views Deep Water puzzles on a Monday and on the Friday of the same week
- **THEN** both tanks are two 8 x 8 layers, whatever the weekday shown
