## ADDED Requirements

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
