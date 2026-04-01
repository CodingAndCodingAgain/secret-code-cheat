#!/usr/bin/env python3
"""Generate hypernyms for the top Spanish words using NLTK WordNet."""

import json
import shutil
from pathlib import Path

import nltk

nltk.download("wordnet", quiet=True)
nltk.download("omw-1.4", quiet=True)

from nltk.corpus import wordnet as wn

INPUT_FILE = "top_spanish_words.json"
OUTPUT_FILE = "hypernyms.json"
EXPO_ASSETS_DIR = Path(__file__).resolve().parent.parent / "expo-app" / "assets"


def get_hypernyms(word: str) -> list[str]:
    """Return unique Spanish hypernym lemmas for a word."""
    synsets = wn.synsets(word, lang="spa")
    hypernym_lemmas: set[str] = set()
    for synset in synsets:
        for hypernym in synset.hypernyms():
            for lemma in hypernym.lemmas("spa"):
                name = lemma.name().replace("_", " ")
                if name != word:
                    hypernym_lemmas.add(name)
    return sorted(hypernym_lemmas)


def main():
    with open(INPUT_FILE, "r", encoding="utf-8") as f:
        words_data = json.load(f)

    words = [entry["word"] for entry in words_data]
    print(f"Loaded {len(words)} words from {INPUT_FILE}")

    hypernyms: dict[str, list[str]] = {}
    found = 0
    for i, word in enumerate(words):
        result = get_hypernyms(word)
        if result:
            hypernyms[word] = result
            found += 1
        if (i + 1) % 5000 == 0:
            print(f"  Processed {i + 1}/{len(words)} words ({found} with hypernyms)")

    print(f"Found hypernyms for {found}/{len(words)} words")

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(hypernyms, f, ensure_ascii=False)

    print(f"Wrote {OUTPUT_FILE}")

    # Copy to expo-app assets
    dest = EXPO_ASSETS_DIR / OUTPUT_FILE
    shutil.copy2(OUTPUT_FILE, dest)
    print(f"Copied to {dest}")


if __name__ == "__main__":
    main()
