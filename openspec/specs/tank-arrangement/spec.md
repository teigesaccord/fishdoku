# tank-arrangement Specification

## Purpose
Puts the earned fish loose in one decorated ASCII fish tank, and lets the player arrange them by rarity or date and loose them again, so the collection can be read as a ranking as well as a scene - while every fish stays visible and the chosen arrangement survives a reload.

## Requirements

### Requirement: The tank is one glass of water
The tank page SHALL show the whole collection in a single tank, with both modes' fish swimming in the same water, and SHALL decorate it in ASCII only: a surface line, a sandy gravel bed, and multi-line furniture such as weed, coral, rocks, shells, a castle, a treasure chest or an anchor, with bubbles rising through the water. Furniture SHALL stand on the bed side by side, each piece given room for its width, so no piece stands on top of another. The modes SHALL be told apart by the counts and the tier readout, not by separate boxes. No decoration SHALL use a shape that is one of the species glyphs.

#### Scenario: Both modes share the water
- **WHEN** the player has earned Classic fish and Deep fish
- **THEN** all of them are drawn inside one tank, and the counts above it still report each mode

#### Scenario: The tank is furnished
- **WHEN** the tank page is opened with fish earned
- **THEN** a surface line, a gravel bed and at least one plant are drawn, in ASCII characters only

#### Scenario: Furniture never reads as a fish
- **WHEN** any decoration is drawn
- **THEN** no row of its art is or contains the glyph of any species the game can earn

#### Scenario: A bigger collection gets a furnished tank
- **WHEN** the collection grows from one fish to a full aquarium
- **THEN** the tank gains furniture as it grows, up to a cap that keeps the water open for the fish

### Requirement: Arrangement controls
The tank page SHALL offer arrangement controls for `Free swim`, `Rarity` and `Date`, and SHALL mark which arrangement is in force. There SHALL be no solve-time arrangement: a fish's tier is earned from its solve time against par, so a time order would repeat the rarity order. The controls SHALL be part of the tank page only, never of a puzzle's controls row.

#### Scenario: Every arrangement is offered
- **WHEN** the tank page is opened
- **THEN** a control is present for each of free swim, rarity and date, and none for solve time

#### Scenario: The arrangement in force is marked
- **WHEN** the player taps the rarity control
- **THEN** the rarity control is marked as the one in force and the others are not

#### Scenario: A puzzle page never gains an arrangement control
- **WHEN** a puzzle is on screen
- **THEN** no arrangement control is reachable

### Requirement: Arranging never hides a fish
Choosing an arrangement SHALL only reorder the fish that are already on the tank page. Every fish the player has earned SHALL stay visible, and arranging SHALL NOT add, remove, re-tier, re-date or re-species any fish, nor change the counts shown for each mode and tier.

#### Scenario: Nothing is filtered out
- **WHEN** the player chooses any arrangement with a full aquarium on screen
- **THEN** the same number of fish is visible as before, and each is the same fish it was

#### Scenario: Counts survive a rearrange
- **WHEN** the player switches arrangement
- **THEN** the total count and the per-tier counts are unchanged

#### Scenario: Arranging earns nothing
- **WHEN** the player taps an arrangement control while the tank page is open
- **THEN** no fish is added and no board is written

### Requirement: Rarity order
The rarity arrangement SHALL put the rarest fish first, ranking by the species each fish is, so a Deep Water fish outranks a Classic fish of the same tier.

#### Scenario: Rarest first
- **WHEN** the player chooses rarity with a minnow, a guppy and a koi on screen
- **THEN** the koi comes first and the minnow last

#### Scenario: Deep outranks classic at the same tier
- **WHEN** the player chooses rarity with a Classic tier 2 fish and a Deep tier 2 fish
- **THEN** the Deep fish comes first, and the Classic fish of the same tier follows it

### Requirement: Date order
The date arrangement SHALL put the newest puzzle first.

#### Scenario: Newest first
- **WHEN** the player chooses date with fish from four different dates on screen
- **THEN** they appear newest date first

### Requirement: Free swim
The free swim arrangement SHALL scatter the fish back through the open water, in the order they were earned, whatever arrangement was in force before. A tank that has never been arranged SHALL start in free swim.

