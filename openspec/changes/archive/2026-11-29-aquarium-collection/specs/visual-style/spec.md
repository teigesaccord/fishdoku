## MODIFIED Requirements

### Requirement: ASCII-only artwork
All game artwork (fish, marks, title, win screen, aquarium and tank page) SHALL be made of ASCII characters. The site SHALL NOT include raster images, illustrations or AI-generated art.

#### Scenario: No image assets
- **WHEN** the site's shipped assets are inspected
- **THEN** none of them is a raster image or illustration used as game art

## ADDED Requirements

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
