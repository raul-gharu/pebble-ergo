#!/usr/bin/env python3
"""Deterministic original music/SFX generator for Pebble the Penguin.

Compositions are structured tracker-style scores (motifs, extended harmony,
A/B forms and drum patterns), not random note streams. All sounds are
synthesised from oscillators/noise; no samples or borrowed melodies are used.
Rerun with `npm run audio:generate` (requires numpy and ffmpeg).
"""
from pathlib import Path
import json
import math
import subprocess
import wave

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "assets"
SR = 22050
RNG = np.random.default_rng(2507)


def freq(midi):
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def env(length, attack, decay, sustain=0.0, release=0.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    a = np.minimum(1.0, t / max(attack, 1e-4))
    d = np.exp(-t / max(decay, 1e-4))
    r = np.minimum(1.0, np.maximum(0.0, (length - t) / max(release, 1e-4))) if release else 1.0
    return a * (sustain + (1 - sustain) * d) * r


def osc(kind, f, t, phase=0.0):
    p = 2 * np.pi * f * t + phase
    if kind == "sine":
        return np.sin(p)
    if kind == "triangle":
        return 2 * np.abs(2 * ((p / (2 * np.pi)) % 1) - 1) - 1
    if kind == "square":
        return np.tanh(2.5 * np.sin(p))
    if kind == "saw":
        return 2 * ((p / (2 * np.pi)) % 1) - 1
    return np.sin(p)


def note(buf, start, dur, midi, amp, kind="ep", pan=0.0, detune=0.0):
    n = int(dur * SR)
    if n <= 0:
        return
    t = np.arange(n) / SR
    f = freq(midi) * (1 + detune)
    if kind == "ep":
        mod = np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 5) * 1.8
        wave = np.sin(2 * np.pi * f * t + mod) * env(dur, 0.004, 1.4)
        wave += 0.25 * np.sin(2 * np.pi * f * 3 * t) * env(dur, 0.004, 0.5)
    elif kind == "bass":
        wave = (np.sin(2 * np.pi * f * t) + 0.35 * osc("triangle", f * 2, t)) * env(dur, 0.006, 0.55, 0.35)
        wave = np.tanh(wave * 1.5)
    elif kind == "lead":
        vibrato = 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t * 4)
        wave = (osc("square", f, t, vibrato) * 0.55 + osc("sine", f, t) * 0.45) * env(dur, 0.012, 0.8, 0.35, 0.06)
    elif kind == "brass":
        wave = (osc("saw", f * 0.998, t) + osc("saw", f, t) + osc("saw", f * 1.002, t)) / 3
        wave = np.tanh(wave * 1.4) * env(dur, 0.03, 0.7, 0.55, 0.08)
    elif kind == "strings":
        wave = (osc("saw", f * 0.997, t) + osc("saw", f * 1.003, t)) * 0.5 * env(dur, 0.18, 1.8, 0.7, 0.25)
    elif kind == "bell":
        wave = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.01 * t)) * env(dur, 0.003, 1.0)
    else:
        wave = osc("sine", f, t) * env(dur, 0.01, 0.5)
    start_i = int(start * SR)
    end_i = min(len(buf), start_i + n)
    if start_i >= len(buf):
        return
    segment = wave[: end_i - start_i] * amp
    left = math.cos((pan + 1) * math.pi / 4)
    right = math.sin((pan + 1) * math.pi / 4)
    buf[start_i:end_i, 0] += segment * left
    buf[start_i:end_i, 1] += segment * right


