import { Platform } from "react-native";
import { Asset } from "expo-asset";

export type Embeddings = Record<string, number[]>;

let cached: Embeddings | null = null;

const embeddingAsset = require("../assets/embeddings_0.bin");

export async function loadEmbeddings(): Promise<Embeddings> {
  if (cached) return cached;

  if (Platform.OS === "web") {
    const response = await fetch("/embeddings_0.bin");
    cached = await response.json();
  } else {
    const [asset] = await Asset.loadAsync(embeddingAsset);
    const response = await fetch(asset.localUri!);
    cached = await response.json();
  }

  return cached!;
}
