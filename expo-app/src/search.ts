import type { CulturalRelations } from "./culturalRelations";
import type { Embeddings } from "./embeddings";
import type { Hypernyms } from "./hypernyms";

function dotProduct(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

function magnitude(v: number[]): number {
  return Math.sqrt(dotProduct(v, v));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const denom = magnitude(a) * magnitude(b);
  if (denom === 0) return 0;
  return dotProduct(a, b) / denom;
}

/**
 * Group words whose embeddings have cosine similarity >= threshold.
 * Uses single-linkage agglomerative clustering.
 */
export function groupWords(
  words: string[],
  embeddings: Embeddings,
  threshold = 0.5
): string[][] {
  const groups: string[][] = [];

  for (const word of words) {
    if (!embeddings[word]) continue;

    let merged = false;
    for (const group of groups) {
      const isSimilarToAny = group.some(
        (member) =>
          cosineSimilarity(embeddings[word], embeddings[member]) >= threshold
      );
      if (isSimilarToAny) {
        group.push(word);
        merged = true;
        break;
      }
    }

    if (!merged) {
      groups.push([word]);
    }
  }

  return groups;
}

/**
 * Score a candidate word by summing its cosine similarity to every word in the group.
 */
function totalSimilarityToGroup(
  candidate: string,
  group: string[],
  embeddings: Embeddings
): number {
  let total = 0;
  for (const member of group) {
    total += cosineSimilarity(embeddings[candidate], embeddings[member]);
  }
  return total;
}

export interface HypernymMatch {
  hypernym: string;
  words: string[];
}

/**
 * Find hypernyms shared by two or more of the given words.
 * Returns matches sorted by number of words sharing that hypernym (descending).
 */
export function findSharedHypernyms(
  words: string[],
  hypernyms: Hypernyms
): HypernymMatch[] {
  const hypernymToWords = new Map<string, string[]>();

  for (const word of words) {
    const wordHypernyms = hypernyms[word];
    if (!wordHypernyms) continue;
    for (const h of wordHypernyms) {
      const existing = hypernymToWords.get(h);
      if (existing) {
        existing.push(word);
      } else {
        hypernymToWords.set(h, [word]);
      }
    }
  }

  const shared: HypernymMatch[] = [];
  for (const [hypernym, matchedWords] of hypernymToWords) {
    if (matchedWords.length >= 2) {
      shared.push({ hypernym, words: matchedWords });
    }
  }

  shared.sort((a, b) => b.words.length - a.words.length);
  return shared;
}

export interface CulturalMatch {
  wordA: string;
  wordB: string;
  path: string[];
  level: number;
}

/**
 * Find the shortest relation path (up to 6 levels) between two words using BFS.
 * Level 1: A -> B (direct)
 * Level 2: A -> X -> B (one intermediate)
 * Level 3: A -> X -> Y -> B (two intermediates)
 * Level 4–6: longer chains through the relation graph
 */
function findRelationPath(
  from: string,
  to: string,
  culturalRelations: CulturalRelations,
  maxDepth: number = 6
): string[] | null {
  if (from === to) return null;

  // BFS using index-based queue to avoid costly Array.shift()
  const parents = new Map<string, string | null>();
  parents.set(from, null);

  let head = 0;
  const queue: { word: string; depth: number }[] = [{ word: from, depth: 0 }];

  while (head < queue.length) {
    const { word: current, depth } = queue[head++];

    if (depth >= maxDepth) continue;

    const neighbors = culturalRelations[current];
    if (!neighbors) continue;

    for (const neighbor of neighbors) {
      if (parents.has(neighbor)) continue;
      parents.set(neighbor, current);

      if (neighbor === to) {
        // Reconstruct path
        const path: string[] = [];
        let node: string | null = to;
        while (node !== null) {
          path.push(node);
          node = parents.get(node) ?? null;
        }
        return path.reverse();
      }

      queue.push({ word: neighbor, depth: depth + 1 });
    }
  }

  return null;
}

/**
 * Find cultural relation paths between all pairs of input words up to 3 levels deep.
 * Returns matches sorted by level (shortest paths first), then alphabetically.
 */
export function findSharedCulturalRelations(
  words: string[],
  culturalRelations: CulturalRelations
): CulturalMatch[] {
  const matches: CulturalMatch[] = [];

  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const path = findRelationPath(words[i], words[j], culturalRelations);
      if (path) {
        matches.push({
          wordA: words[i],
          wordB: words[j],
          path,
          level: path.length - 1,
        });
      }
    }
  }

  matches.sort((a, b) => a.level - b.level);
  return matches;
}

const RESULT_POOL_SIZE = 200;

export interface GroupResult {
  words: string[];
  allRelated: string[];
}

/**
 * For each group, find the top 200 words from the full vocabulary that are
 * most similar to all the words in the group (excluding group members).
 */
export function findRelatedWords(
  groups: string[][],
  embeddings: Embeddings
): GroupResult[] {
  const allWords = Object.keys(embeddings);

  return groups.map((group) => {
    const excluded = new Set(group);

    const scored: { word: string; score: number }[] = [];
    for (const word of allWords) {
      if (excluded.has(word)) continue;
      scored.push({
        word,
        score: totalSimilarityToGroup(word, group, embeddings),
      });
    }

    scored.sort((a, b) => b.score - a.score);
    const allRelated = scored.slice(0, RESULT_POOL_SIZE).map((s) => s.word);

    return { words: group, allRelated };
  });
}
