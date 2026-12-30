#!/usr/bin/env python3
"""Original deterministic pixel-art generator for Pebble the Penguin.

All artwork is authored here from palette-aware pixel shapes; no external image
inputs or third-party sprites are used. Rerun with `npm run assets:generate`.
"""
from PIL import Image, ImageDraw
from pathlib import Path
import json
import math

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "assets"

PAL = {
    "navy": (0x23, 0x3B, 0x5D),
    "feather": (0x42, 0x64, 0x87),
    "belly": (0xF1, 0xF0, 0xDF),
    "shadow": (0x12, 0x1E, 0x30),
    "scarf": (0xD6, 0x38, 0x45),
    "scarf_hi": (0xF0, 0x52, 0x57),
    "beak": (0xF3, 0xA2, 0x44),
    "beak_dark": (0xC8, 0x76, 0x2E),
    "white": (0xF3, 0xFA, 0xFC),
    "ice": (0xB8, 0xE7, 0xF5),
    "stone": (0x41, 0x71, 0x8D),
    "teal": (0x62, 0xDC, 0xCD),
    "purple": (0xA6, 0x85, 0xE8),
    "sunset": (0xE3, 0xA4, 0x4A),
    "outline": (0x18, 0x28, 0x3E),
}


def canvas(w, h):
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))


def rect(draw, box, colour):
    draw.rectangle(box, fill=colour)


def poly(draw, points, colour):
    draw.polygon(points, fill=colour)


def ellipse(draw, box, colour):
    draw.ellipse(box, fill=colour)


def save(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path)


def upscale(img, factor=2):
    return img.resize((img.width * factor, img.height * factor), Image.Resampling.NEAREST)


