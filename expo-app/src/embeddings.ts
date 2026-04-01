import { Platform } from "react-native";
import { Asset } from "expo-asset";

export type Embeddings = Record<string, number[]>;

let cached: Embeddings | null = null;

const CHUNK_COUNT = 8;

// For native: require() on .bin returns an asset ID, not inlined content.
// Update this list if the number of chunks changes after regenerating.
const nativeChunkAssets = [
  require("../assets/embeddings_0.bin"),
  require("../assets/embeddings_1.bin"),
  require("../assets/embeddings_2.bin"),
  require("../assets/embeddings_3.bin"),
  require("../assets/embeddings_4.bin"),
  require("../assets/embeddings_5.bin"),
  require("../assets/embeddings_6.bin"),
  require("../assets/embeddings_7.bin"),
];

async function loadChunk(index: number): Promise<Embeddings> {
  if (Platform.OS === "web") {
    const response = await fetch(`/embeddings_${index}.bin`);
    return response.json();
  }
  const [asset] = await Asset.loadAsync(nativeChunkAssets[index]);
  const response = await fetch(asset.localUri!);
  return response.json();
}

export async function loadEmbeddings(): Promise<Embeddings> {
  if (cached) return cached;

  const merged: Embeddings = {};

  for (let i = 0; i < CHUNK_COUNT; i++) {
    const chunk = await loadChunk(i);
    Object.assign(merged, chunk);
  }

  cached = merged;
  return cached;
}
