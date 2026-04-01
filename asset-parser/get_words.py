#!/usr/bin/env python3
"""Download the Spanish word list from OpenSLR and produce a JSON of the most-used words."""

import json
import io
import tarfile
import urllib.request

SOURCE_URL = "https://openslr.trmal.net/resources/21/es_wordlist.json.tgz"
OUTPUT_FILE = "top_spanish_words.json"
TOP_N = 300_000


def download_and_extract() -> dict[str, int]:
    """Download the .tgz archive and return the parsed word-frequency dict."""
    print(f"Downloading {SOURCE_URL} ...")
    response = urllib.request.urlopen(SOURCE_URL)
    data = response.read()

    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
        # The archive contains a single file: es_wordlist.json
        member = next(m for m in tar.getmembers() if m.name.endswith(".json"))
        f = tar.extractfile(member)
        return json.load(f)


def filter_words(wordlist: dict[str, int], top_n: int) -> list[dict]:
    """Return the top_n most frequent words, excluding non-alphabetic tokens."""
    filtered = {word: count for word, count in wordlist.items() if word.isalpha() and word.islower()}
    sorted_words = sorted(filtered.items(), key=lambda x: x[1], reverse=True)
    return [{"word": word, "frequency": freq} for word, freq in sorted_words[:top_n]]


def main():
    wordlist = download_and_extract()
    print(f"Loaded {len(wordlist):,} entries from source.")

    top_words = filter_words(wordlist, TOP_N)
    print(f"Selected top {len(top_words)} Spanish words.")

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(top_words, f, ensure_ascii=False, indent=2)

    print(f"Wrote {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
