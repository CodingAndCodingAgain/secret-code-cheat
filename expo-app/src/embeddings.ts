export type Embeddings = Record<string, number[]>;

let cached: Embeddings | null = null;

// Import all embedding chunks statically so Metro can bundle them.
// Update this list if the number of chunks changes after regenerating.
const chunks: Embeddings[] = [
  require("../assets/embeddings_0.json"),
  require("../assets/embeddings_1.json"),
  require("../assets/embeddings_2.json"),
];

export async function loadEmbeddings(): Promise<Embeddings> {
  if (cached) return cached;

  const merged: Embeddings = {};
  for (const chunk of chunks) {
    Object.assign(merged, chunk);
  }
  cached = merged;
  return cached;
}
