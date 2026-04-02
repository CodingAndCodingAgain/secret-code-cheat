import { Platform } from "react-native";
import { Asset } from "expo-asset";
import { File } from "expo-file-system";

export type Hypernyms = Record<string, string[]>;

let cached: Hypernyms | null = null;

const hypernymsAsset = require("../assets/hypernyms.ejson");

export async function loadHypernyms(): Promise<Hypernyms> {
  if (cached) return cached;

  if (Platform.OS === "web") {
    const response = await fetch("/hypernyms.ejson");
    cached = (await response.json()) as Hypernyms;
  } else {
    const [asset] = await Asset.loadAsync(hypernymsAsset);
    const file = new File(asset.localUri!);
    const content = await file.text();
    cached = JSON.parse(content) as Hypernyms;
  }

  return cached;
}
