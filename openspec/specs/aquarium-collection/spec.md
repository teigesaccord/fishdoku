# aquarium-collection Specification

## Purpose
Keeps a personal collection of ASCII fish, one per puzzle the player has solved, and shows it on a tank page, so progress across the daily archive accumulates and gives a reason to come back tomorrow.

## Requirements

### Requirement: One fish per solved puzzle
The aquarium SHALL gain exactly one fish the first time a puzzle is solved in a mode, identified by that mode and date. Solving the same date again in the same mode SHALL NOT add another fish.

#### Scenario: First solve adds a fish
- **WHEN** the player solves the Classic puzzle for a date for the first time
- **THEN** the aquarium gains one fish for that date and mode

#### Scenario: Replay after clear adds none
- **WHEN** the player clears a solved puzzle and solves it again
- **THEN** the aquarium still holds one fish for that date and mode

#### Scenario: Same date in both modes
- **WHEN** the player solves both the Classic and the Deep Water puzzle for the same date
- **THEN** the aquarium gains two fish, one per mode

### Requirement: Fish are permanent
Once a fish has been earned it SHALL NOT be removed by clearing a board, navigating away, reloading the page, or replaying a puzzle.

#### Scenario: Clearing a solved board
- **WHEN** the player clears a puzzle they had solved
- **THEN** the fish it earned stays in the aquarium

### Requirement: Species from the solve's tier
Each fish's species SHALL be chosen from the rarity tier of the solve that earned it, using a per-mode species table holding four species per mode ordered from common to rare. Deep Water species SHALL be drawn from a rarer set than Classic species at the same tier.

#### Scenario: Fast solve earns a rare fish
- **WHEN** a player solves a puzzle in under half its par time
- **THEN** the fish added is that mode's rarest species

#### Scenario: Deep earns a rarer fish than classic at the same tier
- **WHEN** a player solves a Classic puzzle and a Deep Water puzzle and both solves are tier 2
- **THEN** the two fish are different species and the Deep Water one is the rarer of the two

#### Scenario: Untimed solve earns the common fish
- **WHEN** a puzzle with no recorded solve time is added to the aquarium
- **THEN** its fish is that mode's common species

### Requirement: Aquarium persists
The aquarium SHALL be saved in the player's browser and restored when the site is reopened. If browser storage is unavailable, the aquarium SHALL still work for the current visit and the game SHALL remain fully playable.

#### Scenario: Reload keeps the aquarium
- **WHEN** the player solves a puzzle, reloads the page and opens the tank page
- **THEN** the fish earned before the reload is still there

#### Scenario: Storage blocked
- **WHEN** browser storage is unavailable
- **THEN** the player can still play, solve, and see the fish earned during that visit

### Requirement: Aquarium counts match solved puzzles
The number of fish in the aquarium for a mode SHALL equal the number of distinct dates the player has solved in that mode.

#### Scenario: Count after solving three dates
- **WHEN** a player solves three different Classic dates
- **THEN** the tank page reports 3 Classic fish

### Requirement: Tank page
The site SHALL have a tank page at `#/tank` showing every fish in the aquarium in one tank, with a count of fish per mode and per tier. An aquarium with no fish SHALL show an empty tank and a prompt to play.

#### Scenario: Opening the tank page
- **WHEN** a player opens `#/tank`
- **THEN** the page shows their fish and counts, and no puzzle board

#### Scenario: Empty aquarium
- **WHEN** a player who has solved nothing opens `#/tank`
- **THEN** the page shows an empty tank and a prompt to play today's puzzle

### Requirement: Fish provenance
Tapping a fish on the tank page SHALL name the puzzle that earned it - mode, date, puzzle number, solve time and par result - and SHALL offer a link to that puzzle.

#### Scenario: Inspecting a fish
- **WHEN** the player taps a fish earned by the Classic puzzle for 2026-11-20
- **THEN** the page shows that date and puzzle number with its solve time and par result

### Requirement: Tank page navigation
While on the tank page the previous and next date controls SHALL be disabled, and the site SHALL offer a control that returns the player to today's puzzle. Opening the tank page SHALL NOT change which date's board is saved.

#### Scenario: Date controls on the tank page
- **WHEN** a player is on `#/tank`
- **THEN** the previous and next controls are disabled

#### Scenario: Returning to play
- **WHEN** the player chooses to play from the tank page
- **THEN** today's puzzle is shown with its saved progress intact

### Requirement: Reaching the tank page
The site SHALL offer a control for the tank page while a puzzle is on screen, and the win screen SHALL let the player tap the fish it just showed to open the tank page. While the tank page is open its own tank control SHALL be disabled.

#### Scenario: Tank control on the puzzle page
- **WHEN** a player on any puzzle date uses the tank control
- **THEN** the tank page opens showing their aquarium

#### Scenario: From the win screen
- **WHEN** a player taps the fish shown on the win screen
- **THEN** the win screen closes and the tank page opens with that fish among the collection

#### Scenario: Tank control on the tank page
- **WHEN** a player is already on the tank page
- **THEN** the tank control is disabled

### Requirement: Tank page fits small screens
The tank page SHALL fit the viewport width without horizontal scrolling on screens from 320 px wide upward, and every fish SHALL be tappable. Fish loose in the water and fish seated in an arrangement SHALL both stay inside the glass.

#### Scenario: Tank page on a phone
- **WHEN** the tank page is opened on a 360 px wide screen with 40 fish in it
- **THEN** every fish sits inside the tank, none is cut off, and each can be tapped
