# Pebble the Penguin

An original, single-level 2D momentum platformer starring Pebble the Penguin. The implemented level, **Frostfall Coast**, includes three routes, a physics loop, water, checkpoints, enemies, a harbour chase and a five-hit battle against Captain Blubber. The game runs entirely in the browser; there is no backend, account, telemetry, paid service or PWA.

Current status: a playable vertical slice with title, intro, level, boss, pause, results, game-over and developer-lab flows. This is **not yet a signed-off public release**. Browser coverage is Chromium-only, audio has not been professionally auditioned, and collapsing ice currently warns and damages rather than removing local terrain. See `DEVELOPMENT_LOG.md` for evidence and gaps.

## Prerequisites

- Node.js 20 LTS (developed with `20.20.2`)
- npm 10 (developed with `10.8.2`)
- Python 3.11+ with Pillow and NumPy only if regenerating art/audio
- ffmpeg only if regenerating compressed audio
- A Chromium browser for the included Playwright tests

Dependencies are pinned in `package-lock.json`, including Phaser `4.3.0`, Vite `6.4.1`, TypeScript `5.9.3`, Vitest `3.2.4` and Playwright `1.66.1`.

## Install and run

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Serve the game over HTTP(S); do not open `index.html` or a built file directly from disk.

For a production build and local preview:

```bash
npm run build
npm run preview
```

`vite.config.ts` uses `base: './'`, so the static `dist/` output can be hosted at a domain root or under a subpath. There are no runtime CDN or hidden network dependencies.

## Controls

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move / swim | Arrow keys or WASD | D-pad or left stick | D-pad or virtual joystick |
| Jump (hold for height) | Space | South face button | JUMP |
| Belly slide / dive | Shift; hold while grounded | West face button | SLIDE |
| Pause | Escape or P | Start | Pause button |
| Confirm / advance | Enter or Space | South face button | Tap |

Slide under low ceilings when there is room. Press slide once in the air to dive. Jump near the water surface to exit. Keyboard bindings and gamepad jump/slide buttons can be changed in Settings. Toggle-slide, reduced motion, screen shake, high-contrast UI, text scale, touch scale/opacity, left-handed layout and three volume controls are available.

## Saves

Settings, intro completion and one safe run are stored in versioned `localStorage` keys for the current browser and origin:

- `pebble.settings.v1`
- `pebble.introSeen.v1`
- `pebble.run.v1`

There is no cloud save or cross-domain migration. Saves are written at checkpoints, phase transitions and safe periodic anchors. Standard resumes from a safe anchor; a Standard death otherwise restarts the full level with remaining lives. Easy restores the latest checkpoint snapshot. Invalid or incompatible save data is rejected without crashing.

## Debugging and the lab

Development builds expose `window.__PEBBLE_DEBUG__` for deterministic tests and diagnostics. Production builds omit it unless built with `VITE_DEBUG=1`, which the Playwright web server does. The lab is only reachable in debug-enabled builds.

```bash
VITE_DEBUG=1 npm run build
npm run preview
```

Debug helpers include state snapshots, fixture spawning, phase transitions, healing and the lab. They are test tooling, not gameplay cheats in normal production.

## Checks

```bash
npm run typecheck        # TypeScript strict
npm run lint             # ESLint
npm run test             # Vitest unit/integration
npm run validate:levels  # JSON graph/content validation
npm run check            # all of the above plus production build
npm run test:e2e         # Playwright Chromium suite
```

The sandbox uses an existing Chromium executable because the Playwright browser revision differs:

```bash
PLAYWRIGHT_CHROMIUM_PATH=/home/user/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell npm run test:e2e
```

On a normal machine, install Playwright's browser first if necessary:

```bash
npx playwright install chromium
npm run test:e2e
```

Tests and screenshots write evidence under `tests/e2e/evidence/`. The long `playthrough.spec.ts` holds right, jumps and slides for up to 185 seconds to exercise the ordinary route; the shorter handoff test uses a deterministic position fixture and real trigger movement to verify the chase-to-boss transition and save.

## Asset sources

All shipped art and audio are generated locally by the editable scripts:

```bash
npm run assets:generate
npm run audio:generate
python3 scripts/author-level.ts
```

These commands rewrite generated assets/level data, so review changes rather than running them blindly. `ASSET_LICENSES.md` records provenance. `docs/music-scores.json` is the editable music score/pattern source.

## Documentation

- `docs/architecture.md` — scenes, services, data flow and debug split
- `docs/physics.md` — fixed-step simulation and tuning units
- `docs/level-authoring.md` — JSON schema, routes, links and validation
- `docs/asset-pipeline.md` — art generation and replacement
- `docs/audio.md` — music/SFX generation and replacement
- `docs/testing.md` — test layers, commands and evidence
- `docs/deployment.md` — static private-hosting guidance

No deployment, repository publication or external account creation has been performed.