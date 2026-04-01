import { Platform } from "react-native";
import { Asset } from "expo-asset";

export type CulturalRelations = Record<string, string[]>;

let cached: CulturalRelations | null = null;

export async function loadCulturalRelations(): Promise<CulturalRelations> {
  if (cached) return cached;

  let uri: string;

  if (Platform.OS === "web") {
    uri = "/cultural_relations.json";
  } else {
    const [asset] = await Asset.loadAsync(
      require("../assets/cultural_relations.json")
    );
    uri = asset.localUri!;
  }

  const response = await fetch(uri);
  cached = (await response.json()) as CulturalRelations;
  return cached;
}