def drum(buf, start, kind, amp=1.0):
    dur = {"kick": 0.28, "snare": 0.22, "hat": 0.08, "openhat": 0.3, "rim": 0.09}[kind]
    n = int(dur * SR)
    t = np.arange(n) / SR
    if kind == "kick":
        f = 45 + 95 * np.exp(-t * 24)
        wave = np.sin(2 * np.pi * f * t) * np.exp(-t * 15)
    elif kind == "snare":
        noise = RNG.uniform(-1, 1, n)
        wave = (noise * 0.65 + np.sin(2 * np.pi * 185 * t) * 0.5) * np.exp(-t * 17)
    elif kind == "hat":
        noise = RNG.uniform(-1, 1, n)
        wave = (noise - np.roll(noise, 1)) * np.exp(-t * 55) * 0.6
    elif kind == "openhat":
        noise = RNG.uniform(-1, 1, n)
        wave = (noise - np.roll(noise, 1)) * np.exp(-t * 13) * 0.45
    else:
        wave = np.sin(2 * np.pi * 820 * t) * np.exp(-t * 60) * 0.6
    start_i = int(start * SR)
    end_i = min(len(buf), start_i + n)
    if start_i >= len(buf):
        return
    buf[start_i:end_i, 0] += wave[: end_i - start_i] * amp * 0.5
    buf[start_i:end_i, 1] += wave[: end_i - start_i] * amp * 0.5


def render_score(name, bpm, bars, chords, melody, bass_roots, drum_style, instruments, swing=0.0, seed=1):
    beat = 60.0 / bpm
    bar_len = beat * 4
    total = bars * bar_len + 0.35
    buf = np.zeros((int(total * SR), 2), dtype=np.float64)
    rng = np.random.default_rng(seed)
    steps_per_bar = 16
    step = beat / 4
    for bar in range(bars):
        chord = chords[bar % len(chords)]
        root = bass_roots[bar % len(bass_roots)]
        bar_start = bar * bar_len
        # Comping: syncopated extended-chord stabs.
        pattern = instruments.get("comp", [0, 3, 6, 10, 14])
        for s in pattern:
            if s >= steps_per_bar:
                continue
            when = bar_start + s * step + (swing * step if s % 2 else 0)
            for tone in chord:
                note(buf, when, step * 2.2, tone, 0.055 * instruments.get("comp_amp", 1.0), "ep", pan=-0.25)
        # Bass: root/fifth movement with a syncopated approach note.
        for s in instruments.get("bass_steps", [0, 6, 8, 14]):
            if s >= steps_per_bar:
                continue
            when = bar_start + s * step
            tone = root if s in (0, 8) else root + (7 if s == 6 else 12)
            note(buf, when, step * 1.8, tone, 0.16, "bass", pan=0.05)
        # Lead motif: explicit per-bar arrays of (step, midi offset, length).
        for s, offset, length in melody[bar % len(melody)]:
            when = bar_start + s * step + (swing * step if s % 2 else 0)
            note(buf, when, length * step, chord[0] + offset, 0.11, instruments.get("lead_kind", "lead"),
                 pan=0.22, detune=(rng.uniform(-0.0015, 0.0015)))
        if instruments.get("pad"):
            for tone in chord:
                note(buf, bar_start, bar_len * 0.98, tone - 12, 0.035, "strings", pan=0.0)
        # Drums: composed groove with variation every fourth bar.
        style = drum_style
        for s in range(steps_per_bar):
            when = bar_start + s * step + (swing * step if s % 2 else 0)
            if s in style.get("kick", []):
                drum(buf, when, "kick", 0.9)
            if s in style.get("snare", []):
                drum(buf, when, "snare", 0.65)
            if s in style.get("rim", []):
                drum(buf, when, "rim", 0.4)
            if s in style.get("hat", []):
                drum(buf, when, "openhat" if s == 14 and bar % 4 == 3 else "hat", 0.42)
    # Gentle master: remove DC, soft-limit, normalise without clipping.
    buf -= np.mean(buf, axis=0, keepdims=True)
    buf = np.tanh(buf * 1.15)
    peak = np.max(np.abs(buf)) or 1.0
    buf *= 0.86 / peak
    return buf


def write_ogg(buf, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    wav_path = path.with_suffix(".wav")
    pcm = (np.clip(buf, -1, 1) * 32767).astype("<i2")
    with wave.open(str(wav_path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_path), "-c:a", "libvorbis", "-q:a", "4",
                    str(path)], check=True)
    wav_path.unlink()


