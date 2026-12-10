"""Makes the web copies under site/works/ from the originals in D:/06_GPT_생성물 (3D characters and sprite animations).
Run: python tools/build-works.py   (needs Pillow and numpy; only on the PC that holds the originals)"""
import io
import json
import struct
from pathlib import Path
import numpy as np
from PIL import Image

SRC = Path("D:/06_GPT_생성물")
OUT = Path(__file__).resolve().parent.parent / "site" / "works"
A, B = "3D/2026-12-09_ToS풍직업7", "3D/2026-12-09_ToS풍_직업12"
# slug: (folder, cell in the front-view montage, 10 per row)
MODELS = {
    "knight": (f"{B}/01_knight_M", 8), "berserker": (f"{B}/03_berserker_M", 10), "wizard": (f"{B}/05_wizard_F", 12),
    "necromancer": (f"{B}/06_necromancer_M", 13), "druid": (f"{B}/07_druid_F", 14), "bard": (f"{B}/09_bard_M", 16),
    "oracle": (f"{B}/12_oracle_F", 19), "assassin": (f"{A}/11_assassin_F", 4), "archer": (f"{A}/17_archer_F", 6),
    "samurai": (f"{A}/18_samurai_M", 7),
}
BLOOD = "혈검소녀/세트_256"
# slug: (sheet, preview gif that holds the cell size and frame times, plays once)
SPRITES = {
    "graverobber-walk": ("도굴꾼/walk_2026-11-27/결과/도굴꾼_walk_sheet.png", "도굴꾼/walk_2026-11-27/결과/도굴꾼_walk_preview.gif", False),
    "graverobber-attack": ("도굴꾼/attack_2026-11-27/결과/도굴꾼_attack_sheet.png", "도굴꾼/attack_2026-11-27/결과/도굴꾼_attack_preview.gif", True),
    "mio-run": ("미오/run_2026-11-23/결과/mio_run_sheet.png", "미오/run_2026-11-23/결과/mio_run_preview.gif", False),
    "troll-idle": ("동굴괴물/idle_v2_2026-10-28/결과/cave_idle_sheet.png", "동굴괴물/idle_v2_2026-10-28/결과/cave_idle_preview.gif", False),
    "knight-idle": ("기사_테스트/대기_2026-10-16/결과/knight_idle_sheet.png", "기사_테스트/대기_2026-10-16/결과/knight_idle_preview.gif", False),
    **{f"blood-{n.replace('_', '-')}": (f"{BLOOD}/{n}/{n}_sheet.png", f"{BLOOD}/{n}/{n}_x1.gif", once) for n, once in
       (("idle", False), ("run", False), ("attack", True), ("hammer_transform", True), ("hammer_attack", True))},
}


