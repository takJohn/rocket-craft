# Rocket Craft

**Play Online:** [https://takjohn.github.io/rocket-craft/](https://takjohn.github.io/rocket-craft/)

![Rocket Craft — 3D pop-up papercraft rocket lander](screenshot.png)
*The sunlit summer-morning papercraft launch range featuring the handcrafted cardstock rocket, Mission Control radar tower, elevated landing pads, and live flight telemetry HUD.*

**Rocket Craft** is a 3D pop-up papercraft rocket lander built with [Three.js](https://threejs.org/) and the [xikhar/papercraft](https://github.com/xikhar/papercraft) skill.

Pilot a handcrafted cardstock rocket from **Launch Pad A** across a sunlit summer-morning pop-up diorama—navigating around towers, fuel silos, coastal ridges, and shifting breezes to touch down safely upright on three landing pads.

---

## Running Locally

No build step or package installation is required (Three.js r187 is loaded via ES module import map). Serve the repository root over any local HTTP server:

```bash
python3 -m http.server 8080
```

Then open **http://localhost:8080** in your browser.

---

## Controls

| Key / Button | Action |
| :--- | :--- |
| **`Space`** | Fire main thruster |
| **`W` `A` `S` `D`** or **Arrow Keys** | Tilt and steer the rocket |
| **`R`** | Relaunch on the current mission |
| **`Enter`** | Advance to the next mission after a safe landing |
| **`PAD 1` / `PAD 2` / `PAD 3`** | Jump directly to any mission pad |
| **`Light: Morning`** | Cycle lighting between **Morning**, **Afternoon**, and **Golden** |
| **`Fold Book`** | Fold and unfold the entire pop-up diorama flat on its hinges |

---

## Gameplay & Missions

Your goal is to lift off from **Launch Pad A**, fly to the active target pad (marked with a floating golden paper chevron), and land gently before your fuel runs out.

A **ground alignment reticle** sits directly beneath the rocket and turns teal when you are lined up over the target pad.

### Safe Landing Rules
- Touch down inside the target pad ring
- Keep vertical speed at or below **6.2 m/s** (`V-SPD` in green)
- Keep tilt at or below **25°** (`TILT` in green)
- Avoid colliding with the launch gantry, control tower, fuel silos, or ridge spires

### The 3 Missions
1. **Pad 1: Meadow Field** — Calm summer morning air and a wide tarmac pad across the road.
2. **Pad 2: Ridge Deck** — An elevated platform deck nestled among the coastal hills with a light eastward crosswind.
3. **Pad 3: Lookout Summit** — A high landing platform past the radar control tower with brisk coastal gusts.

Score is awarded based on landing smoothness and remaining fuel, with a 1–3 star rating per mission.

---

## Papercraft Features

- **Cardstock Material & Layered Prints:** Matte fibrous paper textures, thin cut edges with lit-side highlights, and folded/slotted 3D paper constructions (`prismFold`, `platform`, `crossCard`, `makeCard`).
- **Summer Morning Lighting & Macro Lens:** Bright morning sunlight with cool sky-blue fill, soft PCSS shadows, tilt-shift depth of field tracking the rocket, and toggleable time-of-day moods.
- **Pop-Up Motion & Foley:** Hinge-based fold/unfold animations, rotating radar dish, wind-reactive windsocks, fluttering paper thruster flame, drifting cardstock smoke puffs, celebratory landing confetti, and procedural paper-flap sound effects.

---

## Project Structure

```text
.
├── index.html                  # Cardstock HUD, telemetry, controls, and import map
├── favicon.svg                 # Papercraft rocket favicon
├── scene.js                    # Rocket Craft 3D world, rocket physics, missions, and camera
├── harness.js                  # Fixed papercraft 3D rendering, lighting, and hinge harness
└── lib/                        # Papercraft kit (paperkit-2d/3d, motion, life, sound, music)
```

---

## Credits

- **Papercraft Skill & Three.js Kit:** Built using the [Papercraft skill](https://github.com/xikhar/papercraft) by [xikhar](https://github.com/xikhar) (`https://github.com/xikhar/papercraft`).
