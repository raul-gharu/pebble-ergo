# MASTER PROMPT — Build Pebble the Penguin

## Assignment

You are the lead developer of an original indie browser game. Act as an experienced 2D gameplay engineer, physics programmer, level designer, pixel artist, animator, sound designer, accessibility engineer and QA engineer. Implement **Pebble the Penguin**, not a proposal, tutorial, mockup or generic platformer. The target is a genuinely enjoyable and visually coherent one-level vertical slice with a complete title-to-results game flow. Use the detailed specification below as your product requirements.

The user has completed five rounds of design decisions. Treat these as settled; do not repeat the questionnaire or request approval for ordinary implementation choices. High autonomy is authorized for minor decisions, tuning, file organization and original asset design. Do not change the core mechanics, character, visual direction, music direction, difficulty rules, platform, save behavior or one-level scope without user instruction. Do not publish, deploy, spend money, access private external data or use unlicensed material. Work within available permissions and tools.

## Start here

1. Inspect the working directory, existing source, Git status, existing instructions and installed runtime/tools. Preserve existing user files. If empty, initialize a suitable Phaser/TypeScript/Vite project. Select compatible stable versions, pin them, and use the installed version's documentation; never mix incompatible APIs. Verify the project builds early.
2. If `AGENTS.md` and `GAME_DESIGN.md` exist, read them first. Keep them at repository root as the durable instruction and product spec. If not present, create them based on this prompt: a concise `AGENTS.md` containing persistent engineering and originality rules, and `GAME_DESIGN.md` containing the full design baseline (the appendix below). Do not overwrite existing valid instructions or erase prior work. Resolve conflicts in favor of explicit current user decisions and flag material discrepancies.
3. Create/update `DEVELOPMENT_LOG.md` with an implementation checklist by milestones, decisions, test evidence and outstanding issues. Start implementing immediately; planning is a short prelude, not the output. Keep a runnable build at each milestone. If working within an execution budget, prioritize critical gates and leave an accurate continuation point. Do not imply work will continue after the session ends.
4. Establish the custom player controller and physics lab before building complex level geometry. Test acceleration, momentum, slope transitions, loops, collision, jump/dive and swimming. Use real surface motion and fixed simulation. Fix core problems rather than replacing mechanics with approximations that violate requirements. Expose configuration for tuning.
5. Build the full playable loop: animated title, opening story, level, all three connected routes, enemies, gems, health/lives, difficulty, checkpoints, safe save/continue, chase, five-hit boss, results, game over, pause/settings, desktop and mobile input. Build art/audio alongside as appropriate. One level only; reusable infrastructure, not unfinished extra content.
6. Produce original artwork and original music using tools actually available. If image/audio generation is available, use it within permissions and review/clean its output. Otherwise author original palette-aware raster sprites and structured deterministic compositions with editable generators. Use replaceable local asset files and metadata. Do not use generic final primitives, emoji or borrowed assets. Do not pretend generated art or music meets professional quality if it does not. Create the best feasible assets, disclose remaining gaps and preserve an easy upgrade path.
7. Run relevant automated checks and actual browser playthroughs. Use screenshots and visual review; listen to audio where possible. Verify desktop keyboard, gamepad where available, portrait/landscape touch in browser emulation and physical devices if available. Report what was actually tested and what was not. Fix failures and progression blockers. Produce static production build and private-hosting instructions; no deployment without permission.

## Priority order and autonomy

In descending priority: independently original IP and safe/licensed assets; correct responsive physics and reliable gameplay; complete end-to-end level and boss; correct saves, input and accessibility; coherent art/audio and polish; maintainability, performance and documentation. All are required, but when execution resources are limited, prefer working complete core gameplay over extra decorative content. The milestone exit gates and acceptance checklist in the design appendix define success. Do not quietly drop mobile, loops, routes, boss or core audio to make a build appear complete. Tune numbers, enemy placements and asset details independently within this scope. Record substantial delegated decisions in the log.

Use tests with deterministic fixtures rather than hard-coded success flags. For browser debugging, keep developer-only scenario hooks, but verify ordinary gameplay too. Use production-ready source, clear names, typed data, small modules, meaningful comments on numerical/architectural decisions, and reproducible tooling. No hidden network dependencies. No credentials or private data in the repo. No public sharing or destructive Git operations. If dependencies or browser tools are blocked, work on the permitted subset, report exact blocker and keep the repo in the best runnable state; never fabricate successful verification.

## Required deliverables and final response

Deliver the actual project files in the workspace, including game source, editable level JSON, original/reusable local assets and source generators, pinned dependencies/lockfile, tests, `AGENTS.md`, `GAME_DESIGN.md`, `README.md`, `DEVELOPMENT_LOG.md`, `ASSET_LICENSES.md` and focused documentation for physics, architecture, asset/music replacement, adding levels, testing and private hosting. Preserve this master prompt as reference if supplied in the repo. Provide a working `npm run dev` (or documented equivalent), production build and preview, test commands and validated level data. Do not require a backend or paid tools. Do not ship a PWA.

At handoff, give a concise factual report: implemented features and milestone status; files/paths to inspect; exact commands to run and play; default controls; test/build commands actually executed and their results; observed playtime/performance with environment if measured; screenshots/evidence locations if created; known issues, unverified devices, asset quality or licensing limitations; remaining steps if not fully complete. State clearly whether acceptance criteria are met. A compilation success alone is insufficient. Do not claim the game is complete if critical features or tests are missing. Leave instructions for continuing from the current working state, not a promise of future work.

---

# Appendix — Complete product and technical requirements

The following specification is included in full so that this prompt can be pasted alone. If the separate `GAME_DESIGN.md` is supplied, it contains the same initial baseline; later explicitly approved revisions to that file take precedence over this snapshot. Treat labelled tuning values and proposed names as adjustable, and confirmed player-facing rules as requirements.

# Pebble the Penguin — Game design and engineering specification

**Version:** 1.0 · **Scope:** one polished browser-game vertical slice · **Status:** design baseline, not implemented

## 1. Product vision and scope

Build an original, cheerful, high-speed 2D momentum platformer with the craft and readability associated with premium 16-bit games. Sonic Mania is a reference for speed, physical flow and production quality, not a blueprint to copy. Modern jazz fusion, acid jazz, funk and dramatic orchestral music define an independent audio identity; the Persona series is a broad reference for energy and sophistication, not for melodies or arrangements. The differentiators are penguin locomotion, belly sliding across ice, diagonal diving, fast swimming without oxygen restrictions, and a frozen fantasy island with a sunset finale.

