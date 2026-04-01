import { Platform } from "react-native";
import { Asset } from "expo-asset";

export type Hypernyms = Record<string, string[]>;

let cached: Hypernyms | null = null;

export async function loadHypernyms(): Promise<Hypernyms> {
  if (cached) return cached;

  let uri: string;

  if (Platform.OS === "web") {
    uri = "/hypernyms.json";
  } else {
    const [asset] = await Asset.loadAsync(require("../assets/hypernyms.json"));
    uri = asset.localUri!;
  }

  const response = await fetch(uri);
  cached = (await response.json()) as Hypernyms;
  return cached;
}
