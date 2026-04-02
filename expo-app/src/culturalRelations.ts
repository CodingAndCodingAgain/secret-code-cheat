import { Platform } from "react-native";
import { Asset } from "expo-asset";
import { File } from "expo-file-system";

export type CulturalRelations = Record<string, string[]>;

let cached: CulturalRelations | null = null;

const culturalRelationsAsset = require("../assets/cultural_relations.ejson");

export async function loadCulturalRelations(): Promise<CulturalRelations> {
  if (cached) return cached;

  if (Platform.OS === "web") {
    const response = await fetch("/cultural_relations.ejson");
    cached = (await response.json()) as CulturalRelations;
  } else {
    const [asset] = await Asset.loadAsync(culturalRelationsAsset);
    const file = new File(asset.localUri!);
    const content = await file.text();
    cached = JSON.parse(content) as CulturalRelations;
  }

  return cached;
}