The user intends a personal hobby game, privately accessible by a web link, single-player, one playable character, casual and accessible, with challenging platforming and a skill ceiling for momentum mastery. The eventual demo may contain one or two levels, but this initial delivery MUST contain exactly one fully polished level, Frostfall Coast, plus its chase and boss encounter. Build reusable foundations for a second level without shipping an unfinished one. Target a normal first successful route traversal of 2–3 minutes of active play before the boss sequence; the boss chase and fight are additional. Menus, cutscenes, pauses and repeated attempts do not count towards this traversal target. Keep the story short. No multiplayer, unlockable content, time-trial mode, leaderboard, backend game service, account system, paid service dependency, installable PWA, offline guarantee, or built-in level editor. Do not expand scope at the expense of quality.

Design pillars:
- Momentum is earned by movement and terrain, not a stationary charge. Player control remains responsive even at high speed.
- A penguin should feel different from any other mascot: glide, dive, swim, launch and use ice as a playground.
- Multiple routes reconnect; losing a high route usually leads to another route rather than instant death.
- Speed must be readable: advance warning of obstacles, generous recovery windows, stable camera and deliberate visual hierarchy.
- Cohesive bespoke pixel art, original music, animation, and sound feedback are essential to the finished experience.

## 2. Originality and intellectual property

Use clean, independently authored code, art, maps, UI, dialogue, music and effects. Do not rip, trace, recolour, extract, decompile, emulate proprietary assets, transcribe songs, or recreate identifiable stages, sprites, enemy designs, bosses, title screens, fonts, branding or signature audio cues from existing games or films. Do not ask an asset generator to reproduce an existing game's artwork or a particular existing song. Genre-level conventions (momentum, slopes, loops, pixel art, multiple routes, jazz harmony) may inform an independent design. Design Pebble as an athletic penguin, not a reskinned hedgehog; avoid copied silhouettes, poses, colour combinations used as franchise branding, familiar ring-like collectible visuals, checkerboard terrain motifs and recognisable enemy or boss compositions. Gemstones are irregular solid stones, not rings. Avoid suggesting affiliation, endorsement or a sequel to another IP in any player-facing content.

Create an `ASSET_LICENSES.md` manifest: file or asset family, author/tool, source and date, licence/terms, attribution, changes, and any uncertainty. For generated assets record the prompt or generator source and any input provenance; for audio retain editable score/pattern source. Do not use assets whose permission cannot be established. Open-source engine and dependencies are allowed with licence compliance; keep notices. Review outputs for conspicuous similarities, regenerate questionable assets and log unresolved concerns. Do not claim automatic legal clearance or guaranteed copyright ownership of generated material. The working title is user-selected; a similarly named animated film exists. Check title/logo conflicts and obtain appropriate advice before broader distribution. A private link is not a blanket IP exception. If an unresolved rights concern arises, preserve the user's working title internally and flag it, rather than silently replacing it.

Reference guidance (not a licence or clearance): https://www.gov.uk/government/publications/ip-basics/ip-basics ; https://www.gov.uk/search-for-trademark .

## 3. Characters and story

**Pebble:** cool, athletic, anthropomorphic penguin; dark navy-blue feathers, white face/belly, orange beak and feet, flowing red scarf; cheerful, adventurous, confident and expressive. Penguin-shaped flippers and body proportions, not human limbs or shoes. Medium screen presence, minimal outlines, selective dark edge shading rather than heavy black borders. Distinct silhouette in each pose, especially a long, low belly slide. The scarf trails with movement and responds to direction, inertia and water without changing the collider.

**Captain Blubber:** mischievous, theatrical seal, stylish purple suit, comically overconfident mechanical genius. Original seal silhouette, expressive eyebrows and flippers, no resemblance to existing franchise villains. Steals the magical gemstones that power Pebble's island to run his outlandish machines. Use a custom ice-drilling harbour vehicle with asymmetrical mechanical forms, articulated drill and clearly readable weak points. Keep conflict cartoonish and non-graphic.

**Opening (15–20 seconds):** animated pixel-art storyboards: Pebble overlooks a glowing coast; Blubber's contraption hoovers up magical stones; island lights flicker; Pebble tightens his scarf and sets off. Short readable comedic text; no spoken dialogue or character voice clips. Example original lines, freely refine: Blubber: “A minor withdrawal from the island's sparkle account!” Pebble: “That's not how borrowing works.” Require first full viewing (pause/resume permitted); after completion persist `introSeen`, and allow skip on later viewings. Returning to an unfinished run goes directly to restored gameplay, not a repeated intro. No unskippable long death or boss sequences. Brief boss arrival dialogue and victory animation; no elaborate lore.

## 4. Core player controls and state

Use normalized action snapshots (horizontal, vertical, jump pressed/held/released, slide pressed/held/released, pause, confirm, back). All devices drive identical physics. Resolve opposing inputs consistently; clear held states on blur, disconnect, pause, pointer cancel and scene transitions. Default keyboard WASD or arrows for direction, Space jump, Shift slide/dive, Esc pause. Gamepad D-pad or left stick with deadzone, south face button jump, west face button slide/dive, Start/Options pause. Allow keyboard and gamepad remapping, defaults/reset and conflict handling. Do not require an analog stick for any route. Use contextual mobile jump and slide buttons plus selectable directional pad or virtual joystick; directional pad must allow vertical swimming input, diagonals and simultaneous movement/action. Use pointer IDs, capture, touch-action, release/cancel handling. Never infer a held key from animation.

State design: grounded idle/walk/run/sprint/skid/slide; airborne rise/fall/dive; swimming; damage recovery; defeat; victory; non-gameplay pause/cutscene. Keep contact state, action state, damage invulnerability and animation independent where they overlap. Centralize legal transitions; no slide pose when grounded under a ceiling if it would force expansion into solid geometry. Animation derives from gameplay, never drives collisions or timers. Use edge-triggered jump/dive (no repeated dive while held), hold-to-slide only while moving, release to stand if clearance permits. A slide has no charge and no stationary boost. If the slide button was already held when jumping, require a fresh press to dive; this prevents accidental dives. A dive is once per airborne period, downward and forward in facing direction, carries existing momentum and converts into a slide on a valid landing if held. No double jump, air dash, teleport, automatic run or charged boost. Normal run/jump remains enough to finish via a forgiving route.

