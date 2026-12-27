"""Check the public render set against the catalog. Run with Python and Pillow."""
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
    "City and town": 14, "Transport and industry": 8, "Leisure and outdoors": 10,
    "Adventure worlds": 9, "Realistic 1K and 4K": 2,
}
assert len(set(p["slug"] for p in packs)) == len(packs)
expected = set()
for pack in packs:
    slug = pack["slug"]
    assert re.fullmatch(r"[a-z0-9-]+", slug)
    assert pack["title"] and pack["description"] and pack["summary"] and len(pack["stats"]) >= 3
    assert len(pack["views"]) == (5 if slug == "beach" else 6)
    assert all(pack["views"]) and len(set(pack["views"])) == len(pack["views"])
    assert pack["inventory"] == (slug not in {"beach", "cinderworks"})
    base = images / slug
    if pack["inventory"]:
        expected.add(base / "inventory.webp")
    for i in range(len(pack["views"])):
        preview = base / (f"{i}-thumb.webp" if i else "cover.webp")
        render = base / f"{i}.webp"
        expected.update((render, preview))
        with Image.open(preview) as small, Image.open(render) as full:
            assert small.width <= 768 and full.width > small.width
            assert abs(full.height * small.width / full.width - small.height) <= 2, preview
actual = {p for p in images.rglob("*") if p.is_file()}
assert expected == actual, expected ^ actual
for path in expected:
    with Image.open(path) as image:
        assert image.format == "WEBP" and not image.is_animated, path
        image.load()
print(f"Verified {len(packs)} packs and {len(expected)} WebP images.")
