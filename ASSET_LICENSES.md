# Asset provenance and licences

Last reviewed: **29 December 2026**.

This manifest records the source and terms of the files in this build. It is a provenance record, **not a claim of automatic legal clearance, trademark clearance or guaranteed copyright ownership**. No third-party game art, audio samples or borrowed melodies are intentionally included.

## Generated game assets

| File or family | Author/tool and source | Date | Licence/terms and attribution | Changes and uncertainty |
|---|---|---|---|---|
| `public/assets/characters/pebble.png`, `.json` | Project-local pixel drawing code in `scripts/generate-assets.py`, using Pillow. No external image inputs. | 2026-12-29 | Created for this project. Retain this manifest and generator with the asset. No external attribution is intentionally required. | Original Pebble design, red scarf and animation frames. Regeneration may change pixels; review diffs. No legal clearance claimed. |
| `public/assets/enemies/frostbot.*`, `snowhopper.*`, `aquabot.*` | Same local generator and JSON atlas writer; geometric/pixel source only. | 2026-12-29 | Created for this project; source generator retained. | Original enemy silhouettes/animation. No known borrowed asset input. |
| `public/assets/bosses/blubber.*` | Same local generator. | 2026-12-29 | Created for this project; source generator retained. | Original Captain Blubber/drill-hovercraft design. Name and visual should still receive normal conflict review before distribution. |
| `public/assets/environments/*`, `backgrounds/*` | Same local generator; palette-aware polygons, tiles and parallax layers. | 2026-12-29 | Created for this project; source generator retained. | Original scenery and tiles. Includes title/intro illustrations. |
| `public/assets/ui/*` | Same local generator. | 2026-12-29 | Created for this project; source generator retained. | HUD icons, gems, hazards, logo and UI images. |
| `public/assets/music/*.ogg` | `scripts/generate-audio.py`, NumPy synthesis and ffmpeg/libvorbis. Score source in `docs/music-scores.json`. | 2026-12-29 | Created for this project; no samples or borrowed recordings. Keep generator and score source with the music. | Original arranged jazz-fusion/funk-inspired synthesis. Subjective mix and any unintended resemblance have not been professionally reviewed. |
| `public/assets/sounds/*.ogg` | Same local audio generator. | 2026-12-29 | Created for this project; no samples. | Original synthesised SFX. Subjective loudness/quality not professionally auditioned. |
| `docs/music-scores.json` | Emitted by `scripts/generate-audio.py`. | 2026-12-29 | Editable project source, not a third-party work. | Machine-readable score/pattern record. |
| `docs/pebble-contact-sheet.png` | Local review composition of the generated character atlas. | 2026-12-29 | Project review artefact; not a runtime dependency. | Used for visual inspection only. |

The generators use Python, Pillow, NumPy and ffmpeg as tools. Those tools are not asset sources. Intermediate WAV files are removed after Ogg conversion. Re-running a generator overwrites its outputs; inspect the changes before accepting them.

### Redistribution terms not yet selected

The manifest documents how the assets were made; it does **not** place them under a public open-source/Creative Commons licence or transfer ownership. Private hosting does not remove the need for provenance or conflict review. If the project is to be distributed publicly, select appropriate terms and obtain advice where necessary.

## Title and logo

“Pebble the Penguin” is the user-selected working title. A similarly named animated film exists. No trademark or title clearance search has been performed. Keep the working title internally for this build, flag it before broader distribution, and obtain appropriate advice rather than treating a private link as an IP exception. The generated logo is original local pixel work but has not been legally cleared.

## Runtime engine notice

The only third-party runtime engine intentionally bundled is **Phaser 4.3.0**, licensed MIT. Its full notice is reproduced below as required.

```text
The MIT License (MIT)

Copyright (c) 2026 Richard Davey, Phaser Studio Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Development tooling

These packages are installed through npm and are not intentionally bundled as game assets:

| Package | Version | Licence |
|---|---:|---|
| Vite | 6.4.1 | MIT |
| TypeScript | 5.9.3 | Apache-2.0 |
| Vitest | 3.2.4 | MIT |
| Playwright | 1.66.1 | Apache-2.0 |
| ESLint | 9.39.2 | MIT |
| Prettier | 3.8.1 | MIT |
| tsx | 4.21.0 | MIT |

Their lockfile entries and installed licence files are retained by npm. System monospace fonts are referenced by CSS but not embedded or redistributed.

## Review checklist for replacements

- Establish author, source, date, licence and required attribution before adding a file.
- Do not use ripped, traced, sampled or recognisable franchise assets.
- Preserve editable source and record every substantive change.
- Do not infer that “generated” means “legally cleared”.
- Regenerate questionable output and document unresolved concerns here.