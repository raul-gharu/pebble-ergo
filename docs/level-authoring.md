# Level authoring

## Files

- Editable data: `src/levels/frostfall-coast/level.json`
- JSON types/checks: `src/levels/schema.ts`
- Expansion helpers: `src/levels/loader.ts`
- Cross-reference validation: `src/levels/validation.ts`
- Registry: `src/levels/registry.ts`
- Reproducible author script: `scripts/author-level.ts`
- Validator CLI: `scripts/validate-levels.ts`

The shipped scope is one level. You can edit the JSON directly for small fixes, or edit `scripts/author-level.ts` and regenerate for structural changes. The author script overwrites the level JSON. The validator expands arcs/gem lines and checks the committed data as well as the runtime registry.

Run validation after every change:

```bash
npm run validate:levels
npx vitest run tests/unit/level-validation.test.ts
```

## Coordinates and surfaces

Coordinates are world pixels with y increasing downward. The level bounds and spawn are explicit. A surface is an ordered list of `[x,y]` points:

```json
{
  "id": "example-slope",
  "points": [[1200, 600], [1500, 540], [1800, 620]],
  "material": "snow",
  "branch": "main"
}
```

Order points in the intended traversal direction. Normals are derived on the left side. For an ordinary left-to-right floor, the walkable normal points upward (negative y). Test any reversed surface in the lab.

Useful optional fields:

- `material`: `snow`, `ice`, `rock`, or `crystal`.
- `branch`: `main`, `upper`, `lower`, `platform`, `harbour`, etc. Upper terrain is rendered behind main terrain.
- `oneWay`: catches only from the intended side; rendered shallow.
- `closed`: joins last point to first for a solid obstacle.
- `collide: false`: non-solid decoration/guide geometry.
- `ground: false`: non-ground contact.
- `render: false`: collision exists without terrain drawing.
- `links`: `{ "from": "start"|"end", "to": "surface-id" }` for graph continuity at junctions.

Do not leave small accidental gaps or overlaps at route joins. Upper route endpoints in this level are deliberately 24 px above the main route to avoid junction ambiguity. Every link target must exist.

## Arcs and loops

`arcs` describe sampled arcs with centre, radius, start/end angle and step count:

```json
{
  "id": "example-arc",
  "cx": 3000,
  "cy": 600,
  "radius": 64,
  "from": 90,
  "to": -180,
  "steps": 24,
  "material": "ice"
}
```

Angles are screen-space degrees. `steps` must be 2–256. The expansion helper `loopPoints()` creates bottom→right→top→left traversal with an optional bottom escape gap. Frostfall Coast uses a 40-step, 340° loop with a 20° bottom gap, a downhill entry and a bypass. Keep failed-loop recovery and a non-loop route available.

## Collectibles and actors

`gems` define unique point pickups. `gemLines` generate IDs `<line-id>-<index>` and can use `arc` for a curved line. There are 280 expanded gems in the shipped level. Every ID must be unique; duplicate IDs would break collection/save accounting.

- `enemies`: `frostbot`, `snowhopper`, `aquabot`, with optional range/water flag.
- `hazards`: `icicle`, `spikes`, `collapse`, with position and optional dimensions/range.
- `health`: one-heart pickups.
- `checkpoints`: activation positions; each ID activates once per attempt.
- `movingPlatforms`: axis, amplitude, period and phase tied to a `surfaceId`.

Collapsing ice is currently a **warning/damage/reset hazard**, not a true local mesh collapse. Do not describe it as full geometry destruction until that feature is implemented.

## Triggers, chase and boss

Triggers use axis-aligned rectangles and `kind`:

- `tutorial`: shows `text`;
- `route`: shows route name;
- `finish`: starts the chase from level phase;
- `boss`: starts the boss from chase phase;
- `music`: reserved for music-zone transitions.

The finish trigger is at x=15000 and boss-entry trigger at x=16600. A boss trigger is ignored outside chase, so a player cannot skip the level into the boss. The scene writes a safe boss-entry save at `(16050,585)` before changing to the boss scene.

Keep the chase controllable: do not add an unwinnable mandatory speed or a fixed survival timer. Obstacle height must be below the full held-jump clearance, not just the short-hop clearance.

## Validation and playtesting

Validation checks schema shape, duplicate IDs, finite numbers, surface/link references, moving-platform references, water dimensions, gem counts and required finish/boss content. It is necessary but not sufficient.

For every changed route:

1. Run `npm run validate:levels`.
2. Run physics and level-validation unit tests.
3. Exercise the real route with keyboard input in Chromium.
4. Check loop entry/failure, checkpoint resume and boss handoff if nearby.
5. Inspect screenshots at native 424×240 and scaled desktop/mobile sizes.
6. Record evidence and unresolved issues in `DEVELOPMENT_LOG.md`.

## Adding another level later

This is not required for the current one-level scope. If authorized later, add a new level directory and JSON, register it in `registry.ts`, add its music and generation data, then update run creation/selection and tests. Do not silently replace Frostfall Coast's identity or repurpose its save version without a migration.