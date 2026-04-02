#!/usr/bin/env python3
"""Generate FastText embeddings for the top Spanish words.

Splits output into multiple JSON files, each under MAX_FILE_SIZE bytes.
Each chunk is a JSON object mapping words to their 300-dim embedding vectors.
"""

import json
import shutil
from pathlib import Path
import fasttext
import fasttext.util

INPUT_FILE = "top_spanish_words.json"
OUTPUT_PREFIX = "embeddings"
EXPO_DIR = Path(__file__).resolve().parent.parent / "expo-app"
EXPO_ASSETS_DIR = EXPO_DIR / "assets"
EXPO_PUBLIC_DIR = EXPO_DIR / "public"
MAX_FILE_SIZE = 40 * 1024 * 1024  # 40 MB


def write_chunk(chunk: dict, chunk_index: int) -> str:
    """Write a chunk to disk and return the filename."""
    filename = f"{OUTPUT_PREFIX}_{chunk_index}.ejson"
    with open(filename, "w", encoding="utf-8") as f:
        json.dump(chunk, f, ensure_ascii=False)
    return filename


def main():
    with open(INPUT_FILE, "r", encoding="utf-8") as f:
        words_data = json.load(f)

    words = [entry["word"] for entry in words_data]
    print(f"Loaded {len(words)} words from {INPUT_FILE}")

    # Download the Spanish FastText model (cc.es.300.bin) if not already present
    fasttext.util.download_model("es", if_exists="ignore")
    ft = fasttext.load_model("cc.es.300.bin")
    fasttext.util.reduce_model(ft, 150)
    print("Loaded FastText model (reduced to 150 dims)")

    # Build embeddings and split into chunks under MAX_FILE_SIZE
    chunk: dict[str, list[float]] = {}
    chunk_index = 0
    current_size = 2  # account for opening/closing braces "{}"
    filenames: list[str] = []

    for i, word in enumerate(words):
        vector = [round(v, 4) for v in ft.get_word_vector(word).tolist()]
        # Estimate the JSON size of this entry: "word": [0.1234, ...]
        entry_json = json.dumps({word: vector}, ensure_ascii=False)
        # Subtract the outer braces, add comma+space overhead
        entry_size = len(entry_json.encode("utf-8")) - 2 + 2

        if current_size + entry_size > MAX_FILE_SIZE and chunk:
            filename = write_chunk(chunk, chunk_index)
            filenames.append(filename)
            print(f"Wrote {filename} ({len(chunk)} words, ~{current_size / 1024 / 1024:.1f} MB)")
            chunk = {}
            chunk_index += 1
            current_size = 2

        chunk[word] = vector
        current_size += entry_size

        if (i + 1) % 10000 == 0:
            print(f"  Processed {i + 1}/{len(words)} words")

    # Write remaining words
    if chunk:
        filename = write_chunk(chunk, chunk_index)
        filenames.append(filename)
        print(f"Wrote {filename} ({len(chunk)} words, ~{current_size / 1024 / 1024:.1f} MB)")

    print(f"\nGenerated {len(filenames)} embedding files: {', '.join(filenames)}")

    # Copy all chunks to expo-app assets (native) and public (web)
    EXPO_PUBLIC_DIR.mkdir(exist_ok=True)
    for filename in filenames:
        for dest_dir in (EXPO_ASSETS_DIR, EXPO_PUBLIC_DIR):
            dest = dest_dir / filename
            shutil.copy2(filename, dest)
            print(f"Copied to {dest}")


if __name__ == "__main__":
    main()
