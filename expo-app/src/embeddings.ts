export type Embeddings = Record<string, number[]>;

let cached: Embeddings | null = null;

export async function loadEmbeddings(): Promise<Embeddings> {
  if (cached) return cached;

  cached = require("../assets/embeddings.json") as Embeddings;
  return cached;
}