#### Scenario: Loose again after any arrangement
- **WHEN** the player chooses rarity and then free swim
- **THEN** the fish are back in the order they were earned and scattered through the water rather than lined up

#### Scenario: A fresh tank starts loose
- **WHEN** the tank page is opened and no arrangement was remembered
- **THEN** the fish are scattered through the tank, in the order they were earned, and free swim is marked

### Requirement: Arranging is stable and settles
Fish that the chosen key cannot tell apart SHALL keep the order they were earned in, so an arrangement is fully determined by the collection and choosing the same arrangement twice changes nothing.

#### Scenario: Choosing the same arrangement twice
- **WHEN** the player chooses rarity twice in a row
- **THEN** the second choice leaves the fish where they already were

#### Scenario: Ties keep the earned order
- **WHEN** two fish have the same species and the same date
- **THEN** they appear in the order they were earned, whichever arrangement is chosen

### Requirement: The arrangement is remembered
The arrangement the player chose SHALL be stored in `fishdoku:v1:tank-order` and the tank page SHALL open in that arrangement after a reload or a revisit. A missing, unreadable or unknown stored value SHALL fall back to free swim. Storing the arrangement SHALL NOT change the aquarium or any saved board, and clearing it SHALL leave both alone.

#### Scenario: Reopens as it was left
- **WHEN** the player chooses date, reloads and opens the tank page
- **THEN** the fish are arranged by date and the date control is marked

#### Scenario: Corrupt value falls back
- **WHEN** the stored arrangement is not one the game knows
- **THEN** the tank page opens in free swim

#### Scenario: Arranging cannot damage the collection
- **WHEN** the player changes arrangement after solving puzzles
- **THEN** the aquarium and every saved board are byte-for-byte what they were before

### Requirement: Fish float loose in the tank
Fish SHALL be placed at scattered spots in the open water rather than in rows, and each SHALL be drawn as its glyph alone, with no box, tile or tint behind it, while staying a tappable control. They SHALL sit clear of the gravel bed and the surface line, and SHALL wander a slow path around their own spot. A fish's spot, wander and pose SHALL be derived from that fish's mode and date and from the collection it is in, so the same fish keeps the same spot and the same swim across redraws and reloads, no two fish share a spot, and neighbouring fish SHALL NOT move in lockstep.

#### Scenario: Fish are scattered, not lined up
- **WHEN** the tank page is opened with several fish and no arrangement chosen
- **THEN** the fish sit at different spots spread through the water, none on the bed or the surface

#### Scenario: Fish swim free, not in boxes
- **WHEN** the tank page shows any fish, loose or arranged
- **THEN** only its glyph is drawn in the water, with no square, border or tint around it, and it can still be tapped and focused

#### Scenario: A fish keeps its spot and its swim
- **WHEN** the tank page is redrawn or reloaded
- **THEN** each fish is at the spot it was at, wandering and facing as it did before

#### Scenario: A shoal does not move in lockstep
- **WHEN** several fish are on screen
- **THEN** their spots, wander paths, tempos and facings differ from one another

### Requirement: Fish swim into ordered rows
When the player chooses an arrangement, the fish SHALL leave the open water and take ordered seats, reading left to right and top to bottom, and SHALL travel from where they were to their new seat. The DOM order of the fish SHALL match the arrangement, so a keyboard and a screen reader follow the same order the eyes do. Arranging SHALL move the fish that are already on screen rather than replacing them, so each keeps its tap target and its provenance.

#### Scenario: The fish line up when an arrangement is chosen
- **WHEN** the player chooses an arrangement while the fish are loose
- **THEN** each fish is at an ordered seat, and the seats read left to right, top to bottom

#### Scenario: Reading order matches the arrangement
- **WHEN** the player chooses rarity with three fish on screen
- **THEN** the rarest fish is first in the page's reading order and the seats

#### Scenario: A moved fish is still tappable
- **WHEN** the player arranges the fish and then taps one that moved
- **THEN** it names the puzzle that earned it, as it did before it moved

#### Scenario: An empty tank offers the controls
- **WHEN** the tank page is opened with nothing earned
- **THEN** the arrangement controls are still present, the tank is still furnished, and no fish is shown
