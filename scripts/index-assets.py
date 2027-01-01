"""Discover local inventories and rebuild the searchable, preview-only catalog."""
import argparse
import csv
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
SUMMARY = SRC / "asset-summary.json"
INDEX = SRC / "asset-inventory.json"
ASTRA = {
    "astra-city": "AstraCity", "astra-armor": "AstraArmor",
    "astra-air": "FlightPolish/Air/AstraAir", "astra-air-ii": "FlightPolish/Air2/AstraWing"
}
ALIASES = {"HeartlandKit": "americana", "NeoSanFranKit": "neo-san-francisco"}
MOTION = ["Alex", "Maya", "Mannequin"]


def compact(name):
    return re.sub("[^a-z0-9]", "", name.lower())


def discover(library, astra):
    for section in ("Realistic", "Liminal", "LowPoly"):
        for path in sorted((library / section).glob("*/AssetList.csv")):
            folder = path.parent.name
            if folder.startswith(("_", ".")) or re.search(r"_(before|old|v\d+_old|backup|update|transfer|fixes|personal|godot)", folder, re.I):
                continue
            yield ALIASES.get(folder, folder.removesuffix("Kit")), path
    # Use the replacement flight collections, never both revisions.
    for pattern in ("*/AssetList.csv", "FlightPolish/*/*/AssetList.csv"):
        for path in sorted(astra.glob(pattern)):
            folder = path.parent.relative_to(astra).as_posix()
            yield next((k for k, v in ASTRA.items() if v == folder), path.parent.name), path


def classify(name, group):
    if name.startswith(("SK_Chr_", "SK_Ani_")) or group in ("Characters", "Animals"):
        return "Characters & animals"
    if name.startswith(("VEH_", "SM_Veh_")):
        return "Vehicles"
    if name.startswith(("BLD_", "SM_Bld_", "SM_Env_", "TWR_", "HWY_", "SKY_")):
        return "Environments"
    words = re.sub(r"([a-z])([A-Z])", r"\1 \2", name + " " + group).replace("_", " ").lower()
    if re.search(r"\b(character|crowd|kids?|girl|boy|courier|postmaster|knight|wizard|goblin|pirate captain|cow|fox|wolf|bear|deer|dog|cat|dragons?|dinosaurs?|horses?|shark|tiger|rabbit|sheep|chicken|penguin|rider|robot)\b", words):
        return "Characters & animals"
    if re.search(r"\b(vehicles?|traffic|trucks?|vans?|cars?|sedan|taxi|buses|bus|trains?|tram|trolley|boats?|ferry|yacht|aircraft|plane|helicopter|bikes?|bicycle|scooter|tractor|airship|wagon|kayak|canoe|racecar|locomotive)\b", words):
        return "Vehicles"
    if re.search(r"\b(buildings?|houses?|trees?|plants?|grass|bush|rocks?|cliffs?|terrain|ground|walls?|roads?|paths?|stairs|modular|floors?|ceilings?|roofs?|rooftops?|doors?|windows?|bridges?|fences?|towers?|cottages?|barn|cabin|mill|bakery|castle|shopfronts?|river|waterfall|island|mountain|rooms?|landmarks?|tunnels?|streets?|docks?|platforms?)\b", words):
        return "Environments"
    return "Props"


def inventory(slug, path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.reader(stream)
        columns = [c.lower().strip() for c in next(reader)]
        if columns[0] not in ("model", "asset", "name"):
            raise ValueError(f"Unknown inventory format for {slug}")
        entries = []
        for row in reader:
            if not row:
                continue
            name = row[0].strip()
            group = row[1].strip() if columns[1] in ("group", "category", "folder", "type") else "Vehicles"
            kind = classify(name, group)
            if slug in ("signpost", "curbside", "lived-in"):
                kind = "Props"
            if slug == "rampart" and name.startswith("SM_"):
                kind = "Props"
            if (slug == "big-air" and group == "Monsters") or (slug == "ironwood" and name == "ServiceTug"):
                kind = "Vehicles"
            if slug == "paws-paths" and group == "Pets":
                kind = "Characters & animals"
            entry = [name, group, kind]
            if columns[2] in ("description", "what", "what_it_is") and row[2].strip():
                entry.append(" ".join(row[2].split()))
            entries.append(entry)
    return entries


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("library", type=Path)
    cli.add_argument("--astra", type=Path)
    cli.add_argument("--write", action="store_true", help="Refresh reviewed inventory data")
    args = cli.parse_args()
    astra = args.astra or args.library.with_name(args.library.name + "_Astra")
    packs = json.loads((SRC / "asset-packs.json").read_text(encoding="utf8"))
    previous = json.loads(SUMMARY.read_text(encoding="utf8")) if SUMMARY.exists() else {}
    lookup = {compact(p["slug"]): p["slug"] for p in packs}
    sources = {}
    for key, path in discover(args.library, astra):
        slug = lookup.get(compact(key))
        if not slug:
            print("New pack:", path.parent.name)
            continue
        if slug in sources:
            raise ValueError(f"Ambiguous inventory for {slug}")
        sources[slug] = path
    data, summary = {}, {}
    for pack in packs:
        slug = pack["slug"]
        if slug in sources:
            path = sources[slug]
            entries = inventory(slug, path)
            fingerprint = hashlib.sha256(path.read_bytes()).hexdigest()
        elif "workshopModels" in pack:
            entries = [[n, "Workshop", classify(n, "")] for n in pack["workshopModels"]]
            fingerprint = None
        elif slug == "ltw-motion":
            entries = [[n, "Characters", "Characters & animals"] for n in MOTION]
            fingerprint = None
        else:
            raise ValueError(f"No inventory for {slug}")
        if not entries or len({r[0] for r in entries}) != len(entries) or not all(r[0] for r in entries):
            raise ValueError(f"Empty or duplicate names in {slug}")
        data[slug] = entries
        summary[slug] = dict(count=len(entries), types=sorted({r[2] for r in entries}),
                             digest=fingerprint or hashlib.sha256(json.dumps(entries).encode()).hexdigest())
        if previous and previous.get(slug) != summary[slug]:
            print("Changed inventory:" if slug in previous else "New inventory:", slug, len(entries))
    for slug in previous.keys() - summary.keys():
        print("Removed inventory:", slug)
    print(f"{len(data)} packs, {sum(len(rows) for rows in data.values()):,} entries")
    if args.write:
        for file, content in [(SUMMARY, summary), (INDEX, data)]:
            lines = [json.dumps(key) + ":" + json.dumps(value, ensure_ascii=False, separators=(",", ":"))
                     for key, value in content.items()]
            file.write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf8", newline="\n")
    elif previous != summary:
        print("Review changes, then run the indexer with --write.")


if __name__ == "__main__":
    main()
