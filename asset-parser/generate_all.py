#!/usr/bin/env python3
"""Run the full asset generation pipeline."""

import subprocess
import sys

STEPS = [
    ("Step 1/4: Downloading and filtering top words", "get_words.py"),
    ("Step 2/4: Generating embeddings", "generate_embeddings.py"),
    ("Step 3/4: Generating hypernyms", "generate_hypernyms.py"),
    ("Step 4/4: Generating cultural relations", "generate_cultural_relations.py"),
]


def main():
    for label, script in STEPS:
        print(f"\n=== {label} ===")
        result = subprocess.run([sys.executable, script])
        if result.returncode != 0:
            print(f"FAILED: {script} exited with code {result.returncode}")
            sys.exit(result.returncode)

    print("\n=== Done! All assets generated and copied to expo-app/assets/ ===")


if __name__ == "__main__":
    main()
