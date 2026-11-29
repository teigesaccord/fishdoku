# visual-style Specification

## Purpose
The ASCII art look of Fishdoku and its responsive layout, so the game is readable and easy to tap on phones and comfortable on desktops, with no AI-generated art.

## Requirements

### Requirement: ASCII-only artwork
All game artwork (fish, marks, title, win screen, aquarium and tank page) SHALL be made of ASCII characters. The site SHALL NOT include raster images, illustrations or AI-generated art.

#### Scenario: No image assets
- **WHEN** the site's shipped assets are inspected
- **THEN** none of them is a raster image or illustration used as game art

### Requirement: Cell glyphs
A fish SHALL be displayed as `><>` or `<><`. A ruled-out cell SHALL be displayed as `x`. An empty cell SHALL show only its pond's texture.

#### Scenario: Fish glyph
- **WHEN** a cell holds a fish
- **THEN** the cell displays `><>` or `<><`

#### Scenario: Ruled-out glyph
- **WHEN** a cell is ruled out
- **THEN** the cell displays `x`

#### Scenario: Fish direction is stable
- **WHEN** the same puzzle is re-rendered or reloaded
- **THEN** each fish faces the same direction as before

### Requirement: Distinguishable ponds
Each pond SHALL have both its own ASCII fill texture character and its own color, so ponds can be told apart without relying on color alone. Boundaries between different ponds SHALL be visibly heavier than lines between cells of the same pond.

#### Scenario: Neighboring ponds differ
- **WHEN** two ponds share an edge
- **THEN** they have different textures and different colors, and the edge between them is drawn heavier than the grid lines inside either pond

#### Scenario: Readable without color
- **WHEN** the board is viewed in grayscale
- **THEN** every pond can still be identified by its texture and boundaries

### Requirement: Conflict style
Fish in conflict SHALL be shown in a style that differs in more than color alone (for example, a changed glyph or added marker as well as a color change).

#### Scenario: Conflict visible in grayscale
- **WHEN** a conflicting fish is viewed in grayscale
- **THEN** it is still distinguishable from non-conflicting fish

### Requirement: Responsive layout
The board SHALL fit within the viewport width, without horizontal scrolling, on screens from 320 px wide upward, for every size from 7 to 11. Each cell SHALL be at least 28 px across on a 360 px wide screen. The board SHALL have a maximum size on large screens so cells do not become oversized.

#### Scenario: 11 x 11 on a small phone
- **WHEN** an 11 x 11 puzzle is shown on a 360 px wide screen
- **THEN** the whole board is visible without horizontal scrolling and each cell is at least 28 px across

#### Scenario: Desktop
- **WHEN** a 7 x 7 puzzle is shown on a 1920 px wide screen
- **THEN** the board is centered and capped at its maximum size

### Requirement: Light and dark themes
The site SHALL follow the device's light or dark color scheme preference, and pond textures, colors and glyphs SHALL remain legible in both.

#### Scenario: Dark mode device
- **WHEN** the site is opened on a device set to dark mode
- **THEN** the site uses its dark theme

### Requirement: Aquarium species art
Each aquarium species SHALL have its own ASCII fish glyph, and the four species within a mode SHALL be distinguishable from one another by glyph shape alone, without relying on color. Species glyphs SHALL stay legible at the size the tank page draws them on a 320 px wide screen.

#### Scenario: Species distinguishable in grayscale
- **WHEN** the tank page is viewed in grayscale
- **THEN** every species can still be told apart from the others

#### Scenario: Rare fish is not just a recolored common fish
- **WHEN** two fish of different species are shown side by side
- **THEN** their glyphs differ, not only their colors

#### Scenario: Species art survives a reload
- **WHEN** the tank page is reopened after a reload
- **THEN** each fish shows the same species glyph it showed before

### Requirement: Motion is decoration
Any animation on the site SHALL be decoration rather than information: nothing a moving element conveys SHALL depend on the movement being seen. When the device asks for reduced motion, animated elements SHALL be still, and an interaction that was animated SHALL still happen, instantly.

#### Scenario: Reduced motion still shows the collection
- **WHEN** the tank page is opened on a device set to reduce motion
- **THEN** the fish are drawn still, scattered or seated as the arrangement in force says, and every fish is still legible and tappable

#### Scenario: The tank's water stands still too
- **WHEN** the tank page is opened on a device set to reduce motion
- **THEN** the surface ripple, the light shafts, the swaying weed and the rising bubbles do not move, and the tank is still recognisably a furnished tank

#### Scenario: Arranging still works without animation
- **WHEN** the player chooses an arrangement on a device set to reduce motion
- **THEN** the fish are in the chosen arrangement immediately

#### Scenario: Motion carries no meaning
- **WHEN** the aquarium is viewed with animation disabled
- **THEN** species are still told apart by glyph and arrangements are still told apart by order

### Requirement: Fish face a stable direction
Each aquarium fish SHALL face the direction it was given for its mode and date, and SHALL keep that direction across redraws, reloads and arrangements.

#### Scenario: Direction survives a rearrange
- **WHEN** the player arranges the fish and the tank is redrawn
- **THEN** each fish faces the same way it did before
