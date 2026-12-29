"""Check the public render set against the catalog. Run with Python and Pillow."""
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1]
images = root / "public/pack-images"
data = (root / "src/asset-packs.json").read_text(encoding="utf-8")
assert not re.search(r"[A-Za-z]:[\\/]|file://", data)
packs = json.loads(data)
assert Counter(p["category"] for p in packs) == {
    "City and town": 22, "Transport and industry": 16, "Leisure and outdoors": 35,
    "Adventure worlds": 42, "Realistic 1K and 4K": 21, "Animation": 1,
}
assert sum(p.get("latest", False) for p in packs) == 18
assert len(set(p["slug"] for p in packs)) == len(packs)
assert len({re.sub(r"\W", "", p["title"].casefold()) for p in packs}) == len(packs)
workshop = [p for p in packs if "workshopModels" in p]
assert len(workshop) == 74
assert len({tuple(sorted(p["workshopModels"])) for p in workshop}) == len(workshop)
expected = set()
city_views = {"minneapolis": 20, "neo-san-francisco": 22, "still-hours": 10, "americana": 12, "havana": 14}
assert city_views.keys() <= {p["slug"] for p in packs}
renders = {}
for pack in packs:
    slug = pack["slug"]
    assert re.fullmatch(r"[a-z0-9-]+", slug)
    assert pack["title"] and pack["description"] and pack["summary"] and len(pack["stats"]) >= 3
    if "workshopModels" in pack:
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
    elif pack.get("latest"):
        assert pack["category"] == "Realistic 1K and 4K" and pack["materials"]
        assert len(pack["views"]) in (6, 12) and not pack["inventory"]
    else:
        assert len(pack["views"]) == {"beach": 5, "retro-future": 12}.get(slug, 6)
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
print(f"Verified {len(packs)} packs, {len(expected)} WebP images and one MP4 demo.")
