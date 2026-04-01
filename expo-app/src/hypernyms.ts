export type Hypernyms = Record<string, string[]>;

let cached: Hypernyms | null = null;

export async function loadHypernyms(): Promise<Hypernyms> {
  if (cached) return cached;

  cached = require("../assets/hypernyms.json") as Hypernyms;
  return cached;
}
