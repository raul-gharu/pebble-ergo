# Physics and tuning

## Units and timestep

World units are **pixels**, velocity is **pixels/second**, acceleration is **pixels/second²**, time is **seconds**, and angles in code are radians. Level arc definitions use degrees only at the JSON boundary. Simulation runs at a fixed 60 Hz (`PHYSICS.fixedHz`). Do not tune values against a variable frame delta.

Edit `src/config/physics.ts` and re-run unit tests after changes. Material behaviour is in `MATERIALS` in the same file. Score values are separate in `src/config/scoring.ts`.

## Important defaults

| Value | Default | Meaning |
|---|---:|---|
| `gravity` | 1100 | Downward acceleration. |
| `standRadius` / `slideRadius` | 15 / 10 px | Circular body approximation. |
| `runMaxSpeed` / `slideMaxSpeed` | 360 / 560 px/s | Input-driven target caps; earned momentum can exceed them. |
| `safetySpeedCap` | 720 px/s | Absolute overspeed guard. |
| `groundAccel` / `airAccel` | 480 / 260 | Acceleration before material traction. |
| `groundBrake` / `reverseAccel` | 850 / 980 | Braking and direction-change response. |
| `jumpImpulse` | 390 px/s | Full jump impulse before releasing jump. |
| `jumpCutFactor` | 0.45 | Upward velocity retained on early release. |
| `jumpBufferSeconds` / `coyoteSeconds` | 0.12 / 0.10 | Input forgiveness windows. |
| `diveForwardImpulse` / `diveDownImpulse` | 175 / 150 px/s | Air-dive impulse. |
| `swimSpeed` / `swimAccel` | 300 / 600 | Water movement targets. |
| `waterEntryVxKeep` / `waterEntryVyKeep` | 0.78 / 0.55 | Velocity retained entering water. |
| `contactSlop` | 0.35 px | Numerical contact tolerance. |
| `adhesionTolerance` | 55 px/s² | Limit before a track stops pulling the body. |
| `maxCollisionIterations` | 5 | Per-step penetration recovery cap. |
| `slideMinSpeed` | 45 px/s | Minimum grounded speed to start a slide. |
| `standClearance` | 31 px | Probe used before standing under ceilings. |

A full hold produces a higher jump than a tap because releasing jump cuts upward velocity. Tuning obstacle clearance must account for this. Harbour block 02 was lowered to y=574 after the ordinary-input run proved its previous y=548 top was unreachable.

## Surface representation

Surfaces are ordered polylines with cached segment lengths, tangents, normals and cumulative arc length. Ground movement uses surface distance plus a signed lateral offset rather than unconstrained world-space velocity. This keeps joins continuous and allows traversal of steep slopes and the near-full loop.

- **Ground:** tangent force comes from input, slope gravity and material rolling/slide deceleration.
- **Air:** gravity and air acceleration apply; swept circle tests find contacts.
- **One-way:** only the intended side catches the player.
- **Closed:** a closed polyline forms an obstacle such as a harbour block.
- **Links:** `start`/`end` links connect surfaces at route junctions without treating the next surface as a wall.
- **Loop:** entry speed and adhesion determine whether Pebble stays attached; insufficient speed detaches safely.

## Collision and recovery

Swept collision tests are used for high-speed movement. Up to five iterations resolve contacts. The controller distinguishes floor, wall and ceiling normals rather than relying only on object bounds. Safe numerical recovery resets to a known safe anchor if state becomes non-finite or unrecoverably embedded.

`safeAnchor` updates only from stable grounded states and avoids using a mid-loop pose as a resume point. Water entry/exit, diving, slide clearance and boss/chase transitions use the same controller rather than separate scripted movement.

## Materials

| Material | Rolling decel | Slide decel | Traction |
|---|---:|---:|---:|
| snow | 170 | 95 | 1.00 |
| ice | 55 | 20 | 0.82 |
| rock | 260 | 150 | 1.15 |
| crystal | 120 | 60 | 0.95 |

## Physics lab and deterministic tests

Run the pure tests with:

```bash
npx vitest run tests/unit/physics.test.ts
```

The fixtures cover slopes, materials, loop speed/attachment, failed-loop recovery, reverse traversal, ceilings, thin obstacles, water and deterministic replay. The debug lab (`LabScene`) provides spawn presets, reset, velocity/contact overlays, hitboxes, FPS, route/state display and fixed-step controls for visual tuning. It is absent from normal production builds.