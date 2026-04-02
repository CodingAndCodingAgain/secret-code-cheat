#!/usr/bin/env python3
"""Download the Spanish word list from OpenSLR, filter to nouns only using NLTK WordNet, and produce a JSON of the most-used words."""

import json
import io
import tarfile
import urllib.request

import nltk
from nltk.corpus import wordnet as wn

SOURCE_URL = "https://openslr.trmal.net/resources/21/es_wordlist.json.tgz"
OUTPUT_FILE = "top_spanish_words.json"
TOP_N = 20_000


def ensure_nltk_data():
    """Download required NLTK data if not already present."""
    for resource in ["wordnet", "omw-1.4"]:
        nltk.download(resource, quiet=True)


def build_spanish_noun_set() -> set[str]:
    """Return the set of Spanish lemmas that appear as nouns in WordNet."""
    nouns = set()
    for synset in wn.all_synsets(pos=wn.NOUN):
        for lemma in synset.lemmas(lang="spa"):
            word = lemma.name().lower().replace("_", " ")
            # Only keep single-word lemmas
            if " " not in word:
                nouns.add(word)
    return nouns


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


def filter_words(wordlist: dict[str, int], spanish_nouns: set[str], top_n: int) -> list[dict]:
    """Return the top_n most frequent words that are nouns in Spanish WordNet."""
    filtered = {
        word: count
        for word, count in wordlist.items()
        if word.isalpha() and word.islower() and word in spanish_nouns
    }
    sorted_words = sorted(filtered.items(), key=lambda x: x[1], reverse=True)
    return [{"word": word, "frequency": freq} for word, freq in sorted_words[:top_n]]


def main():
    ensure_nltk_data()

    print("Building Spanish noun set from WordNet...")
    spanish_nouns = build_spanish_noun_set()
    print(f"Found {len(spanish_nouns):,} Spanish nouns in WordNet.")

    wordlist = download_and_extract()
    print(f"Loaded {len(wordlist):,} entries from source.")

    top_words = filter_words(wordlist, spanish_nouns, TOP_N)
    print(f"Selected top {len(top_words)} Spanish nouns.")

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(top_words, f, ensure_ascii=False, indent=2)

    print(f"Wrote {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
