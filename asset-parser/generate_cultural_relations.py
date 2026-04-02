#!/usr/bin/env python3
"""Generate a cultural relation map from ConceptNet 5.7 for Spanish words."""

import csv
import gzip
import json
import shutil
import urllib.request
from collections import defaultdict
from pathlib import Path

CONCEPTNET_URL = "https://s3.amazonaws.com/conceptnet/downloads/2019/edges/conceptnet-assertions-5.7.0.csv.gz"
CONCEPTNET_GZ = "conceptnet-assertions-5.7.0.csv.gz"
OUTPUT_FILE = "cultural_relations.json"
EXPO_DIR = Path(__file__).resolve().parent.parent / "expo-app"
EXPO_ASSETS_DIR = EXPO_DIR / "assets"
EXPO_PUBLIC_DIR = EXPO_DIR / "public"

SPANISH_PREFIX = "/c/es/"


def download_conceptnet():
    """Download the ConceptNet CSV if not already present."""
    if Path(CONCEPTNET_GZ).exists():
        print(f"{CONCEPTNET_GZ} already exists, skipping download")
        return
    print(f"Downloading {CONCEPTNET_URL} ...")
    urllib.request.urlretrieve(CONCEPTNET_URL, CONCEPTNET_GZ)
    print(f"Downloaded {CONCEPTNET_GZ}")


ALLOWED_POS = {"n", "v"}


def extract_spanish_word(uri: str) -> str | None:
    """Extract a Spanish noun or verb from a ConceptNet URI like /c/es/palabra/n."""
    if not uri.startswith(SPANISH_PREFIX):
        return None
    parts = uri[len(SPANISH_PREFIX):].split("/")
    word = parts[0]
    if not word:
        return None
    # If a POS tag is present, only keep nouns and verbs
    if len(parts) >= 2 and parts[1] not in ALLOWED_POS:
        return None
    return word.replace("_", " ")


def build_relation_map() -> dict[str, list[str]]:
    """Read the ConceptNet CSV and build a bidirectional Spanish relation map."""
    relations: dict[str, set[str]] = defaultdict(set)
    count = 0

    print("Reading ConceptNet CSV (this may take a few minutes)...")
    with gzip.open(CONCEPTNET_GZ, "rt", encoding="utf-8") as f:
        reader = csv.reader(f, delimiter="\t")
        for row in reader:
            # ConceptNet CSV columns: assertion_uri, relation, start, end, json_data
            if len(row) < 4:
                continue
            start_uri, end_uri = row[2], row[3]

            start_word = extract_spanish_word(start_uri)
            end_word = extract_spanish_word(end_uri)

            if start_word and end_word and start_word != end_word:
                relations[start_word].add(end_word)
                relations[end_word].add(start_word)
                count += 1

            if count % 100_000 == 0 and count > 0:
                print(f"  Found {count} Spanish relations so far ({len(relations)} words)")

    print(f"Total: {count} Spanish relations across {len(relations)} words")

    return {word: sorted(related) for word, related in sorted(relations.items())}


def main():
    download_conceptnet()
    relation_map = build_relation_map()

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(relation_map, f, ensure_ascii=False)

    print(f"Wrote {OUTPUT_FILE}")

    # Copy to expo-app assets (native) and public (web)
    EXPO_PUBLIC_DIR.mkdir(exist_ok=True)
    for dest_dir in (EXPO_ASSETS_DIR, EXPO_PUBLIC_DIR):
        dest = dest_dir / OUTPUT_FILE
        shutil.copy2(OUTPUT_FILE, dest)
        print(f"Copied to {dest}")


if __name__ == "__main__":
    main()