## 5. Physics and terrain engineering

### 5.1 Units, integration and starting tuning

Use world pixels and seconds, 60 Hz fixed simulation, rendering interpolation independent of simulation. Limit long frame catch-up (e.g. max 5 fixed steps and discard pathological backlog), clear accumulator on pause, handle 30/60/120 Hz display rates. Use a deterministic seeded RNG for gameplay if random choices are needed; separate cosmetic RNG. Expose constants in `src/config/physics.ts` with units and rationale. All figures below are provisional tuning seeds, not numbers to copy from another game. Validate with tests and real play. Start with a ~48×48 transparent sprite canvas, visible body about 28–36 px high and a compact oriented collision shape independent of scarf.

| Parameter | Initial tuning |
|---|---:|
| Walk animation reference | 100 px/s |
| Max normal flat run | 360 px/s |
| Max normal slide | 560 px/s |
| Dive resultant cap | 600 px/s |
| Ground acceleration | 480 px/s² |
| Gravity | 1100 px/s² |
| Jump impulse | 390 px/s |
| Air acceleration | 260 px/s² |
| Ground braking | 850 px/s² |
| Snow / ice rolling deceleration | 170 / 55 px/s² |
| Snow / ice sliding deceleration | 95 / 20 px/s² |
| Normal swim speed | 300 px/s |
| Swim acceleration | 600 px/s² |
| Jump buffer | 120 ms |
| Coyote time | 100 ms |
| Hurt invulnerability | 2.0 s |

Allow earned overspeed above the flat-run input cap on slopes and launch trajectories up to an explicit safety cap; do not abruptly clamp to normal run speed on leaving a slope or releasing slide. Tune the slope gravity scale, cap and loop radius together. Air drag must not destroy momentum. Variable jump height via early release upward velocity cut. Preserve tangential velocity on jumping, add outward normal impulse; prevent immediate accidental reattachment, but allow legitimate landing. Provide smooth short low-speed reversal, high-speed skids, stronger braking for opposite input, and slope/material dependent friction. Limit excessive acceleration and stop numerical drift near zero. No boost pads needed; if environmental launch mechanics are later added, they must not replace momentum skill.

### 5.2 Surface-based collision solver

Use Phaser for rendering, scenes, inputs, animation and audio integration; implement the player and curved terrain solver independently in TypeScript. Do not rely on ordinary AABB tile collisions alone for slopes or loops. Use authored oriented surface chains (line segments, circular arcs or sampled spline curves with continuous tangents where possible), solid polygons/edges and spatial broadphase. Terrain artwork must match collision geometry. Each surface has stable id, path orientation, tangent, outward normal pointing toward playable space, material, neighbor edges, route/branch metadata and optional moving platform or hazard linkage. Define conventions and units in docs. Use local tangent/normal contact frames, signed tangential speed and gravity projection; for grounded traversal integrate distance along the connected path (arc length), not just horizontal x. Transform position and velocity back to world coordinates. Keep contact offset from the surface consistent with collider support. On a transition, transfer velocity through local tangent, preserving momentum for smooth joins and applying correct response for sharp corners. Avoid snapping across adjacent disconnected surfaces. Use bounded contact tolerance and test seam transitions both directions.

For loops, choose authored curve radii and entry slopes that make a full 360° loop physically reachable. At the top of an ideal circular inside loop, the minimum tangential speed for non-negative contact force is approximately sqrt(g*r); in the general case compare required inward centripetal acceleration v²κ with gravity projected on the inward normal (and other acceleration terms). A track can push, not pull; detach if maintaining contact would require a tensile force beyond a small documented game-feel tolerance. This is a starting model, not a claim that the entire controller must be a rigid-body simulation. Follow curves continuously, rotate the sprite/contact frame, handle ceiling/overhang contacts, allow reversing, jumping off and naturally falling if too slow. No forced rail ride, teleport, cutscene or hard-coded loop completion trigger. Ensure fallback safe terrain is reachable after failed attempts. Loop crossings must use separate branch IDs/contact continuity to avoid attaching to the wrong portion of the loop at overlapping world coordinates. Include debug display for contact normal, tangent, surface id and adhesion condition.

Use swept shape/capsule or equivalent continuous collision, earliest time of impact, penetration recovery and bounded iterative resolution; adaptive substeps if needed (not merely frame-end overlap). Handle thin walls, ceilings, floors, one-way platforms, moving machinery and hazards at the maximum reachable speed. Probe surface transitions, choose legal candidates by approach direction, contact continuity and normal; do not attach through a wall. Airborne gravity remains world-down; land when moving into a valid surface, project impact velocity onto tangent, preserve appropriate momentum. Broadphase by chunk/grid; query nearby geometry only. Document numerical tolerances, iteration cap and behavior at gaps and ambiguous junctions. No NaN, endless jitter, collision tunneling or input lock. If using a simplified oriented collider, prove behavior in seams, loops and tight gaps.

### 5.3 Materials and special movement

Snow offers normal traction, ice low friction and fast slide acceleration on descent, rock stronger drag. Downhill accelerates and uphill decelerates through gravity projection; no automatic downhill slide. Air dive adds a bounded diagonal impulse (tunable) rather than erasing accumulated velocity; no repeated midair boost. Safe slopes convert dive energy into sliding, hard impacts resolve normally. Swimming begins/ends at explicit water volumes; apply drag and buoyancy-like movement, directional acceleration, capped speed, no oxygen timer or drowning. Allow vertical and diagonal movement, jump/launch from surface using upward movement and momentum, no obligatory swim boost. Water entry and exit preserve a sensible fraction of velocity and avoid boundary oscillation; add hysteresis. Use land or water-specific pose/controls and avoid camera snaps. Jumping onto enemies from above, sliding or diving into them at a sensible speed defeats vulnerable enemies; normal side contact hurts. No separate attack button.

### 5.4 Physics laboratory (developer only)

Build an editable test level with flat run/brake, variable jumps, uphill/downhill on each material, seamless shallow/steep joins, convex ramp, halfpipe, loop accessible at high speed and failed-loop recovery, reverse traversal, sharp corner/ceiling, high-speed thin obstacle, moving platform, narrow slide gap, water entry/exit and damage interactions. Provide spawn presets, reset, fixed-step stepping if practical, velocity/contact overlays, hitboxes, FPS, state, angle, route, health and lives. Access via dev-only mode; exclude or guard in production builds. Test simulation independently of Phaser/canvas with deterministic fixtures and tolerances. Do not advance to production level design until this gate passes or a real blocker is documented.