def draw_pebble(pose, frame, w=48, h=48):
    """Athletic penguin: navy body, white face/belly, orange beak/feet, red scarf."""
    img = canvas(w, h)
    d = ImageDraw.Draw(img)
    cx = 24
    bob = 0
    lean = 0
    body_h = 27
    body_w = 22
    foot_y = 41
    scarf_wave = (frame % 4)
    if pose == "idle":
        bob = 1 if frame in (2, 3, 4) else 0
    elif pose == "run":
        lean = 2
        bob = -1 if frame % 2 else 0
    elif pose == "jump":
        body_h = 25
        foot_y = 38
    elif pose == "fall":
        body_h = 26
        foot_y = 39
    elif pose == "land":
        body_h = 24
        body_w = 25
        foot_y = 42
    elif pose == "slide":
        body_h = 14
        body_w = 34
        foot_y = 43
    elif pose == "dive":
        body_h = 18
        body_w = 28
        foot_y = 41
        lean = 5
    elif pose == "swim":
        body_h = 20
        body_w = 27
        foot_y = 38
        lean = 3
    elif pose == "skid":
        lean = -3
        body_h = 25
    elif pose == "hurt":
        lean = -4
        bob = frame % 2
    elif pose == "defeat":
        body_h = 20
        body_w = 27
        foot_y = 43
        lean = -2
    elif pose == "victory":
        body_h = 28
        bob = -2 if frame in (2, 3, 4, 8, 9) else 0

    top = foot_y - body_h + bob
    # Scarf tail behind the body (left when facing right), with inertia frames.
    scarf_y = top + 11
    tail_len = 12 + scarf_wave * 2
    if pose in ("slide", "dive"):
        tail_len += 8
        scarf_y += 4
    poly(d, [(cx - 8 + lean, scarf_y), (cx - 8 - tail_len, scarf_y - 3 - scarf_wave),
             (cx - 9 - tail_len, scarf_y + 2), (cx - 7 + lean, scarf_y + 5)], PAL["scarf"])
    poly(d, [(cx - 8 + lean, scarf_y + 1), (cx - 10 - tail_len, scarf_y - 1)], PAL["scarf_hi"])
    # Feet behind body for slide/dive.
    if pose == "slide":
        rect(d, (cx - 17 + lean, 40, cx - 6 + lean, 43), PAL["beak_dark"])
        rect(d, (cx + 8 + lean, 41, cx + 19 + lean, 44), PAL["beak"])
    elif pose in ("run", "skid"):
        step = 1 if frame % 2 else -1
        rect(d, (cx - 10 + lean + step * 3, foot_y - 2, cx - 2 + lean + step * 3, foot_y + 1), PAL["beak_dark"])
        rect(d, (cx + 1 + lean - step * 3, foot_y - 2, cx + 10 + lean - step * 3, foot_y + 1), PAL["beak"])
    elif pose != "victory":
        rect(d, (cx - 10 + lean, foot_y - 2, cx - 2 + lean, foot_y + 1), PAL["beak_dark"])
        rect(d, (cx + 1 + lean, foot_y - 2, cx + 10 + lean, foot_y + 1), PAL["beak"])
    # Body silhouette (navy) with selective dark edge shading.
    ellipse(d, (cx - body_w // 2 + lean, top, cx + body_w // 2 + lean, foot_y + bob), PAL["navy"])
    if pose in ("slide", "dive"):
        poly(d, [(cx - body_w // 2 + lean, top + 3), (cx + body_w // 2 + lean, top), (cx + body_w // 2 + lean, foot_y)],
             PAL["navy"])
        rect(d, (cx - body_w // 2 + lean, foot_y - 2, cx + body_w // 2 + lean, foot_y), PAL["shadow"])
    # Feather highlight on the upper-left, shadow on the lower-right.
    ellipse(d, (cx - body_w // 2 + 2 + lean, top + 2, cx - 2 + lean, top + body_h // 2), PAL["feather"])
    # White face and belly.
    if pose in ("slide", "dive"):
        poly(d, [(cx - 2 + lean, top + 5), (cx + body_w // 2 + lean, top + 5),
                 (cx + body_w // 2 + lean, foot_y - 2), (cx + 4 + lean, foot_y - 1)], PAL["belly"])
        ellipse(d, (cx + 5 + lean, top + 1, cx + 14 + lean, top + 12), PAL["belly"])
    else:
        ellipse(d, (cx - body_w // 2 + 4 + lean, top + body_h // 3, cx + body_w // 2 - 3 + lean, foot_y - 1),
                PAL["belly"])
        ellipse(d, (cx - 7 + lean, top + 2, cx + 8 + lean, top + 14), PAL["belly"])
    # Eyes (blink on idle frame 5).
    blink = pose == "idle" and frame == 5
    if pose in ("hurt", "defeat"):
        poly(d, [(cx + 1 + lean, top + 6), (cx + 5 + lean, top + 10)], PAL["shadow"])
        poly(d, [(cx + 5 + lean, top + 6), (cx + 1 + lean, top + 10)], PAL["shadow"])
    elif not blink:
        rect(d, (cx + 2 + lean, top + 6, cx + 4 + lean, top + 9), PAL["shadow"])
        if pose in ("slide", "dive"):
            rect(d, (cx + 9 + lean, top + 5, cx + 11 + lean, top + 8), PAL["shadow"])
    # Beak: two-tone orange, pointing in facing direction (right).
    if pose in ("slide", "dive"):
        poly(d, [(cx + 12 + lean, top + 9), (cx + 22 + lean, top + 12), (cx + 12 + lean, top + 15)], PAL["beak"])
        poly(d, [(cx + 12 + lean, top + 13), (cx + 20 + lean, top + 13), (cx + 12 + lean, top + 16)], PAL["beak_dark"])
    else:
        poly(d, [(cx + 6 + lean, top + 11), (cx + 16 + lean, top + 14), (cx + 6 + lean, top + 17)], PAL["beak"])
        poly(d, [(cx + 6 + lean, top + 15), (cx + 14 + lean, top + 15), (cx + 6 + lean, top + 18)], PAL["beak_dark"])
    # Flipper: distinct penguin silhouette, not human arms.
    if pose in ("victory",):
        poly(d, [(cx - 10 + lean, top + 14), (cx - 17 + lean, top + 2 - (frame % 3)), (cx - 7 + lean, top + 11)],
             PAL["navy"])
        poly(d, [(cx + 10 + lean, top + 14), (cx + 17 + lean, top + 2 - (frame % 3)), (cx + 7 + lean, top + 11)],
             PAL["navy"])
    elif pose in ("slide", "dive"):
        poly(d, [(cx - 8 + lean, top + 8), (cx - 20 + lean, top + 12), (cx - 9 + lean, top + 15)], PAL["feather"])
    else:
        poly(d, [(cx - 10 + lean, top + 12), (cx - 16 + lean, top + 20 + (frame % 2)), (cx - 7 + lean, top + 20)],
             PAL["navy"])
        poly(d, [(cx + 9 + lean, top + 13), (cx + 15 + lean, top + 20), (cx + 7 + lean, top + 22)], PAL["shadow"])
    # Scarf collar.
    rect(d, (cx - 9 + lean, scarf_y, cx + 9 + lean, scarf_y + 4), PAL["scarf"])
    rect(d, (cx - 8 + lean, scarf_y + 3, cx + 8 + lean, scarf_y + 5), PAL["scarf_hi"])
    return img


def build_pebble():
    animations = {
        "idle": 8, "run": 8, "jump": 4, "fall": 4, "land": 4, "slide": 6, "dive": 6,
        "swim": 8, "skid": 6, "hurt": 4, "defeat": 8, "victory": 12,
    }
    frames = {}
    images = []
    for pose, count in animations.items():
        for i in range(count):
            name = f"{pose}-{i}"
            images.append((name, draw_pebble(pose, i)))
            frames[name] = len(images) - 1
    cols = 12
    rows = math.ceil(len(images) / cols)
    sheet = canvas(cols * 48, rows * 48)
    atlas = {"frames": {}}
    for idx, (name, img) in enumerate(images):
        x = (idx % cols) * 48
        y = (idx // cols) * 48
        sheet.paste(img, (x, y))
        atlas["frames"][name] = {"frame": {"x": x, "y": y, "w": 48, "h": 48}, "rotated": False,
                                  "trimmed": False, "spriteSourceSize": {"x": 0, "y": 0, "w": 48, "h": 48},
                                  "sourceSize": {"w": 48, "h": 48}}
    save(sheet, OUT / "characters" / "pebble.png")
    save(json.dumps(atlas, indent=1), OUT / "characters" / "pebble.json") if False else None
    (OUT / "characters" / "pebble.json").write_text(json.dumps(atlas))
    # Contact sheet for visual review.
    contact = canvas(cols * 96, rows * 96)
    for idx, (_, img) in enumerate(images):
        contact.paste(upscale(img), ((idx % cols) * 96, (idx // cols) * 96))
    save(contact, ROOT / "docs" / "pebble-contact-sheet.png")


def draw_enemy(kind, state):
    img = canvas(40, 40)
    d = ImageDraw.Draw(img)
    if kind == "frostbot":
        # Squat snow-plough automaton with an offset scoop.
        body = (8, 16, 33, 33)
        d.rectangle(body, fill=PAL["stone"])
        d.rectangle((10, 18, 31, 23), fill=PAL["feather"])
        d.rectangle((11, 32, 17, 37), fill=PAL["shadow"])
        d.rectangle((26, 32, 32, 37), fill=PAL["shadow"])
        poly(d, [(33, 24), (39, 29), (33, 35)], PAL["ice"])
        d.rectangle((13, 13, 26, 17), fill=PAL["navy"])
        d.rectangle((17, 14, 23, 16), fill=PAL["teal"] if state != "attack" else PAL["scarf_hi"])
        if state == "warn":
            d.rectangle((18, 4, 22, 9), fill=PAL["sunset"])
        if state == "defeated":
            d.line((10, 18, 31, 31), fill=PAL["shadow"], width=2)
            d.line((31, 18, 10, 31), fill=PAL["shadow"], width=2)
    elif kind == "snowhopper":
        # Spring-legged hopping machine with a tall, readable silhouette.
        d.rectangle((12, 12, 29, 27), fill=PAL["feather"])
        d.rectangle((15, 15, 26, 21), fill=PAL["ice"])
        d.rectangle((18, 16, 23, 19), fill=PAL["teal"] if state != "attack" else PAL["scarf_hi"])
        d.line((15, 27, 10, 34, 15, 38), fill=PAL["stone"], width=3)
        d.line((26, 27, 31, 33, 27, 38), fill=PAL["stone"], width=3)
        poly(d, [(12, 12), (20, 5), (29, 12)], PAL["navy"])
        if state == "warn":
            d.rectangle((18, 1, 22, 5), fill=PAL["sunset"])
        if state == "defeated":
            d.line((13, 13, 28, 26), fill=PAL["shadow"], width=2)
    else:  # aquabot
        d.ellipse((6, 12, 34, 29), fill=PAL["stone"])
        poly(d, [(8, 18), (1, 10), (4, 26)], PAL["feather"])
        poly(d, [(31, 18), (39, 10), (37, 27)], PAL["feather"])
        poly(d, [(16, 12), (21, 4), (26, 12)], PAL["teal"])
        d.rectangle((14, 18, 27, 23), fill=PAL["navy"])
        d.rectangle((23, 19, 27, 22), fill=PAL["teal"] if state != "attack" else PAL["scarf_hi"])
        d.ellipse((11, 29, 17, 34), fill=PAL["shadow"])
        d.ellipse((25, 29, 31, 34), fill=PAL["shadow"])
        if state == "warn":
            d.rectangle((19, 1, 23, 5), fill=PAL["sunset"])
    return img


def build_enemies():
    for kind in ("frostbot", "snowhopper", "aquabot"):
        states = ["patrol", "warn", "attack", "defeated"]
        sheet = canvas(40 * len(states), 40)
        atlas = {"frames": {}}
        for i, state in enumerate(states):
            img = draw_enemy(kind, state)
            sheet.paste(img, (i * 40, 0))
            atlas["frames"][state] = {"frame": {"x": i * 40, "y": 0, "w": 40, "h": 40}, "rotated": False,
                                      "trimmed": False,
                                      "spriteSourceSize": {"x": 0, "y": 0, "w": 40, "h": 40},
                                      "sourceSize": {"w": 40, "h": 40}}
        save(sheet, OUT / "enemies" / f"{kind}.png")
        (OUT / "enemies" / f"{kind}.json").write_text(json.dumps(atlas))


def draw_boss(state):
    img = canvas(128, 96)
    d = ImageDraw.Draw(img)
    # Asymmetric ice-drilling hovercraft, purple-suited seal commander.
    d.ellipse((12, 50, 116, 82), fill=PAL["shadow"])
    d.ellipse((20, 44, 108, 74), fill=PAL["stone"])
    d.polygon([(100, 52), (126, 62), (102, 72)], fill=PAL["ice"])
    d.polygon([(104, 56), (124, 62), (104, 67)], fill=PAL["feather"])
    d.rectangle((24, 30, 70, 58), fill=PAL["navy"])
    d.polygon([(26, 30), (44, 12), (62, 30)], fill=PAL["feather"])
    # Drill arm: clearly articulated and asymmetric.
    d.rectangle((76, 30, 88, 54), fill=PAL["stone"])
    d.polygon([(84, 30), (112, 20), (96, 44)], fill=PAL["ice"])
    d.polygon([(88, 32), (110, 24), (98, 40)], fill=PAL["white"])
    # Seal body and purple suit.
    d.ellipse((36, 16, 76, 56), fill=(0x8A, 0x76, 0x9C))
    d.polygon([(40, 22), (48, 18), (44, 44), (36, 50)], fill=PAL["purple"])
    d.polygon([(68, 22), (74, 28), (66, 48), (58, 44)], fill=PAL["purple"])
    d.rectangle((48, 20, 58, 42), fill=PAL["belly"])
    # Face, eyebrows and flippers: theatrical but original silhouette.
    d.ellipse((46, 8, 70, 32), fill=(0x9C, 0x88, 0xAA))
    d.polygon([(48, 10), (58, 7), (60, 12)], fill=(0x9C, 0x88, 0xAA))
    d.polygon([(62, 8), (72, 12), (68, 16)], fill=(0x9C, 0x88, 0xAA))
    d.rectangle((51, 17, 55, 20), fill=PAL["shadow"])
    d.rectangle((63, 17, 67, 20), fill=PAL["shadow"])
    d.line((49, 14, 57, 12), fill=PAL["shadow"], width=2)
    d.line((62, 12, 70, 15), fill=PAL["shadow"], width=2)
    d.polygon([(56, 22), (64, 23), (60, 29)], fill=PAL["beak"])
    d.polygon([(38, 30), (26, 38), (40, 42)], fill=(0x9C, 0x88, 0xAA))
    d.polygon([(72, 30), (84, 36), (74, 44)], fill=(0x9C, 0x88, 0xAA))
    # Weak-point lamp glows only while exposed.
    lamp = PAL["teal"] if state in ("exposed", "tell") else PAL["scarf"]
    if state == "hurt":
        lamp = PAL["white"]
    d.ellipse((44, 48, 60, 62), fill=lamp)
    d.ellipse((49, 52, 55, 58), fill=PAL["white"] if state == "exposed" else PAL["shadow"])
    if state == "defeat":
        d.line((30, 40, 90, 70), fill=PAL["shadow"], width=3)
        d.line((88, 36, 34, 72), fill=PAL["shadow"], width=3)
    return img


def build_boss():
    states = ["normal", "tell", "exposed", "hurt", "defeat"]
    sheet = canvas(128 * len(states), 96)
    atlas = {"frames": {}}
    for i, state in enumerate(states):
        sheet.paste(draw_boss(state), (i * 128, 0))
        atlas["frames"][state] = {"frame": {"x": i * 128, "y": 0, "w": 128, "h": 96}, "rotated": False,
                                  "trimmed": False, "spriteSourceSize": {"x": 0, "y": 0, "w": 128, "h": 96},
                                  "sourceSize": {"w": 128, "h": 96}}
    save(sheet, OUT / "bosses" / "blubber.png")
    (OUT / "bosses" / "blubber.json").write_text(json.dumps(atlas))


def tile(base, flecks, edge=None):
    img = canvas(16, 16)
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, 15, 15), fill=base)
    for x, y, c in flecks:
        d.point((x, y), fill=c)
    if edge:
        d.rectangle((0, 0, 15, 2), fill=edge)
    return img


def build_environment():
    tiles = {
        "snow": tile(PAL["white"], [(3, 5, PAL["ice"]), (11, 9, PAL["ice"]), (6, 13, PAL["ice"])], PAL["ice"]),
        "ice": tile(PAL["ice"], [(2, 4, PAL["white"]), (9, 3, PAL["feather"]), (13, 11, PAL["white"])], PAL["white"]),
        "rock": tile(PAL["stone"], [(3, 4, PAL["navy"]), (10, 8, PAL["feather"]), (6, 13, PAL["shadow"])], PAL["feather"]),
        "crystal": tile((0x42, 0x7B, 0xBA), [(3, 4, PAL["teal"]), (11, 6, PAL["purple"]), (7, 12, PAL["teal"])], PAL["teal"]),
    }
    for name, img in tiles.items():
        save(img, OUT / "environments" / f"tile-{name}.png")
    # Sculptural ice arch.
    arch = canvas(96, 96)
    d = ImageDraw.Draw(arch)
    d.pieslice((6, 2, 90, 86), 180, 360, fill=PAL["ice"])
    d.pieslice((22, 18, 74, 70), 180, 360, fill=(0, 0, 0, 0))
    d.rectangle((6, 44, 22, 94), fill=PAL["ice"])
    d.rectangle((74, 44, 90, 94), fill=PAL["ice"])
    d.rectangle((6, 44, 12, 94), fill=PAL["white"])
    d.rectangle((82, 44, 90, 94), fill=PAL["feather"])
    save(arch, OUT / "environments" / "ice-arch.png")
    # Snow spire.
    spire = canvas(64, 112)
    d = ImageDraw.Draw(spire)
    d.polygon([(32, 0), (58, 100), (6, 100)], fill=PAL["stone"])
    d.polygon([(32, 0), (44, 100), (6, 100)], fill=PAL["feather"])
    d.polygon([(32, 0), (42, 34), (22, 34)], fill=PAL["white"])
    d.polygon([(18, 60), (46, 60), (58, 100), (6, 100)], fill=PAL["ice"])
    save(spire, OUT / "environments" / "spire.png")
    # Crystal cluster.
    cluster = canvas(56, 56)
    d = ImageDraw.Draw(cluster)
    for x, h, c in ((8, 30, PAL["teal"]), (22, 48, PAL["purple"]), (38, 36, PAL["teal"]), (46, 22, PAL["ice"])):
        d.polygon([(x, 54), (x - 8, 54 - h // 2), (x + 3, 54 - h), (x + 10, 54 - h // 2)], fill=c)
        d.polygon([(x + 3, 54 - h), (x + 10, 54 - h // 2), (x + 5, 50)], fill=PAL["white"])
    save(cluster, OUT / "environments" / "crystal-cluster.png")
    # Submerged ruin.
    ruin = canvas(72, 64)
    d = ImageDraw.Draw(ruin)
    d.rectangle((8, 20, 64, 62), fill=(0x1C, 0x52, 0x78))
    d.polygon([(4, 22), (36, 2), (68, 22)], fill=(0x29, 0xAD, 0xC0))
    d.rectangle((18, 30, 28, 62), fill=PAL["navy"])
    d.rectangle((44, 30, 54, 62), fill=PAL["navy"])
    d.rectangle((30, 40, 42, 62), fill=PAL["shadow"])
    save(ruin, OUT / "environments" / "ruin.png")
    # Harbour crane.
    crane = canvas(96, 112)
    d = ImageDraw.Draw(crane)
    d.rectangle((18, 20, 28, 110), fill=PAL["stone"])
    d.rectangle((10, 104, 40, 112), fill=PAL["shadow"])
    d.polygon([(22, 20), (26, 0), (34, 20)], fill=PAL["stone"])
    d.rectangle((26, 8, 90, 14), fill=PAL["stone"])
    d.line((84, 14, 84, 56), fill=PAL["navy"], width=2)
    d.rectangle((76, 54, 92, 68), fill=PAL["sunset"])
    d.rectangle((30, 34, 46, 50), fill=PAL["ice"])
    save(crane, OUT / "environments" / "crane.png")
    # Distant penguin colony silhouette.
    colony = canvas(96, 48)
    d = ImageDraw.Draw(colony)
    for x, h in ((10, 22), (28, 30), (48, 24), (66, 32), (84, 20)):
        d.ellipse((x - 7, 46 - h, x + 7, 46), fill=PAL["shadow"])
        d.ellipse((x - 4, 44 - h, x + 4, 36 - h // 2), fill=PAL["belly"])
        d.polygon([(x + 2, 40 - h), (x + 10, 42 - h), (x + 2, 44 - h)], fill=PAL["beak_dark"])
    save(colony, OUT / "environments" / "penguin-colony.png")
    # Animated waterfall strip (4 frames).
    for i in range(4):
        wf = canvas(48, 96)
        d = ImageDraw.Draw(wf)
        d.rectangle((4, 0, 44, 96), fill=(0x29, 0xAD, 0xC0))
        for x in range(8, 44, 8):
            offset = (i * 7 + x * 3) % 24
            d.rectangle((x, offset, x + 3, min(95, offset + 18)), fill=PAL["ice"])
            d.rectangle((x + 3, (offset + 32) % 80, x + 5, min(95, (offset + 32) % 80 + 12)), fill=PAL["white"])
        save(wf, OUT / "environments" / f"waterfall-{i}.png")


def build_ui():
    heart = canvas(12, 12)
    d = ImageDraw.Draw(heart)
    d.polygon([(6, 10), (1, 6), (1, 3), (3, 1), (6, 2), (9, 1), (11, 3), (11, 6)], fill=PAL["scarf"])
    d.rectangle((3, 3, 4, 4), fill=PAL["scarf_hi"])
    save(heart, OUT / "ui" / "heart.png")
    empty = canvas(12, 12)
    d = ImageDraw.Draw(empty)
    d.polygon([(6, 10), (1, 6), (1, 3), (3, 1), (6, 2), (9, 1), (11, 3), (11, 6)], fill=PAL["shadow"])
    save(empty, OUT / "ui" / "heart-empty.png")
    gem = canvas(14, 14)
    d = ImageDraw.Draw(gem)
    d.polygon([(3, 2), (10, 1), (13, 5), (11, 11), (5, 13), (1, 8)], fill=PAL["teal"])
    d.polygon([(3, 2), (7, 5), (5, 13), (1, 8)], fill=PAL["purple"])
    d.polygon([(4, 3), (8, 3), (6, 6)], fill=PAL["white"])
    save(gem, OUT / "ui" / "gem.png")
    life = canvas(12, 12)
    d = ImageDraw.Draw(life)
    d.ellipse((2, 1, 10, 10), fill=PAL["navy"])
    d.ellipse((4, 4, 9, 10), fill=PAL["belly"])
    d.polygon([(8, 5), (12, 7), (8, 8)], fill=PAL["beak"])
    save(life, OUT / "ui" / "life.png")
    # Checkpoint lantern.
    cp = canvas(20, 42)
    d = ImageDraw.Draw(cp)
    d.rectangle((8, 8, 12, 40), fill=PAL["stone"])
    d.polygon([(2, 10), (10, 0), (18, 10)], fill=PAL["navy"])
    d.rectangle((4, 10, 16, 24), fill=PAL["ice"])
    d.rectangle((6, 12, 14, 22), fill=PAL["teal"])
    d.rectangle((4, 38, 16, 42), fill=PAL["shadow"])
    save(cp, OUT / "ui" / "checkpoint.png")
    # Icicle and spikes.
    ic = canvas(16, 32)
    d = ImageDraw.Draw(ic)
    d.polygon([(2, 0), (14, 0), (11, 14), (8, 31), (5, 14)], fill=PAL["ice"])
    d.polygon([(8, 31), (11, 14), (14, 0), (10, 0)], fill=PAL["white"])
    save(ic, OUT / "ui" / "icicle.png")
    sp = canvas(32, 16)
    d = ImageDraw.Draw(sp)
    for x in (2, 12, 22):
        d.polygon([(x, 16), (x + 5, 2), (x + 10, 16)], fill=PAL["feather"])
        d.polygon([(x + 5, 2), (x + 10, 16), (x + 7, 16)], fill=PAL["white"])
    save(sp, OUT / "ui" / "spikes.png")
    snowball = canvas(16, 16)
    d = ImageDraw.Draw(snowball)
    d.ellipse((1, 1, 14, 14), fill=PAL["white"])
    d.ellipse((4, 3, 9, 8), fill=PAL["ice"])
    save(snowball, OUT / "ui" / "snowball.png")
    shock = canvas(24, 12)
    d = ImageDraw.Draw(shock)
    d.polygon([(0, 12), (4, 2), (9, 8), (14, 0), (18, 8), (23, 3), (24, 12)], fill=PAL["ice"])
    save(shock, OUT / "ui" / "shockwave.png")
    # Title logo: icy custom lettering rendered as bitmap art.
    logo = canvas(300, 84)
    d = ImageDraw.Draw(logo)
    d.text((150, 8), "PEBBLE", fill=PAL["white"], anchor="ma", font_size=42, stroke_width=3, stroke_fill=PAL["navy"])
    d.text((150, 52), "THE PENGUIN", fill=PAL["ice"], anchor="ma", font_size=18, stroke_width=2,
           stroke_fill=PAL["shadow"])
    d.polygon([(40, 72), (260, 72), (246, 78), (62, 78)], fill=PAL["scarf"])
    save(logo, OUT / "ui" / "logo.png")


def gradient(size, top, bottom):
    img = canvas(*size)
    d = ImageDraw.Draw(img)
    for y in range(size[1]):
        t = y / max(1, size[1] - 1)
        c = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)) + (255,)
        d.line((0, y, size[0], y), fill=c)
    return img


def build_backgrounds():
    w, h = 850, 240
    sky = gradient((w, h), (0x72, 0xC9, 0xED), (0xF3, 0xFA, 0xFC))
    d = ImageDraw.Draw(sky)
    d.ellipse((650, 28, 710, 88), fill=(0xFF, 0xF3, 0xC4))
    save(sky, OUT / "backgrounds" / "sky.png")
    mountains = canvas(w, h)
    d = ImageDraw.Draw(mountains)
    d.polygon([(0, 170), (120, 50), (220, 160), (340, 30), (470, 170), (600, 60), (760, 170), (850, 90),
               (850, 240), (0, 240)], fill=(0x8F, 0xB9, 0xD0))
    d.polygon([(120, 50), (160, 96), (86, 96)], fill=PAL["white"])
    d.polygon([(340, 30), (386, 88), (296, 88)], fill=PAL["white"])
    d.polygon([(600, 60), (640, 100), (560, 100)], fill=PAL["white"])
    save(mountains, OUT / "backgrounds" / "mountains.png")
    glacier = canvas(w, h)
    d = ImageDraw.Draw(glacier)
    d.polygon([(0, 190), (90, 110), (170, 185), (280, 96), (400, 190), (520, 120), (650, 190), (760, 110),
               (850, 180), (850, 240), (0, 240)], fill=(0x5A, 0x97, 0xB8))
    d.polygon([(280, 96), (320, 130), (244, 130)], fill=PAL["ice"])
    save(glacier, OUT / "backgrounds" / "glacier.png")
    cliffs = canvas(w, h)
    d = ImageDraw.Draw(cliffs)
    d.polygon([(0, 200), (70, 150), (150, 205), (250, 130), (360, 205), (480, 150), (620, 205), (740, 140),
               (850, 200), (850, 240), (0, 240)], fill=(0x3E, 0x6C, 0x8C))
    save(cliffs, OUT / "backgrounds" / "cliffs.png")
    foreground = canvas(w, h)
    d = ImageDraw.Draw(foreground)
    d.rectangle((0, 220, 850, 240), fill=PAL["shadow"])
    for x in range(0, 850, 64):
        d.polygon([(x, 220), (x + 18, 196), (x + 36, 220)], fill=PAL["navy"])
    save(foreground, OUT / "backgrounds" / "foreground.png")
    # Title illustration: Pebble on a cliff above the glowing coast.
    title = sky.copy()
    d = ImageDraw.Draw(title)
    d.polygon([(0, 190), (424, 190), (424, 240), (0, 240)], fill=PAL["navy"])
    d.polygon([(0, 176), (150, 176), (120, 240), (0, 240)], fill=PAL["shadow"])
    pebble = draw_pebble("idle", 0)
    title.paste(upscale(pebble, 2), (60, 80), upscale(pebble, 2))
    save(title, OUT / "backgrounds" / "title.png")
    # Four original storyboard panels for the opening.
    panels = []
    p1 = sky.copy()
    d = ImageDraw.Draw(p1)
    d.polygon([(0, 190), (424, 170), (424, 240), (0, 240)], fill=PAL["ice"])
    for x in range(80, 380, 40):
        d.polygon([(x, 180), (x + 6, 158 - (x % 3) * 8), (x + 12, 180)], fill=PAL["teal"])
    peb = draw_pebble("idle", 0)
    p1.paste(upscale(peb, 2), (80, 82), upscale(peb, 2))
    panels.append(p1)
    p2 = sky.copy()
    d = ImageDraw.Draw(p2)
    d.ellipse((260, 90, 390, 190), fill=PAL["shadow"])
    d.polygon([(330, 90), (300, 40), (360, 40)], fill=PAL["stone"])
    d.polygon([(280, 120), (200, 110), (220, 150)], fill=PAL["navy"])
    for x in range(180, 260, 20):
        d.polygon([(x, 180), (x + 6, 160), (x + 12, 180)], fill=PAL["teal"])
    panels.append(p2)
    p3 = gradient((w, h), (0x28, 0x38, 0x4C), (0x53, 0x6A, 0x7B)).crop((0, 0, 424, 240))
    d = ImageDraw.Draw(p3)
    for x in range(40, 400, 60):
        d.rectangle((x, 90, x + 4, 190), fill=PAL["shadow"])
        d.rectangle((x, 90, x + 4, 110), fill=PAL["sunset"] if x % 120 == 0 else PAL["navy"])
    panels.append(p3)
    p4 = sky.copy()
    d = ImageDraw.Draw(p4)
    d.polygon([(0, 190), (424, 170), (424, 240), (0, 240)], fill=PAL["ice"])
    peb = draw_pebble("victory", 2)
    p4.paste(upscale(peb, 2), (150, 80), upscale(peb, 2))
    panels.append(p4)
    for i, panel in enumerate(panels):
        save(panel, OUT / "backgrounds" / f"intro-{i}.png")


def main():
    build_pebble()
    build_enemies()
    build_boss()
    build_environment()
    build_ui()
    build_backgrounds()
    print("Original assets generated under public/assets")


if __name__ == "__main__":
    main()
