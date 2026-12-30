# Testing

## Quick commands

```bash
npm run typecheck
npm run lint
npm run test
npm run validate:levels
npm run check
npm run test:e2e
```

`npm run check` aggregates typecheck, lint, unit/integration tests, level validation and a production build. E2E is separate because it needs a browser. The normal `npm test` command is Vitest; the long Playwright suite is `npm run test:e2e`.

### Chromium executable in this sandbox

```bash
PLAYWRIGHT_CHROMIUM_PATH=/home/user/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell npm run test:e2e
```

Playwright 1.66.1 expects a newer browser revision than the preinstalled Chromium 1255-compatible build, so `playwright.config.ts` accepts this explicit executable path. On another machine, use `npx playwright install chromium` and omit the variable.

## Test layers

### Pure unit/integration (Vitest)

- `physics.test.ts`: deterministic fixed-step movement, slopes/materials, loop and failure recovery, reverse traversal, obstacles, water, numerical recovery.
- `run-state.test.ts`: damage/invulnerability, Standard and Easy rules, 100/200-gem extra lives, reset/rollback and boss-hit count.
- `save-manager.test.ts`: settings/run round trip, corrupt JSON, version mismatch, non-finite values, clear semantics and unavailable storage.
- `boss.test.ts`: attack-only valid hits, one hit per recovery window, exactly five hits in both difficulties and terminal defeat.
- `level-validation.test.ts`: shipped-level validity, broken links/missing content rejection and unique expansion of 280 gem IDs.

These tests use fixtures and tolerances, not hard-coded success flags. `npm test` includes `tests/integration` when files are added there.

### Browser E2E (Playwright)

- `smoke.spec.ts`: title/new game/live keyboard movement/pause, five-hit boss/results, mobile touch layout/settings.
- `handoff.spec.ts`: places a chase-phase fixture near the real boss trigger, moves into it with ordinary input, verifies the boss scene and the safe phase-entry save `(16050,585)`.
- `playthrough.spec.ts`: ordinary keyboard play for up to 185 seconds using held variable-height jumps and periodic slides; writes per-second state samples and a final screenshot.

The long run exposed and now guards against two progression issues: the shallow halfpipe/low slide gap and an over-height harbour block. It is still an automated input script, not proof that every route or human play style works.

Evidence is written to `tests/e2e/evidence/`: screenshots, `playthrough-samples.json` and `playthrough-end.png`. The HTML report is under `playwright-report/`. Both report directories are generated and ignored by Git.

## Manual checks still required

- Real iOS Safari and Android Chrome, including touch feel and audio unlock.
- Physical gamepad and keyboard-only menu navigation on the target device.
- Firefox and WebKit/Safari Playwright projects where browser binaries are available.
- Both orientations on physical phones, not just resized desktop Chromium.
- Audio audition on speakers/headphones and by another listener.
- Long-session memory/resource growth and restart loops.
- Route-by-route human completion, including upper/lower branches, water, failed loop and recovery.
- Visual review of generated screenshots after any asset/layout change.

Only Chromium desktop and Chromium touch emulation have been exercised. Do not mark T01 cross-browser, T02 device or T03 profiling requirements as fully satisfied.