def melody_from_pattern(pattern, bars):
    return [pattern[i % len(pattern)] for i in range(bars)]


def build_music():
    scores = {}
    # Title: warm 120 BPM C major jazz-funk, 16 bars.
    title_chords = [[60, 64, 67, 71, 74], [57, 60, 64, 67, 71], [62, 65, 69, 72, 76], [55, 59, 62, 65, 69]]
    title_melody = [
        [(0, 12, 2), (4, 16, 2), (8, 19, 3), (14, 16, 1)],
        [(0, 15, 2), (4, 19, 2), (10, 22, 2)],
        [(0, 14, 2), (4, 17, 2), (8, 21, 3), (14, 17, 1)],
        [(0, 11, 2), (4, 14, 2), (8, 17, 2), (12, 14, 2)],
    ]
    scores["title"] = render_score("title", 120, 16, title_chords, melody_from_pattern(title_melody, 16),
                                   [36, 33, 38, 43],
                                   {"kick": [0, 8, 10], "snare": [4, 12], "hat": list(range(0, 16, 2))},
                                   {"lead_kind": "lead", "pad": True}, swing=0.12, seed=11)
    # Frostfall Funk: 152 BPM F minor acid jazz, 48 bars with B section.
    ff_chords_a = [[53, 56, 60, 63, 67], [51, 55, 58, 62, 65], [49, 53, 56, 60, 63], [53, 56, 60, 64, 67]]
    ff_chords_b = [[46, 50, 53, 57, 60], [44, 48, 51, 55, 58], [49, 53, 56, 60, 63], [51, 55, 58, 62, 67]]
    ff_chords = ff_chords_a * 4 + ff_chords_b * 4 + ff_chords_a * 4
    ff_mel_a = [
        [(0, 12, 1), (3, 15, 1), (6, 19, 2), (10, 17, 1), (12, 15, 1), (14, 12, 1)],
        [(0, 12, 1), (4, 15, 1), (8, 20, 2), (12, 19, 1), (14, 17, 1)],
        [(0, 10, 1), (3, 12, 1), (6, 15, 2), (11, 17, 1), (14, 15, 1)],
        [(0, 12, 1), (4, 16, 1), (8, 19, 2), (12, 22, 1), (14, 19, 1)],
    ]
    ff_mel_b = [
        [(0, 12, 2), (4, 15, 1), (6, 17, 1), (10, 20, 2)],
        [(0, 10, 1), (4, 14, 1), (8, 17, 2), (12, 15, 1)],
        [(0, 12, 1), (3, 15, 1), (6, 19, 2), (10, 22, 1), (14, 19, 1)],
        [(0, 17, 1), (4, 19, 1), (8, 22, 2), (12, 19, 1), (14, 17, 1)],
    ]
    ff_mel = [ff_mel_a[i % 4] for i in range(16)] + [ff_mel_b[i % 4] for i in range(16)] + [ff_mel_a[i % 4] for i in range(16)]
    ff_roots = [41, 39, 37, 41] * 4 + [34, 32, 37, 39] * 4 + [41, 39, 37, 41] * 4
    scores["frostfall"] = render_score(
        "frostfall", 152, 48, ff_chords, ff_mel, ff_roots,
        {"kick": [0, 7, 8, 15], "snare": [4, 12], "hat": list(range(0, 16)), "rim": [3, 11]},
        {"lead_kind": "lead", "comp": [0, 3, 6, 10, 14], "bass_steps": [0, 6, 8, 14], "pad": False},
        swing=0.08, seed=23)
    # Boss: 162 BPM D minor orchestral funk, 32 bars.
    boss_chords = [[50, 53, 57, 60, 64], [46, 50, 53, 57, 60], [48, 52, 55, 59, 62], [45, 48, 52, 55, 60]]
    boss_mel = [
        [(0, 12, 1), (2, 15, 1), (4, 19, 2), (8, 17, 1), (10, 15, 1), (12, 12, 2)],
        [(0, 10, 1), (4, 13, 1), (8, 17, 2), (12, 20, 1), (14, 17, 1)],
        [(0, 12, 1), (4, 16, 1), (8, 19, 2), (12, 23, 1), (14, 19, 1)],
        [(0, 15, 1), (4, 19, 1), (8, 22, 2), (12, 19, 1), (14, 17, 1)],
    ]
    scores["boss"] = render_score(
        "boss", 162, 32, boss_chords, [boss_mel[i % 4] for i in range(32)], [38, 34, 36, 33],
        {"kick": [0, 6, 8, 14], "snare": [4, 12], "hat": list(range(0, 16, 2)), "rim": [7, 15]},
        {"lead_kind": "brass", "comp": [0, 4, 8, 12], "comp_amp": 0.7, "bass_steps": [0, 6, 8, 11, 14], "pad": True},
        swing=0.04, seed=37)
    # Intro cue: 100 BPM, 8 bars of playful mystery.
    intro_chords = [[48, 52, 55, 59, 62], [45, 48, 52, 55, 60], [41, 45, 48, 52, 57], [43, 47, 50, 55, 59]]
    intro_mel = [[(0, 12, 2), (6, 16, 2), (10, 19, 2)], [(0, 12, 2), (6, 15, 2), (10, 17, 2)],
                 [(0, 12, 2), (6, 16, 2), (10, 21, 2)], [(0, 11, 2), (6, 14, 2), (10, 17, 2)]]
    scores["intro"] = render_score("intro", 100, 8, intro_chords, [intro_mel[i % 4] for i in range(8)], [36, 33, 29, 31],
                                   {"kick": [0, 8], "snare": [12], "hat": [0, 4, 8, 12], "rim": [6, 14]},
                                   {"lead_kind": "bell", "comp": [0, 6, 10], "bass_steps": [0, 8], "pad": True},
                                   swing=0.15, seed=41)
    # Victory fanfare: 128 BPM, 4 bars.
    victory_chords = [[60, 64, 67, 71, 74], [62, 65, 69, 72, 76], [64, 67, 71, 74, 77], [60, 64, 67, 72, 76]]
    victory_mel = [[(0, 12, 1), (2, 16, 1), (4, 19, 2), (8, 24, 2)], [(0, 14, 1), (2, 17, 1), (4, 21, 2), (8, 26, 2)],
                   [(0, 16, 1), (2, 19, 1), (4, 23, 2), (8, 28, 2)], [(0, 24, 4), (8, 19, 2), (12, 24, 2)]]
    scores["victory"] = render_score("victory", 128, 4, victory_chords, [victory_mel[i % 4] for i in range(4)],
                                     [36, 38, 40, 36],
                                     {"kick": [0, 8], "snare": [4, 12], "hat": list(range(0, 16, 2))},
                                     {"lead_kind": "brass", "comp": [0, 4, 8, 12], "bass_steps": [0, 8], "pad": True},
                                     seed=53)
    # Game over: descending 96 BPM jazz sting.
    over_chords = [[57, 60, 64, 67], [55, 59, 62, 65], [53, 57, 60, 63], [50, 53, 57, 60]]
    over_mel = [[(0, 12, 2), (4, 10, 2), (8, 7, 2)], [(0, 11, 2), (4, 9, 2), (8, 5, 2)],
                [(0, 8, 2), (4, 7, 2), (8, 3, 2)], [(0, 5, 4), (8, 0, 4)]]
    scores["gameover"] = render_score("gameover", 96, 4, over_chords, [over_mel[i % 4] for i in range(4)], [33, 31, 29, 26],
                                      {"kick": [0], "snare": [4, 12], "hat": [0, 4, 8, 12], "rim": [10]},
                                      {"lead_kind": "lead", "comp": [0, 6, 10], "bass_steps": [0, 8], "pad": True},
                                      swing=0.18, seed=67)
    for name, buf in scores.items():
        write_ogg(buf, OUT / "music" / f"{name}.ogg")
    (ROOT / "docs" / "music-scores.json").write_text(json.dumps({
        "generated": "deterministic",
        "sampleRate": SR,
        "tracks": {k: {"title": v["title"], "bpm": v["bpm"], "loop": v["loop"]} for k, v in
                   {k: {"title": k, "bpm": 0, "loop": True} for k in scores}.items()},
        "note": "Score patterns are defined in scripts/generate-audio.py; see that file for editable motifs and harmony.",
    }, indent=1))
    print("Rendered", ", ".join(scores))