## 6. Frostfall Coast — level specification

Original exaggerated fantasy coast with giant sculptural ice arches, snow-capped spires, crystalline flowers, frozen waterfalls, bright turquoise caverns, surreal coastal formations, submerged ruins, distant penguin colonies, and mechanical harbour equipment. Begin bright daytime and transition gradually to warm sunset at harbour. Progress-based sky palette blend (not wall-clock time) so revisiting routes or pausing does not cause abrupt jumps. Keep geometry readable and foreground collision distinct from decorative scenery. Do not recreate any existing stage layout or recognisable composition.

Author a data-driven map of connected segments, not three disconnected levels. Level route names below are working names. Use rough initial world lengths (e.g. 12,000–20,000 px, adjusted against actual playtime) rather than stretching scenery arbitrarily; tune active route lengths and challenge spacing via playtests. Each route must be completable without precision exploits and reconnect at least twice; no secret route needed to finish. Add safe recovery landings beneath missed jumps. At top speed, telegraph hazards before the player reaches stopping distance when feasible; avoid blind spikes on landing or beyond the camera. Provide readable arrow/environment cues and optional nonintrusive first-use tutorials. Prefer rhythmic sequences of speed, obstacle, recovery and another speed section, not constant hazards or empty running.

| Section | Main route: Frostfall Express | Upper: Glacier Heights | Lower: Sapphire Depths |
|---|---|---|---|
| 1. Snowy arrival (0–20%) | Safe flat intro, gentle slopes, first gemstones, slide tutorial | Visible ledge reached by ramp | Optional shallow inlet |
| 2. Frozen hills (20–40%) | Ice descent, halfpipe, first full loop with bypass | Elevated precision platforms, shortcut | Submerged cavern entrance |
| 3. Crystal caverns (40–60%) | Curves, enemy and collapsing ice, checkpoint 1 | Crystal ledges, secret alcove and drop-back | Swimming, underwater ruins, exit launch |
| 4. Glacial ridge (60–85%) | Second speed sequence, curved jumps, machinery, checkpoint 2 | High shortcut and challenge, reconnect | Lower recovery route with water exit |
| 5. Harbour approach (85–100%) | Sunset, mechanical obstacles, all routes merge | Rejoins main path | Rejoins main path |

Treat percentages as authoring guide. Shared checkpoints should be reachable by all routes, ideally located at convergence points; never require sacrificing route choice. Secret areas hold extra pebbles/health, not unlocks. At least one genuine full loop (prefer two if polished), one halfpipe, multiple curved ramps, at least two meaningful route-switch opportunities, one substantive swim section, and at least two optional hidden collectible pockets. Add alternate safe path around demanding loops. Hazards: icicles with telegraph, spikes visually distinct, timed cracking/collapsing ice with reset/recovery, moving machinery with warning, no unfair instant hits. Allow appropriate solid collision, avoid damage every tick. Bottomless falls/out-of-world are fatal and use normal death rules; use sparingly. Design collectibles as cues to safe arcs or secrets, not copied patterns.

Level definition in editable JSON: schema version, id/title, music id, start spawn, bounds, terrain paths and segments, material ids, tile/decor chunks, parallax config, time-of-day markers, water volumes, platform paths, hazards, enemies, gems, health pickups, checkpoints, route labels, trigger zones, boss entry, completion. Validate IDs, references, finite coordinates, legal spawn points, route graph connectivity, checkpoint order, and music/asset references with build-time tooling. Store collision and art anchors separately but validate alignment. Include sample data/format and adding-level instructions; no visual editor. Use stable IDs for save data.

## 7. Enemies, hazards and boss

Implement three regular, original cartoon mechanical enemies initially (working names): Frostbot, a squat snow-plough automaton patrolling ledges; Snowhopper, a spring-legged hopping machine with a telegraphed jump; Aqua Bot, a finned underwater mechanical creature with short patrol/charge. Add other concepts only if necessary and polished. Give each distinct silhouettes and clear attack tells, readable safe periods and simple states (patrol, warn, attack, recover, defeated). Avoid mandatory combat at high speed unless signposted. Easy mode increases tell/recovery windows, reduces aggression and projectile frequency; preserves physics and all routes. Jumping down onto vulnerable enemy, sliding/dive contact with adequate velocity defeat it; dangerous faces or projectiles can still hurt. All collisions use explicit hit/hurt volumes and priority (e.g. valid attack resolves before body hurt, except invulnerable hazards). Defeat events score once and deactivate entity.

**Boss sequence:** After traversal finish marker, launch a short playable chase across the frozen harbour approach while Captain Blubber pilots an original ice-drilling hovercraft. Camera tracks safely, player remains in control, no unwinnable speed gate. Dodging machinery and snowball hazards while approaching a trigger automatically transitions to the harbour arena, not requiring catching him or surviving a fixed timer. Use shared boss music throughout chase and arena without restarting on scene transition. Short comedic text exchange, clear combat start. Arena includes stationary safe ledges, visible walls and sufficient room to build momentum.

Boss has exactly five valid damaging hits, both modes. Use finite state machine: entrance, tell, attack, recovery/exposed, hurt, next pattern, defeat. Example attacks: telegraphed sweep/charge with safe jump, arcing snowball volley with gaps, drill landing that creates a visible ground shockwave. Expose weak point in recovery and allow belly slide, dive or correctly directed jump attack. One registered hit per vulnerability window, hurt cooldown and clear visual/audio confirmation, no damage from repeated overlap. Escalate modestly after 2 and 4 hits, not unfairly; Easy uses slower projectiles and generous exposure. Boss cannot be damaged outside valid window; all states eventually offer a vulnerability window. If player dies, follow mode rules. At 5th hit, disable threats immediately, play non-graphic mechanical breakdown, recover magical stones, victory pose and results. Prevent double reward/completion. Target a 15–30 s chase and 45–90 s fight as provisional pacing, adjust for readability and accessibility. Use same boss music id for every future level's boss.

## 8. Health, score, lives and progression

| Rule | Standard | Easy |
|---|---|---|
| Max and initial hearts | 3 | 5 |
| Starting lives | 5 | Unlimited (display infinity) |
| Enemy or ordinary hazard damage | 1 heart | 1 heart |
| Invulnerability after hit | 2 seconds of simulation time | 2 seconds |
| Checkpoints (two) | One-time health refill per attempt; no respawn | Health refill and respawn anchor |
| At zero health or fatal fall | Lose one life, reset entire level | Restore checkpoint (or start if none) |
| Game over | At zero remaining lives; Restart / Title | No life-limit game over |
| Extra life | Each 100 collected pebbles in current attempt | Not needed |
| Boss hit count / movement speed | 5 / full | 5 / full |
| Enemy aggression | Standard | Reduced |