def shrink_glb(data):
    """Same picture, smaller file (about 5 MB -> 1 MB): WebP texture, 16-bit positions and UVs (steps far below a pixel),
    no normals (the unlit material never reads them)."""
    n = struct.unpack("<I", data[12:16])[0]
    doc, blob = json.loads(data[20:20 + n]), data[28 + n:]
    (mesh,), (node,), (material,), (image,) = doc["meshes"], doc["nodes"], doc["materials"], doc["images"]
    (prim,) = mesh["primitives"]
    assert material.get("alphaMode", "OPAQUE") == "OPAQUE" and "KHR_materials_unlit" in material["extensions"]
    assert "skins" not in doc and "animations" not in doc and len(doc["textures"]) == 1

    def view(i):
        v = doc["bufferViews"][i]
        return blob[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]]

    def read(i, dtype, width):
        a = doc["accessors"][i]
        return np.frombuffer(view(a["bufferView"]), dtype, a["count"] * width, a.get("byteOffset", 0)).reshape(-1, width)

    pos = read(prim["attributes"]["POSITION"], "<f4", 3).astype(float)
    uv = read(prim["attributes"]["TEXCOORD_0"], "<f4", 2).astype(float)
    assert doc["accessors"][prim["indices"]]["componentType"] == 5123 and uv.min() >= 0 and uv.max() <= 1
    low, scale = pos.min(0), float(np.ptp(pos, 0).max())
    pos = np.round((pos - low) / scale * 65535).astype("<u2")
    tex = io.BytesIO()
    Image.open(io.BytesIO(view(image["bufferView"]))).convert("RGB").save(tex, "WEBP", quality=93, method=6)
    parts = [
        (np.pad(pos, ((0, 0), (0, 1))).tobytes(), {"target": 34962, "byteStride": 8}),
        (np.round(uv * 65535).astype("<u2").tobytes(), {"target": 34962, "byteStride": 4}),
        (read(prim["indices"], "<u2", 1).tobytes(), {"target": 34963}),
        (tex.getvalue(), {}),
    ]
    out, views = bytearray(), []
    for part, extra in parts:
        views.append({"buffer": 0, "byteOffset": len(out), "byteLength": len(part), **extra})
        out += part + bytes(-len(part) % 4)
    u16 = {"componentType": 5123, "normalized": True}
    doc["accessors"] = [
        {"bufferView": 0, "count": len(pos), "type": "VEC3", "min": [int(x) for x in pos.min(0)], "max": [int(x) for x in pos.max(0)], **u16},
        {"bufferView": 1, "count": len(uv), "type": "VEC2", **u16},
        {"bufferView": 2, "count": doc["accessors"][prim["indices"]]["count"], "type": "SCALAR", "componentType": 5123},
    ]
    prim["attributes"], prim["indices"] = {"POSITION": 0, "TEXCOORD_0": 1}, 2
    # a child node turns the 0..1 positions back into the original size and place
    doc["nodes"] = [{**{k: v for k, v in node.items() if k != "mesh"}, "children": [1]},
                    {"mesh": 0, "translation": low.tolist(), "scale": [scale] * 3}]
    doc["images"] = [{"bufferView": 3, "mimeType": "image/webp"}]
    texture = doc["textures"][0]
    texture["extensions"] = {"EXT_texture_webp": {"source": texture.pop("source")}}
    needed = ["KHR_mesh_quantization", "EXT_texture_webp"]
    doc["extensionsUsed"] = doc["extensionsUsed"] + needed
    doc["extensionsRequired"] = needed
    doc["bufferViews"], doc["buffers"] = views, [{"byteLength": len(out)}]
    head = json.dumps(doc, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    return (struct.pack("<4sII", b"glTF", 2, 28 + len(head) + len(out)) + struct.pack("<I4s", len(head), b"JSON") + head
            + struct.pack("<I4s", len(out), b"BIN\0") + bytes(out))


montage = Image.open(SRC / A / "검토/모음_20종_A정면.png").convert("RGB")
for slug, (folder, cell) in MODELS.items():
    glb, = (SRC / folder).rglob("*A_handpainted.glb")
    (OUT / "models" / f"{slug}.glb").write_bytes(shrink_glb(glb.read_bytes()))
    x, y = cell % 10 * 280, cell // 10 * 320
    montage.crop((x + 65, y + 6, x + 215, y + 156)).save(OUT / "models" / f"{slug}.webp", quality=88)

for slug, (sheet, gif, once) in SPRITES.items():
    sheet, gif = Image.open(SRC / "스프라이트" / sheet).convert("RGBA"), Image.open(SRC / "스프라이트" / gif)
    (w, h), cols, times, frames = gif.size, sheet.width // gif.width, [], []
    assert sheet.width % w == 0 and sheet.height % h == 0, slug
    for i in range(gif.n_frames):
        gif.seek(i)
        times.append(gif.info["duration"])
        frames.append(sheet.crop((i % cols * w, i // cols * h, i % cols * w + w, i // cols * h + h)))
    if once:
        times[-1] += 500  # a short rest before a one-shot move repeats
    frames[0].save(OUT / "sprites" / f"{slug}.webp", save_all=True, append_images=frames[1:], duration=times, loop=0,
                   lossless=slug.startswith("blood"), quality=85, method=6)
print("works ok")
