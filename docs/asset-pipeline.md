# Art asset pipeline

## Source of truth

All game art is generated locally by `scripts/generate-assets.py` using Python, Pillow and hand-authored palette/pixel-shape code. There are no source photographs, downloaded sprite sheets, traced images or runtime image requests.

```bash
npm run assets:generate
```

Review the diff after regeneration. The script is deterministic and writes PNG atlases/JSON and standalone environment/UI/background images under `public/assets/`.

## Atlas layout

Character and enemy atlases consist of a PNG plus Phaser JSON frame data:

- `characters/pebble.png` / `.json`
- `enemies/frostbot.png` / `.json`
- `enemies/snowhopper.png` / `.json`
- `enemies/aquabot.png` / `.json`
- `bosses/blubber.png` / `.json`

Pebble animations are registered in `src/assets/manifest.ts`: idle, run, jump, fall, land, slide, dive, swim, skid, hurt, defeat and victory. Frame rates and repeat counts are declared there. Keep frame names stable when replacing an atlas unless you also update that manifest.

Environment and UI images are registered in `IMAGES` in the same file. New files must be added there or they will not load. Terrain tiles are 16×16 and are clipped to the surface polygon at scene build time, avoiding Phaser geometry-mask artifacts.

## Visual rules

- Logical viewport: 424×240, nearest-neighbour scaling, no antialiasing.
- Main palette: navy, ice blue, white, orange beak/feet and Pebble's red scarf.
- No emoji or generic final primitives. Physics debug shapes are allowed only in the debug lab.
- Keep character pivots/feet consistent so animation does not jitter.
- Terrain edge lines are drawn separately from clipped texture fills.
- Upper route terrain renders behind main terrain to reduce junction ambiguity.
- Check title/menu overlap, HUD contrast, boss framing, results clipping and touch-control placement after visual changes.

## Replacing art

1. Prefer editing the generator so the source remains reproducible.
2. If using commissioned or externally licensed art instead, update `ASSET_LICENSES.md` with author, source, date, licence, attribution, changes and uncertainty before use.
3. Preserve dimensions/frame names or update the atlas JSON, animation manifest and collision assumptions.
4. Keep all paths local and relative; do not add a CDN.
5. Regenerate or copy into the correct `public/assets/` subfolder.
6. Run `npm run typecheck`, `npm run build`, the relevant browser test and a screenshot review.

## Provenance caution

The generator establishes that the shipped pixels came from the local code, not from an external image library. It does not establish trademark clearance or guarantee that generated output cannot resemble other work. Review significant replacements for conspicuous similarities and record concerns rather than claiming legal clearance.