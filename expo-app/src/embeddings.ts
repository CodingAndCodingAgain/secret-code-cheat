import { Platform } from "react-native";
import { Asset } from "expo-asset";
import { File } from "expo-file-system";

export type Embeddings = Record<string, number[]>;

let cached: Embeddings | null = null;

const chunkAssets = [
  require("../assets/embeddings_0.ejson"),
  require("../assets/embeddings_1.ejson"),
];

async function loadChunk(index: number): Promise<Embeddings> {
  if (Platform.OS === "web") {
    const response = await fetch(`/embeddings_${index}.ejson`);
    return response.json();
  }
  const [asset] = await Asset.loadAsync(chunkAssets[index]);
  const file = new File(asset.localUri!);
  const content = await file.text();
  return JSON.parse(content);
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