Implementation defaults (delegated decisions): one heart per pickup, no effect above max; checkpoints refill max and activate only once per attempt (Easy respawn still restores max). Display hearts, lives, score, pebbles and active timer. Multicoloured polished solid gemstones, all worth one pebble and 100 score initially; enemy 200 points; boss defeat 1000 points; no hidden time bonus by default. Centralize score values. Each unique pebble ID collected once per attempt. Standard death resets score, collectible count, earned-life threshold counter, timer, enemies, pickups, hazards and checkpoints to start, while retaining remaining lives including previously earned extras. Extra lives award when count crosses each multiple of 100 (100, 200, etc.), never from repeated overlap or reload. Level layout should offer at least 100 collectible stones on a reasonable route without forcing backtracking, and extra gems on branches. Do not award for simply reaching a checkpoint. This permits earning another life on a new attempt, intentionally consistent with the chosen rules. Game over offers explicit restart with five lives and new-run reset or return to title. No forced restart without choice.

Easy death rolls back to latest valid checkpoint snapshot: restores health, checkpoint score/count, timer, collected and defeated IDs, dynamic objects or deterministic initial states as documented, respawn anchor and safe state. Without checkpoint restart from start. This avoids farming and duplicate scoring. On death lock input briefly, clear transient projectiles and pending attacks, play short defeat, perform reset atomically. Pause freezes timer, hit cooldowns, enemies and physics. Timer starts on first playable tick, includes chase/fight and excludes cutscenes, pause and death reset animations; show final elapsed time, score and pebbles on results, with Retry and Title. No ranking grades, permanent highscores, time trials or unlockable content. Do not persist best times; user requested settings and unfinished progress only.

## 9. Saving unfinished progress and settings

Use versioned, validated localStorage; no online account or sync. Separate settings, `introSeen`, and one unfinished run snapshot. The title has New Game, Continue when a valid unfinished run exists, Settings, and a concise control/help entry if needed. New Game chooses mode and asks before discarding a valid run. Continue restores the saved difficulty; difficulty changes require a new run. Store level/schema/content version, run id, difficulty, current phase, hearts/lives, score, pebble count, life thresholds, elapsed active time, stable collected/defeated IDs, checkpoints, respawn snapshot, safe spawn/position and relevant dynamic state. Do not persist raw Phaser objects. Validate types/ranges/IDs and finite numbers, reject incompatible content or migrate with tests; corrupt data must not crash. Never treat Continue as a free health refill, duplicate life or difficulty change. Local browser storage can be cleared, blocked or private-mode limited; show non-blocking warning when unavailable. No personal data, analytics or network transfers.

Use a conservative safe-resume design: capture snapshots periodically (about every 5–10 active seconds), at safe ground/water locations, on checkpoint, pause, phase entry, life loss, and visibility/page lifecycle when possible. Serialize active run progress consistently with safe spawn; do not restore mid-loop, inside solid terrain, during damage/death, mid-projectile or mid-cutscene. If exact position is unsafe, restore at a validated recent safe anchor; retain applicable health, score, lives and collectible state, reset local transient hazards to deterministic safe states and grant only minimal entry protection if necessary. Boss/chase restore at their safe phase entry or documented safe attack-cycle anchor, preserving lives, health, score and boss hit count if arena entered. Avoid repeated boss rewards and checkpoint refills. Persist life loss/reset immediately; never leave a stale pre-death snapshot as intentional continue behavior. Restore physics velocity only when safe, otherwise zero. Explain that resume is approximate at safe locations, not frame-perfect. If tab close occurs between writes, last committed snapshot is restored. Clear run save on victory or game over, retain settings and intro flag. Use schema version, robust try/catch, safe serialization and tests for interruption, reload, corruption, unavailable storage and content migration.

## 10. Art bible and rendering

Premium 16-bit-inspired pixel art with subtle modern lighting and minimal visual speed effects. Create an original consistent palette, selective shading, pixel clusters, clear silhouettes, readable foreground, lower contrast distant backgrounds. No emoji, simple generic geometry, blurry scaled illustrations, unedited generated assets with inconsistent pixel scale, ripped fonts or externally hotlinked art as final visible graphics. Provisional palette: navy #233B5D, feather highlights #426487, belly #F1F0DF, shadow #121E30, scarf #D63845 / #F05257, beak/feet #F3A244 / #C8762E. Day coast turquoise #72C9ED, pale ice #B8E7F5, snow #F3FAFC, stone #41718D; caverns #172B4D, #427BBA, #62DCCD, #A685E8; water #153F71, #29ADC0, #73D9D7, coral #D591BE; harbour #28384C, #536A7B, #E3A44A, sunset peach/amber and lavender. Refine in cohesive palette sheet, ensure pebble and hazards contrast against background in day/sunset.

Base logical viewport approximately 424×240 (wide), terrain tile basis 16×16, larger decorative tiles and authored curve meshes/tiles. Character canvas approx 48×48 with padding/atlas trim and stable feet/body anchors. Aim for medium on-screen presence; tune after visibility tests. Pixel art nearest-neighbour, no motion blur, no forced stretching. Keep simulation float positions; snap only final rendered camera/sprite positioning coherently to avoid jitter. Use integer scaling where feasible, nearest-neighbour fractional fit when necessary on mobile; never sacrifice usability to integer scaling. Texture atlases, local PNGs/WebP lossless as appropriate, explicit pivots, texture padding, consistent pixels; avoid atlas bleed. Preload only essential assets, load level/boss art when needed without visible stalls; quality over rigid download size, but compress responsibly and report sizes.

Layered animated backgrounds: 4–6 parallax depth layers (sky/sun, clouds, distant mountain silhouettes, island/glacier, midground cliffs/vegetation, foreground accents). Example parallax factors 0.0, .10, .25, .45, .65, 1.0; tune. Animated waterfall, water ripples, sparse snow, crystals, flora, harbour cranes. Time-of-day palette and lighting progresses from day to sunset. Subtle pixel-aligned light pools, reflections and optional water refraction; no excessive bloom, screen shake, speed lines or particles. Keep core visual effects clean; reduced motion disables nonessential effects without changing physics. Auto/manual graphics Low/Medium/High, low reduces decorative layer animation, particles, shader/reflection quality and render scale if needed; no reduced collision fidelity or hidden hazards. Prefer stable performance; use hysteresis in auto quality, manual override. Support renderer capabilities gracefully, including non-shader fallback.