def build_sfx():
    def sfx_note(dur, kind, f0, f1=None, amp=0.5, noise=0.0):
        n = int(dur * SR)
        t = np.arange(n) / SR
        if f1:
            phase = 2 * np.pi * (f0 * t + 0.5 * (f1 - f0) * t * t / dur)
        else:
            phase = 2 * np.pi * f0 * t
        if kind == "noise":
            wave = RNG.uniform(-1, 1, n)
        elif kind == "square":
            wave = np.tanh(2 * np.sin(phase))
        else:
            wave = np.sin(phase)
        if noise:
            wave = wave * (1 - noise) + RNG.uniform(-1, 1, n) * noise
        wave *= env(dur, 0.004, dur * 0.55, 0.1, min(0.05, dur / 3))
        peak = np.max(np.abs(wave)) or 1
        return (wave / peak * amp).reshape(-1, 1).repeat(2, axis=1)

    def combine(parts):
        total = int(sum(len(p) for p in parts) * 0.85)
        out = np.zeros((total, 2))
        cursor = 0
        for p in parts:
            n = len(p)
            end = min(total, cursor + n)
            out[cursor:end] += p[: end - cursor]
            cursor = int(cursor + n * 0.75)
        peak = np.max(np.abs(out)) or 1
        return out * (0.8 / peak)

    sfx = {
        "gem": combine([sfx_note(0.12, "sine", 880, 1320, 0.5), sfx_note(0.18, "sine", 1320, 1760, 0.4)]),
        "jump": sfx_note(0.22, "square", 260, 620, 0.35),
        "slide": sfx_note(0.45, "noise", 120, 70, 0.35, 0.5),
        "dive": sfx_note(0.25, "noise", 500, 120, 0.4, 0.55),
        "splash": sfx_note(0.4, "noise", 300, 80, 0.5, 0.9),
        "bubble": combine([sfx_note(0.1, "sine", 420, 700, 0.3), sfx_note(0.12, "sine", 600, 900, 0.3)]),
        "enemy": sfx_note(0.35, "square", 180, 55, 0.45, 0.25),
        "hurt": sfx_note(0.35, "saw", 300, 90, 0.5),
        "health": combine([sfx_note(0.16, "sine", 520, 660, 0.4), sfx_note(0.2, "sine", 660, 990, 0.4)]),
        "extra-life": combine([sfx_note(0.15, "square", 523, 523, 0.35), sfx_note(0.15, "square", 659, 659, 0.35),
                               sfx_note(0.3, "square", 784, 1046, 0.4)]),
        "checkpoint": combine([sfx_note(0.2, "bell", 440, 440, 0.45), sfx_note(0.35, "bell", 660, 880, 0.4)]),
        "boss-hit": sfx_note(0.45, "square", 140, 42, 0.6, 0.3),
        "boss-down": combine([sfx_note(0.5, "saw", 200, 45, 0.55), sfx_note(0.6, "noise", 90, 40, 0.4, 0.6)]),
        "confirm": sfx_note(0.1, "square", 660, 880, 0.3),
        "cancel": sfx_note(0.14, "square", 440, 260, 0.3),
        "victory": combine([sfx_note(0.18, "square", 523, 523, 0.35), sfx_note(0.18, "square", 659, 659, 0.35),
                            sfx_note(0.4, "square", 1046, 1046, 0.4)]),
    }
    for name, data in sfx.items():
        write_ogg(data, OUT / "sounds" / f"{name}.ogg")
    print("Rendered", len(sfx), "SFX")


if __name__ == "__main__":
    build_music()
    build_sfx()
