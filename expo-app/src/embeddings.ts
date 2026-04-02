import { Platform } from "react-native";
import { Asset } from "expo-asset";

export type Embeddings = Record<string, number[]>;

let cached: Embeddings | null = null;

const chunkAssets = [
  require("../assets/embeddings_0.bin"),
  require("../assets/embeddings_1.bin"),
];

async function loadChunk(index: number): Promise<Embeddings> {
  if (Platform.OS === "web") {
    const response = await fetch(`/embeddings_${index}.bin`);
    return response.json();
  }
  const [asset] = await Asset.loadAsync(chunkAssets[index]);
  const response = await fetch(asset.localUri!);
  return response.json();
}

export async function loadEmbeddings(): Promise<Embeddings> {
  if (cached) return cached;

  const merged: Embeddings = {};
  for (let i = 0; i < chunkAssets.length; i++) {
    Object.assign(merged, await loadChunk(i));
  }

  cached = merged;
  return cached;
}