### Animation production targets

Targets can reuse frames when artistically justified; a nominal 132 frames for main pose sets, with independent scarf treatment. These counts are quality guides, not busywork. Maintain sprite sheet metadata, playback rate, pivots and directional mirroring; asymmetrical scarf may need separate artwork or pivot correction.

| Animation | Frames | Behavior |
|---|---:|---|
| Idle / impatient | 8 / 12 | Breathing, blink, playful wait |
| Walk / jog / sprint / max speed | 8 / 8 / 8 / 8 | Cadence based on actual speed |
| Jump / fall / land | 4 / 4 / 4 | Readable aerial arcs, brief landing recovery visual |
| Slide transition / slide | 6 / 6 | Low stretched silhouette, scarf trailing |
| Air dive | 6 | Tilt forward/down, clean transition to slide |
| Swim / fast swim | 8 / 6 | Flipper strokes, velocity-aligned body |
| Skid / ledge balance | 6 / 6 | Braking pose, no forced animation lock |
| Hurt / defeat / victory | 4 / 8 / 12 | Non-graphic, expressive |

Create bespoke enemy idle/move/attack/defeat and boss tell/attack/exposed/hurt/defeat frames. UI icons hearts/lives/gems and button states, logo, title art, cutscene frames and environment tiles/decals must share visual language. If image tools available, generate independent concept references or sprite sheets, review and clean pixel alignment, slice and verify actual frames. Otherwise create original pixel assets using deterministic palette-aware raster drawing scripts (e.g. Python/Pillow or JS) and hand-authored pixel shapes/shading, not runtime primitives as final sprites. Retain generator sources and asset replacement metadata. Iterate on contact sheets and browser screenshots; do not label placeholder-quality output as finished. If quality is materially limited, deliver the best original replaceable assets and disclose remaining gaps, not a blank scene.

## 11. Camera, HUD, menus and accessibility

Smooth camera following with velocity-based horizontal look-ahead, vertical dead zone, bounded acceleration and forward visibility at speed. Start look-ahead target ~60–100 logical pixels, tuned to view and speed; allow forward bias without obscuring Pebble, maintain smooth reversals. Handle loop rotations with world-upright camera (no spinning screen), water and transitions, boss arena bounds, and reset on respawn. Screen shake optional, subtle and off with reduced motion. Never expose uninitialized areas; clamp bounds.

Clean modern HUD with pixel icons, high contrast and compact readable numbers: hearts, lives, pebbles, score, elapsed time, pause icon. Avoid existing game's HUD typography/layout. Use original or licensed font, scalable readable text, accessible DOM controls for menus and dialogue where practical. Title screen animated Pebble overlooking Frostfall Coast, bold custom icy blue logo with red scarf accent. Simple title menu (New Game, Continue when available, Settings), pause (Resume, Settings, Restart attempt with confirmation, Title/save with confirmation), results (time, score, pebbles, Retry, Title), game over (Restart, Title). Opening and boss dialogue short, readable, no voice; allow advance with confirm, subtitles/text always visible. First intro uses timed scenes 15–20 seconds and pauses on browser blur; subsequent skip available. No dead controls or fake settings. Restart attempt semantics in Standard: explicit restart resets current attempt and consumes one life if during active play; starting New Game from title is a new run. Easy restart uses last checkpoint or explicit new run choice. Document choice in UI.

Accessibility: Standard/Easy, keyboard/gamepad remapping, focus indicators and logical tab order, accessible names for buttons, contrast option, text size/readable dialogue, independent master/music/SFX volume and mute, reduced motion, screen shake toggle, adjustable touch size/opacity/layout and left-handed swap where practical. Provide toggle-to-slide as an optional accessibility input assist only, default is hold; preserves same mechanics. No rapid button mashing, no required audio-only cues or colour-only hazard distinction. Respect system reduced-motion preference as initial default. Touch targets ~44 CSS px or larger; menus accessible by touch, keyboard and gamepad. Preserve gameplay when changing orientation.

## 12. Mobile, browser and performance

Desktop Chrome, Edge, Firefox; include Safari desktop where available and iOS Safari/Android Chrome as mobile targets. Use landscape wide view with translucent controls respecting notches, safe-area insets and HUD. Portrait preserves a wide gameplay viewport fitted to device width with separate control panel below, not a severely cropped vertical camera; maintain aspect ratio, readable HUD and sufficient look-ahead. Support both joystick and directional pad selectable in settings, multi-touch movement + jump/slide, responsive resize, rotation, browser bar size changes, no accidental page scroll/zoom inside play area; do not globally disable accessibility zoom outside play controls. On-screen controls hidden for desktop unless requested; permit input switching. Do not require fullscreen; offer it when supported, handle unsupported iOS behavior gracefully.

On document visibility hidden, blur or interruption automatically pause gameplay, timer and audio; clear input state and accumulator; require explicit Resume on return to avoid surprise movement. Audio only starts/resumes after user gesture when required. Handle gamepad disconnect, pointer cancel, context loss gracefully. Keep simulation 60 Hz, target 60 FPS on capable devices, responsive lower rendering rate on weaker devices. Profile actual frame timing and memory; avoid per-frame allocations, excessive draw calls, repeated asset generation, unbounded particles, audio nodes or event handlers. Cull offscreen scenery and inactive entities safely; never cull required simulation near player or active projectiles. Dispose scenes and audio on restart. Auto quality based on sustained measured render performance; user can select manually. No strict size limit, but optimize texture/audio assets and report production bundle and initial load sizes. Standard browser game, no service worker/offline install; all game assets local to deployed site.

## 13. Original music and sound design

Instrumental only. Modern jazz fusion with occasional retro synth sounds, upbeat acid jazz, funky syncopation, stylish adventurous energy. No samples or melodies from existing titles, no close recreation of a named track, no vocal tracks or character voices. Use structured original deterministic compositions, not random note sequences or a single repeating arpeggio. Arrange motifs, harmonic progression with extended chords, groove, call/response, bass and drum patterns, B section or variation, coherent form and loop boundaries. Render offline to audio files if practical or use robust Web Audio scheduling with deterministic score data, instrument envelopes, filters, dynamics, mixing and clean loop. Prefer actual locally rendered assets plus source scores where feasible. Avoid per-frame scheduling, uncontrolled noise, clipping, or duplicate music layers. Audio should sound composed; code-generated quality may be less than professionally performed, disclose if needed. Make music files/scores easily replaceable via asset manifest and track registry.

