"""Check the public render set against the catalog. Run with Python and Pillow."""
import hashlib
import json
import re
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1]
images = root / "public/pack-images"
data = (root / "src/asset-packs.json").read_text(encoding="utf-8")
assert not re.search(r"[A-Za-z]:[\\/]|file://", data)
packs = json.loads(data)
index = json.loads((root / "src/asset-inventory.json").read_text(encoding="utf8"))
summary = json.loads((root / "src/asset-summary.json").read_text(encoding="utf8"))
assert index.keys() == summary.keys() == {p["slug"] for p in packs}
for slug, rows in index.items():
    assert rows and len(rows) == len({r[0] for r in rows}) == summary[slug]["count"], slug
    assert sorted({r[2] for r in rows}) == summary[slug]["types"]
    for row in rows:
        assert 3 <= len(row) <= 4 and all(isinstance(s, str) for s in row)
        assert not any(re.search(r"[A-Za-z]:[\\/]|file://|https?://|@", s) for s in row), slug
assert len(set(p["slug"] for p in packs)) == len(packs)
assert len({re.sub(r"\W", "", p["title"].casefold()) for p in packs}) == len(packs)
workshop = [p for p in packs if "workshopModels" in p]
assert len({tuple(sorted(p["workshopModels"])) for p in workshop}) == len(workshop)
expected = set()
city_views = {"minneapolis": 20, "neo-san-francisco": 22, "still-hours": 20, "americana": 12, "havana": 14}
assert city_views.keys() <= {p["slug"] for p in packs}
renders = {}
for pack in packs:
    slug = pack["slug"]
    assert re.fullmatch(r"[a-z0-9-]+", slug)
    assert pack["title"] and pack["description"] and pack["summary"] and len(pack["stats"]) >= 3
    assert bool(pack.get("latest")) == (pack.get("release") in ("New", "Updated"))
    assert pack["views"], slug
    for stat in pack["stats"]:
        if stat.endswith(" views"):
            assert stat == f'{len(pack["views"])} views', slug
        if stat.endswith(" models"):
            assert stat == f'{len(index[slug])} models', slug
    if "workshopModels" in pack:
        assert pack["workshopModels"] == [r[0] for r in index[slug]]
        assert len(set(pack["workshopModels"])) == len(pack["workshopModels"]) == 16
        assert len(pack["views"]) in (3, 4, 5) and pack["views"][-1].startswith("Mini golf")
        assert not pack["inventory"]
    elif pack["category"] == "Animation":
        assert slug == "ltw-motion" and pack["video"] == "demo.mp4"
        assert len(pack["views"]) == 5 and not pack["inventory"]
    elif slug in city_views:
        assert len(pack["views"]) == city_views[slug]
        assert pack["category"] == "Realistic 1K and 4K" and pack["materials"]
        assert not pack["inventory"]
    elif pack.get("materials"):
        assert not pack["inventory"]
    elif pack["category"] != "Animation":
        assert pack["inventory"] == (slug not in {"beach", "cinderworks"})
    assert all(pack["views"]) and len(set(pack["views"])) == len(pack["views"])
    base = images / slug
    if pack["inventory"]:
        expected.add(base / "inventory.webp")
    for i in range(len(pack["views"])):
        preview = base / (f"{i}-thumb.webp" if i else "cover.webp")
        render = base / f"{i}.webp"
        digest = hashlib.sha256(render.read_bytes()).digest()
        assert digest not in renders, (render, renders[digest])
        renders[digest] = render
        expected.update((render, preview))
        with Image.open(preview) as small, Image.open(render) as full:
            assert small.width <= 768 and full.width > small.width
            assert abs(full.height * small.width / full.width - small.height) <= 2, preview
movie = images / "ltw-motion/demo.mp4"
assert 0 < movie.stat().st_size < 25 * 1024 * 1024
with movie.open("rb") as stream:
    assert stream.read(8)[4:] == b"ftyp"
actual = {p for p in images.rglob("*") if p.is_file() and p != movie}
assert expected == actual, expected ^ actual
for path in expected:
    with Image.open(path) as image:
        assert image.format == "WEBP" and not image.is_animated, path
        assert not {"exif", "xmp"} & image.info.keys(), path
        image.load()
print(f"Verified {len(packs)} packs, {sum(map(len, index.values()))} entries, {len(expected)} WebP images and one MP4 demo.")
