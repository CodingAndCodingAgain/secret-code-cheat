# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Monorepo with two independent subprojects:

- **expo-app/** — React Native app built with Expo. Displays/uses the most common Spanish words.
- **asset-parser/** — Python script that downloads the Spanish word list from OpenSLR (`https://openslr.trmal.net/resources/21/es_wordlist.json.tgz`), processes it, and outputs a JSON file of the most-used Spanish words.

## Build & Run Commands

### asset-parser (Python)

```bash
cd asset-parser
python -m venv venv && source venv/bin/activate  # first time
pip install -r requirements.txt                   # first time
python main.py                                    # download + generate word list JSON
```

### expo-app (Expo / React Native)

```bash
cd expo-app
npm install            # install dependencies
npx expo start         # start dev server
npx expo start --ios   # run on iOS simulator
npx expo start --android  # run on Android emulator
```

## Architecture

The data pipeline flows in one direction: **asset-parser** produces a JSON artifact of top Spanish words, which **expo-app** consumes. The two projects have no shared dependencies or build system — they are developed and run independently.
