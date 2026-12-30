# Architecture

## Runtime shape

- **Engine:** Phaser 4 (`4.3.0`) with TypeScript strict and Vite.
- **Logical view:** 424×240 pixels, 16:9, FIT scaling, nearest-neighbour pixel-art rendering.
- **Simulation:** a custom deterministic 60 Hz fixed-step controller. Phaser scenes render state; they do not own the core traversal rules.
- **UI:** DOM overlays for menus, settings, dialogue and touch controls. Canvas is used for the game world and HUD.
- **Persistence:** versioned browser `localStorage`, with no server.
- **Assets:** local static files loaded through `src/assets/manifest.ts`; all paths are relative so the build works below a subpath.

The main entry point is `src/main.ts`. It constructs Phaser, loads settings/bindings, creates `SaveManager`, `InputManager` and `AudioManager`, and puts those services plus settings in Phaser's registry. `GameFlow.services()` retrieves them.

## Scene flow

`BootScene → TitleScene → IntroScene → LevelScene → BossScene → ResultsScene`

Supporting scenes are `PauseScene` and `GameOverScene`. `LabScene` is debug-only. `LevelScene` handles Frostfall Coast and the chase; `BossScene` handles the five-hit arena encounter. Boss music starts at chase entry and is not restarted by the scene transition.

## Core modules

| Module | Responsibility |
|---|---|
| `src/physics/math.ts` | Small vector/scalar helpers. |
| `src/physics/surfaces.ts` | Surface samples, arc-length lookup, graph connections and world queries. |
| `src/physics/controller.ts` | Movement, grounding, slopes, loops, jumps, slides, dives, swimming, collision and recovery. |
| `src/systems/RunState.ts` | Difficulty, health/lives, score, unique collection IDs, checkpoints and boss hits. |
| `src/levels/schema.ts` | Editable level JSON types and structural checks. |
| `src/levels/loader.ts` | Arc/loop expansion and gem-line expansion. |
| `src/levels/validation.ts` | Cross-reference and content validation. |
| `src/levels/registry.ts` | Runtime lookup of expanded levels. |
| `src/core/SaveManager.ts` | Defensive settings/run parsing and versioned storage. |
| `src/core/GameFlow.ts` | Run creation/restoration and safe-save helpers. |
| `src/input/InputManager.ts` | Keyboard, gamepad and touch action abstraction plus remapping. |
| `src/audio/AudioManager.ts` | Music/SFX playback, volume settings and concurrency limits. |
| `src/entities/Boss.ts` | Pure boss state machine: entrance, tell, attack, recover, hurt, defeat. |
| `src/scenes/LevelView.ts` | Background, clipped terrain textures, water and decor rendering. |

## Fixed update

`LevelScene.update()` accumulates elapsed time and advances the controller in 1/60-second steps, capped at five catch-up steps per rendered frame. Each fixed step updates platforms, input/movement, events, chase, enemies, hazards, pickups, checkpoints, triggers and combat. Rendering is separate and interpolates presentation effects such as camera and animation.

`BossScene` uses the same player controller and fixed-step convention, then advances the deterministic `Boss` state machine and renders the hovercraft, projectiles and HUD.

## Saves and safe anchors

A save contains schema/content versions, run identity, difficulty, phase, score/counters, unique collected/defeated IDs, checkpoint IDs, boss hits, checkpoint snapshot and an anchor. Saves are never written blindly at a transient airborne or upside-down position:

- level saves use the latest grounded safe anchor;
- mid-loop saves fall back to the latest checkpoint or spawn;
- boss-entry saves explicitly use `(16050,585)`, the documented arena-entry anchor;
- Easy checkpoint snapshots preserve score and collected IDs for rollback;
- Standard death resets the attempt but retains remaining lives.

## Debug split

`DEBUG_BUILD` comes from `import.meta.env.DEV` or `VITE_DEBUG=1`. Debug hooks live in `window.__PEBBLE_DEBUG__`, with Phaser exposed as `window.__PEBBLE_GAME__` only in Vite development. Normal production builds do not expose either hook. Playwright deliberately builds with `VITE_DEBUG=1` so browser tests can use deterministic fixtures while exercising real movement and triggers.

## Seeded randomness

`SeededRng` is used for gameplay-affecting variation so fixtures can be reproduced. Visual generation is offline Python, not runtime randomness dependent on a network or remote service.