| Track ID / working title | Use | Musical brief |
|---|---|---|
| title / Pebble's Adventure | Animated title | 115–125 BPM, warm keys, funky bass, playful hook |
| frostfall / Frostfall Funk | All routes in first level | 145–160 BPM, acid jazz/fusion, electric piano, syncopated bass, lively drums, brass/funk guitar/retro lead; ~60–100 s seamless loop |
| boss / Seal the Deal | Shared across every level's chase and boss | 150–175 BPM, dramatic orchestral strings/brass, funk bass, punchy drums, original heroic/danger motifs, ~45–90 s loop |
| intro / The Missing Pebbles | Opening | 90–110 BPM or brief timed cue, playful mystery |
| victory / Cool as Ice | Results | Short triumphant original fanfare |
| gameover / Slippery Situation | Game over | Short comedic descending jazz sting |

Each future level registers its own music, every boss uses `boss`. Traditional looping: no adaptive layering, tempo change, underwater filtering or speed-driven music. Chase-to-arena must not restart boss track. Switch at explicit scene boundaries with short fade where appropriate, not two overlapping full-volume tracks. Pause/resume music position consistently; SFX pause/stop on focus loss. Respect independent master/music/SFX volumes and autoplay policies. Initial music may be procedural, but make compositions deterministic and editable and allow replacing with licensed/original files without gameplay code changes.

Original SFX: bright crystalline gem chime, jump, ice scrape loop (only while sliding, speed-scaled if subtle), dive whoosh, splash, bubbles, enemy clatter, hurt, health pickup, extra-life flourish, checkpoint, boss impact/breakdown, menu confirm/cancel, victory. Use bounded concurrent voices, cooldown on repeated effects, gentle gain curves and no harsh peaks. Avoid familiar franchise-identifying effects. Maintain meaningful visual equivalents for audio cues.

## 14. Technology and repository architecture

Use Phaser 4 stable + TypeScript strict + Vite, Node supported LTS, npm with lockfile, WebGL where supported, standard HTML/CSS accessible UI and Web Audio. Verify actual installed Phaser version and its official docs/examples; pin compatible stable versions rather than mixing Phaser 3/4 APIs. If a reproducible major-version compatibility blocker exists, document it and choose a supported stable Phaser version, retaining all requirements. Keep dependencies minimal; no React required. Vitest for pure logic, Playwright for browser end-to-end, ESLint and Prettier with compatible configuration. No backend, API keys, paid service or telemetry. Use Git when repository available; never overwrite unrelated existing work.

Suggested paths (adapt with rationale):

```text
public/assets/{characters,enemies,bosses,environments,backgrounds,music,sounds,fonts,ui}/
src/main.ts
src/config/{game,physics,difficulty,scoring}.ts
src/scenes/{BootScene,TitleScene,IntroScene,LevelScene,BossScene,PauseScene,ResultsScene,GameOverScene}.ts
src/physics/{math,surfaces,collision,controller,spatialIndex}.ts
src/entities/{Player,Enemy,Boss,Collectible,Platform,Hazard}.ts
src/{input,animation,camera,audio,systems,ui,utilities}/
src/levels/frostfall-coast/{level.json,geometry.json}
src/levels/{registry,schema,loader}.ts
scripts/{generate-assets,generate-audio,validate-levels}/
tests/{unit,integration,e2e,fixtures}/
docs/{architecture,physics,level-authoring,asset-pipeline,audio,testing,deployment}.md
AGENTS.md
GAME_DESIGN.md
MASTER_PROMPT.md
DEVELOPMENT_LOG.md
ASSET_LICENSES.md
README.md
package.json
package-lock.json
```

Separate pure simulation from Phaser rendering and input adapters. Prefer explicit typed interfaces, finite state machines, pure math and dependency injection where useful; no single giant scene, overengineered ECS or premature multiplayer abstractions. GameFlow orchestrates scene transitions, run state and pause. Level registry holds data/music per level. PhysicsController owns state; rendering reads snapshots. InputManager owns normalized input; AudioManager handles one music channel plus bounded SFX; SaveManager validates versioned saves; DifficultyConfig supplies behavior; CameraController provides look-ahead; HUD listens to typed state updates. Avoid circular imports and shared mutable globals. Resource lifecycle must unsubscribe listeners and release resources. Centralize game constants and asset ids. Use seeded simulation, test fixtures and deterministic resets.

