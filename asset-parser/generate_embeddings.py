#!/usr/bin/env python3
"""Generate 150-dimensional FastText embeddings for the top Spanish words."""

import json
import shutil
from pathlib import Path
import fasttext
import fasttext.util

INPUT_FILE = "top_spanish_words.json"
OUTPUT_FILE = "embeddings.json"
EXPO_ASSETS_DIR = Path(__file__).resolve().parent.parent / "expo-app" / "assets"
TARGET_DIM = 150


def main():
    with open(INPUT_FILE, "r", encoding="utf-8") as f:
        words_data = json.load(f)

    words = [entry["word"] for entry in words_data]
    print(f"Loaded {len(words)} words from {INPUT_FILE}")

    # Download the Spanish FastText model (cc.es.300.bin) if not already present
    fasttext.util.download_model("es", if_exists="ignore")
    ft = fasttext.load_model("cc.es.300.bin")
    print("Loaded FastText model (300 dims)")

    # Reduce model dimensions in-place
    fasttext.util.reduce_model(ft, TARGET_DIM)
    print(f"Reduced model to {TARGET_DIM} dimensions")

    embeddings = {
        word: [round(v, 4) for v in ft.get_word_vector(word).tolist()]
        for word in words
    }

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(embeddings, f, ensure_ascii=False)

    print(f"Wrote {OUTPUT_FILE}")

    # Copy to expo-app assets
    dest = EXPO_ASSETS_DIR / OUTPUT_FILE
    shutil.copy2(OUTPUT_FILE, dest)
    print(f"Copied to {dest}")


if __name__ == "__main__":
    main()
