# Audio pipeline

## Sources

Music and sound effects are synthesised locally by `scripts/generate-audio.py` with NumPy and ffmpeg. There are no sampled instruments, recordings, borrowed melodies or remote audio calls.

- Sample rate: 22,050 Hz, stereo.
- Synthesis: oscillators, envelopes, filtered noise and soft limiting.
- Deterministic RNG seed: 2507.
- Music: tracker-style arranged scores with chords, motifs, bass, drums, A/B forms and swing.
- SFX: synthesised sweeps, noise and short tonal combinations.
- Output: Ogg Vorbis through ffmpeg `libvorbis`, quality 4.
- Editable score record: `docs/music-scores.json`.
- Runtime track registry: `src/audio/tracks.ts`.

```bash
npm run audio:generate
```

This rewrites all music and SFX. It requires Python NumPy and ffmpeg. The script writes intermediate WAV files and removes them after conversion.

## Tracks

| ID | Title | BPM | Use |
|---|---|---:|---|
| `title` | Pebble's Adventure | 120 | Title |
| `frostfall` | Frostfall Funk | 152 | Frostfall Coast |
| `boss` | Seal the Deal | 162 | Harbour chase and arena, shared without restart |
| `intro` | The Missing Pebbles | 100 | Intro |
| `victory` | Cool as Ice | 128 | Results |
| `gameover` | Slippery Situation | 96 | Game over |

`loop` in `TRACKS` controls music looping. SFX IDs and files are declared in `SFX`/`SFX_FILES`. `AudioManager` applies master/music/SFX volume, mute and concurrency limits. Sliding emits a repeated speed-scaled scrape while grounded; it is not a one-shot played every frame.

## Replacing music or SFX

1. Prefer changing the score/pattern data or synthesis functions in `generate-audio.py`, then regenerate.
2. Keep output filenames stable or update `src/audio/tracks.ts` and `src/assets/manifest.ts` together.
3. Use locally licensed source material only if replacing procedural audio; record provenance in `ASSET_LICENSES.md` before use.
4. Avoid abrupt loop boundaries, clipping and excessive loudness. The boss track must remain shared between chase and arena.
5. Test mute, all three volume controls, rapid repeated SFX, pause/resume and music continuity.

## Verification status

The generated files have been checked for presence, decodability/loading in Chromium and expected registry paths. They have **not** been professionally auditioned on studio monitors, headphones across devices, or by an external audio reviewer. Subjective mix quality remains a limitation, not a passed acceptance gate.