Required npm scripts (or documented equivalent): `npm ci`, `npm run dev`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run test:e2e`, `npm run validate:levels`, `npm run build`, `npm run preview`. Prefer add `npm run assets:generate` and `npm run audio:generate` if using procedural tools, with reproducible instructions and no unnecessary network calls. Provide `npm run check` aggregating non-browser checks. Provide README prerequisites, install, run, browser controls, saving, debugging, tests, build and private hosting. Make production build deployable under configurable root or subpath; use bundler-safe relative asset references. Serve via HTTP(S), not double-click file URL. HTTPS for hosting and browser features where needed.

Private hosting intent: deliver static output (typically `dist/`) and instructions to deploy on an access-controlled static host or reverse proxy selected by user. An unlisted link or client-side password is not true privacy; if restricted access is intended, use hosting-layer authentication without adding a game backend. Do not actually deploy, publish a repository or create external accounts without explicit authorization. No PWA or service worker. No secrets in client bundles or Git. No personal information or analytics. Local saves scoped to browser/origin; deploying at another domain does not automatically migrate them.

## 15. Build sequence and exit gates

| Milestone | Implementation | Exit gate |
|---|---|---|
| M1 Foundation | Inspect repo, tooling, pinned deps, scenes, asset/level registries, docs | Dev server and production skeleton build, typecheck, smoke test |
| M2 Physics | Pure controller, slope/loop contact, collision, swimming, lab | Deterministic tests and observed lab traversal including full/failed loop |
| M3 Core systems | Health, combat, lives, checkpoints, save/restore, difficulty, input | Unit/integration state tests including no duplicated rewards |
| M4 Level | Connected routes, hazards, collectibles, water, checkpoints, camera | All routes tested through merge; geometry visible matches collision |
| M5 Boss | Chase, arena, state machine, music transition, victory/results | Five valid hits defeat, invalid hits rejected; both modes can finish |
| M6 Visual identity | Original art, sprite animation, tiles, scenery, lighting, HUD | Coherent visible assets; screenshot review and atlas/pivot checks |
| M7 Audio and presentation | Original tracks, SFX, title/intro/pause/settings, game over, mobile | Loop playback, no double music, controls/UI flow verified |
| M8 Polish | Full tests, playthroughs, performance, deployment docs | Release checklist below; actual gaps reported honestly |

Art and audio prototypes may proceed earlier in parallel with physics. Do not build layers of content on broken critical mechanics. If a gate fails, debug and fix it; if tool limitations prevent verification, mark blocked and preserve working state, do not misreport completion. Record major decisions, tests, observations and remaining issues in DEVELOPMENT_LOG.md. Maintain runnable increments. Prioritize physics and complete end-to-end loop over optional details.

## 16. Acceptance tests and release checklist

Automate where reliable; manual/visual/audio inspection supplements automation, not replaces it. Do not claim tests were run if environment prevents them. Use Playwright screenshots and browser logs, not just build output. Avoid test-only shortcuts that bypass real gameplay; debug hooks can set scenarios but at least one ordinary playthrough must be attempted. Collect evidence and report browser/device limitations. For performance, report hardware/browser/viewport/quality, frame time or FPS over a defined gameplay interval; target 60 FPS on capable devices, no guarantee on untested hardware.

| ID | Required checks |
|---|---|
| P01 | Acceleration from rest gradual; no stationary slide boost; run input cap and retained earned overspeed; friction differences and high-speed skid/reversal |
| P02 | Uphill/downhill gravity response; slope seam transitions both directions; halfpipe and convex launch; no unexplained speed reset |
| P03 | Full 360-degree loop completed with sufficient speed using actual contact solver; low speed detaches and safe fallback; jump off, reverse, crossing branches, no teleport |
| P04 | Sweep/thin obstacle at cap, corners, ceilings, moving platforms, narrow slide gap expansion; no clipping or persistent jitter |
| P05 | Variable jump height, coyote/buffer windows, one dive per aerial period, fresh press, safe land slide, no infinite boosts |
| P06 | Swim cardinal/diagonal, unlimited oxygen, entry/exit hysteresis, water launch, pause/resume across boundaries |
| P07 | Same input sequence at render 30/60/120 Hz produces equivalent fixed-step results within documented tolerance; finite state under long frames and stress |
| G01 | Normal side collision hurts one heart; valid jump/slide/dive defeats once; 2 seconds invulnerability and no overlapping repeated hit; health pickup capped |
| G02 | Standard starts three hearts/five lives; checkpoints heal once but do not respawn; death resets score/gems/time/world, decrements life; fifth remaining life loss triggers game over; restart works |
| G03 | Pebble awards extra life at 100 and 200 in current attempt exactly once; duplicate IDs/overlap/reload cannot award extra; Standard attempt reset retains awarded lives |
| G04 | Easy starts five hearts/unlimited lives; reduced aggression, checkpoint rollback including score and collection IDs; no checkpoint before start; no game over from lives |
| L01 | Main/upper/lower routes reachable/completable; meaningful switches, secrets, water, bypasses; two checkpoints reachable; route graph validation; no softlock |
| L02 | Traversal target 2–3 minutes excluding boss, report observed normal play duration and tune layout; safe recovery, high-speed visibility, sunset transition |
| B01 | Playable chase automatically enters harbour, no forced catch/timer, music continues; boss attack tells and recovery visible |
| B02 | Boss ignores invalid hits, takes only one valid hit per window, exactly five hits defeat in both modes; no hazards or duplicate rewards afterward |
| U01 | Title, first intro (15–20 s, not skippable), later skip, pause/settings, difficulty/new game/continue, game over/restart, results fields and return-to-title |
| U02 | Keyboard remap and gamepad mapping/deadzone/disconnect; mobile multi-touch with both layouts, up/down swimming, no sticky input; portrait/landscape rotation and safe areas |
| U03 | Pause freezes timer/physics/damage/music; visibility loss pauses, explicit resume; no audio autoplay failures or uncaught errors; reduced motion and quality options functional |
| S01 | Save/continue preserves run difficulty, safe position, lives, health, score, gems and relevant IDs; restore near loops and boss safely; no refill/reward exploit; life loss atomic |
| S02 | Corrupt/incompatible/blocked localStorage handled; settings retained; clear run on completion/game over; first-intro flag works; no permanent high score |
| A01 | Original art manifest, consistent pixel scale and pivots, no generic final shapes; minimal outlines, animated scarf, day/sunset, rich layers, clean HUD, screenshot checks |
| A02 | Instrumental original arranged tracks, clean loops, level-specific registry, same shared boss track, no adaptive filtering/layers, mute/volume and SFX concurrency |
| T01 | Typecheck, lint, unit/integration, level validation, production build and preview; E2E desktop Chromium, Firefox and WebKit where available; console clean |
| T02 | Mobile browser emulation in both orientations; real iOS Safari and Android Chrome checks if devices available; distinguish emulation from actual device evidence |
| T03 | Profile representative busy section; check repeated restart resource growth, frame-time, asset loading, auto/manual quality; document actual results |
| D01 | README, architecture, physics tuning, add-level instructions, asset/audio replacement, licences, tests and private hosting; no secrets, no offline PWA, no public deployment |

Release definition: one complete playable level from title through results, coherent original visual and musical assets at best feasible quality, all core functionality operational, no known progression-blocking bug, documented tests and honest limitations. A compilable build or playable physics lab alone is not the deliverable. Do not call game complete if a critical gate is missing; state precisely what remains and how to reproduce it. No need for a second level, built-in editor or extra features to satisfy initial scope.

## 17. References for engineering setup (verify against installed versions)

- Phaser 4 releases: https://phaser.io/download/phaser4
- Phaser project templates: https://phaser.io/oss/docs/phaser/getting-started/project-templates
- Vite: https://vite.dev/guide/
- Vitest: https://vitest.dev/guide/
- Playwright: https://playwright.dev/docs/intro
- OpenAI repository instruction workflow: https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-with-codex

These references are for tools and documentation, not sources of game art, music or proprietary implementations. The user-approved requirements above take precedence over tuning defaults. Record any minor delegated choices and keep them configurable; do not silently change agreed design decisions.
