import { StatusBar } from "expo-status-bar";
import { useState, useRef, useCallback, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Animated,
  type ViewStyle,
  type StyleProp,
} from "react-native";

function HoverButton({
  onPress,
  style,
  disabled,
  children,
}: {
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const brightness = useMemo(() => new Animated.Value(0), []);

  const handleHoverIn = useCallback(() => {
    Animated.timing(brightness, { toValue: 1, duration: 150, useNativeDriver: false }).start();
  }, [brightness]);

  const handleHoverOut = useCallback(() => {
    Animated.timing(brightness, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  }, [brightness]);

  const handlePressIn = useCallback(() => {
    Animated.timing(brightness, { toValue: 0.6, duration: 80, useNativeDriver: false }).start();
  }, [brightness]);

  const handlePressOut = useCallback(() => {
    Animated.timing(brightness, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  }, [brightness]);

  const overlayOpacity = brightness.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.15],
  });

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={handleHoverIn}
      onHoverOut={handleHoverOut}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      style={{ alignSelf: "stretch" }}
    >
      <View style={[style, { flex: 1, overflow: "hidden" }]}>
        {children}
        <Animated.View
          pointerEvents="none"
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: "#fff",
            opacity: overlayOpacity,
          }}
        />
      </View>
    </Pressable>
  );
}
import {
  loadCulturalRelations,
  type CulturalRelations,
} from "./src/culturalRelations";
import { loadEmbeddings, type Embeddings } from "./src/embeddings";
import { loadHypernyms, type Hypernyms } from "./src/hypernyms";
import {
  groupWords,
  findRelatedWords,
  findSharedHypernyms,
  findSharedCulturalRelations,
  type GroupResult,
  type HypernymMatch,
  type CulturalMatch,
} from "./src/search";

export default function App() {
  const [input, setInput] = useState("");
  const [words, setWords] = useState<string[]>([]);
  const [hypernymMatches, setHypernymMatches] = useState<HypernymMatch[]>([]);
  const [culturalMatches, setCulturalMatches] = useState<CulturalMatch[]>([]);
  const [results, setResults] = useState<GroupResult[]>([]);
  const [visibleCounts, setVisibleCounts] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const embeddingsRef = useRef<Embeddings | null>(null);
  const hypernymsRef = useRef<Hypernyms | null>(null);
  const culturalRelationsRef = useRef<CulturalRelations | null>(null);

  const handleAdd = useCallback(() => {
    const word = input.trim().toLowerCase();
    if (word.length === 0) return;
    if (words.includes(word)) {
      setInput("");
      return;
    }
    setWords((prev) => [...prev, word]);
    setInput("");
  }, [input, words]);

  const handleRemove = useCallback((word: string) => {
    setWords((prev) => prev.filter((w) => w !== word));
  }, []);

  const handleSearch = useCallback(async () => {
    setError(null);
    setHypernymMatches([]);
    setCulturalMatches([]);
    setResults([]);
    setLoading(true);

    try {
      if (!embeddingsRef.current) {
        embeddingsRef.current = await loadEmbeddings();
      }
      if (!hypernymsRef.current) {
        hypernymsRef.current = await loadHypernyms();
      }
      if (!culturalRelationsRef.current) {
        culturalRelationsRef.current = await loadCulturalRelations();
      }

      const embeddings = embeddingsRef.current;
      const hypernyms = hypernymsRef.current;
      const culturalRelations = culturalRelationsRef.current;

      if (words.length === 0) {
        setError("Añade al menos una palabra.");
        setLoading(false);
        return;
      }

      const missing = words.filter((w) => !embeddings[w]);
      if (missing.length > 0) {
        setError(`Palabras no encontradas: ${missing.join(", ")}`);
        setLoading(false);
        return;
      }

      const sharedHypernyms = findSharedHypernyms(words, hypernyms);
      setHypernymMatches(sharedHypernyms);

      const sharedCultural = findSharedCulturalRelations(words, culturalRelations);
      setCulturalMatches(sharedCultural);

      const groups = groupWords(words, embeddings);
      const groupResults = findRelatedWords(groups, embeddings);
      setResults(groupResults);
      setVisibleCounts(groupResults.map(() => 5));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ha ocurrido un error");
    } finally {
      setLoading(false);
    }
  }, [words]);

  const handleNotConvinced = useCallback((groupIndex: number) => {
    setVisibleCounts((prev) => {
      const next = [...prev];
      next[groupIndex] = Math.min(next[groupIndex] + 5, results[groupIndex].allRelated.length);
      return next;
    });
  }, [results]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.headerStripe} />
      <View style={styles.titleContainer}>
        <Text style={styles.titleClassified}>CLASIFICADO</Text>
        <Text style={styles.title}>Buscador de Palabras Clave</Text>
        <Text style={styles.titleSubtext}>NIVEL DE ACCESO: ALFA</Text>
      </View>
      <View style={styles.headerStripe} />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Introducir palabra objetivo..."
          placeholderTextColor="#7a8fa8"
          value={input}
          onChangeText={setInput}
          onSubmitEditing={handleAdd}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <HoverButton style={styles.addButton} onPress={handleAdd}>
          <Text style={styles.addButtonText}>FICHAR</Text>
        </HoverButton>
      </View>

      {words.length > 0 && (
        <View style={styles.wordList}>
          {words.map((word) => (
            <HoverButton
              key={word}
              style={styles.wordChip}
              onPress={() => handleRemove(word)}
            >
              <Text style={styles.wordChipText}>{word} x</Text>
            </HoverButton>
          ))}
        </View>
      )}

      <HoverButton
        style={styles.button}
        onPress={handleSearch}
        disabled={loading}
      >
        {loading ? (
          <View style={styles.buttonLoading}>
            <ActivityIndicator color="#fff" size="small" />
            <Text style={styles.buttonText}>PROCESANDO...</Text>
          </View>
        ) : (
          <Text style={styles.buttonText}>INICIAR RECONOCIMIENTO</Text>
        )}
      </HoverButton>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.error}>ALERTA: {error}</Text>
        </View>
      )}

      <ScrollView style={styles.results}>
        {hypernymMatches.length > 0 && (
          <View style={styles.hypernymSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionStripe} />
              <Text style={styles.sectionTitle}>Hiperónimos Compartidos</Text>
              <View style={styles.sectionStripe} />
            </View>
            {hypernymMatches.map((match, i) => (
              <View key={i} style={styles.hypernymCard}>
                <Text style={styles.hypernymName}>{match.hypernym}</Text>
                <Text style={styles.hypernymWords}>
                  Agentes implicados: {match.words.join(", ")}
                </Text>
              </View>
            ))}
          </View>
        )}

        {culturalMatches.length > 0 && (
          <View style={styles.culturalSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionStripe} />
              <Text style={styles.sectionTitle}>Relaciones Culturales</Text>
              <View style={styles.sectionStripe} />
            </View>
            {culturalMatches.map((match, i) => (
              <View key={i} style={styles.culturalCard}>
                <View style={styles.culturalLevelBadge}>
                  <Text style={styles.culturalLevel}>
                    NIVEL {match.level}
                  </Text>
                </View>
                <Text style={styles.culturalPath}>
                  {match.path.join("  \u203A  ")}
                </Text>
              </View>
            ))}
          </View>
        )}

        {results.length > 0 && (
          <View style={styles.sectionHeader}>
            <View style={styles.sectionStripe} />
            <Text style={styles.sectionTitle}>Palabras Relacionadas</Text>
            <View style={styles.sectionStripe} />
          </View>
        )}
        {results.map((group, i) => {
          const visible = visibleCounts[i] ?? 5;
          const shownWords = group.allRelated.slice(0, visible);
          const hasMore = visible < group.allRelated.length;

          return (
            <View key={i} style={styles.groupCard}>
              <View style={styles.groupHeader}>
                <View style={styles.groupBadge}>
                  <Text style={styles.groupBadgeText}>{i + 1}</Text>
                </View>
                <Text style={styles.groupLabel}>
                  {group.words.join(", ")}
                </Text>
              </View>
              <View style={styles.groupDivider} />
              <Text style={styles.relatedLabel}>Objetivos identificados:</Text>
              {shownWords.map((word, j) => (
                <View key={j} style={styles.relatedWordRow}>
                  <Text style={styles.relatedWordIndex}>{String(j + 1).padStart(2, "0")}</Text>
                  <Text style={styles.relatedWord}>{word}</Text>
                </View>
              ))}
              {hasMore && (
                <HoverButton
                  style={styles.notConvincedButton}
                  onPress={() => handleNotConvinced(i)}
                >
                  <Text style={styles.notConvincedText}>DESCLASIFICAR MÁS</Text>
                </HoverButton>
              )}
            </View>
          );
        })}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121820",
    paddingTop: 50,
    paddingHorizontal: 16,
  },
  headerStripe: {
    height: 2,
    backgroundColor: "#e8c35a",
    marginHorizontal: -16,
  },
  titleContainer: {
    alignItems: "center",
    paddingVertical: 14,
  },
  titleClassified: {
    fontSize: 10,
    fontWeight: "900",
    color: "#e05555",
    letterSpacing: 8,
    marginBottom: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: "300",
    color: "#e8c35a",
    letterSpacing: 4,
    textTransform: "uppercase",
    textAlign: "center",
  },
  titleSubtext: {
    fontSize: 9,
    fontWeight: "600",
    color: "#7a8fa8",
    letterSpacing: 6,
    marginTop: 8,
  },
  inputRow: {
    flexDirection: "row",
    marginBottom: 12,
    marginTop: 18,
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#2a3a50",
    borderRadius: 2,
    padding: 14,
    fontSize: 15,
    backgroundColor: "#1a2535",
    color: "#d0d8e4",
    letterSpacing: 1,
  },
  addButton: {
    backgroundColor: "#e8c35a",
    borderRadius: 2,
    paddingHorizontal: 18,
    justifyContent: "center",
  },
  addButtonText: {
    color: "#121820",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 2,
  },
  wordList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  wordChip: {
    backgroundColor: "#1a2535",
    borderRadius: 2,
    borderWidth: 1,
    borderColor: "#e8c35a",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  wordChipText: {
    fontSize: 13,
    color: "#e8c35a",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  button: {
    backgroundColor: "#d93b3b",
    borderRadius: 2,
    padding: 16,
    alignItems: "center",
    marginBottom: 18,
  },
  buttonLoading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  buttonText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 3,
  },
  errorContainer: {
    backgroundColor: "#2a1a1e",
    borderWidth: 1,
    borderColor: "#d93b3b",
    borderRadius: 2,
    padding: 10,
    marginBottom: 12,
  },
  error: {
    color: "#f07070",
    textAlign: "center",
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  results: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 10,
  },
  sectionStripe: {
    flex: 1,
    height: 1,
    backgroundColor: "#2a3a50",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#e8c35a",
    letterSpacing: 3,
    textTransform: "uppercase",
  },
  hypernymSection: {
    marginBottom: 20,
  },
  hypernymCard: {
    backgroundColor: "#1a2535",
    borderRadius: 2,
    padding: 14,
    marginBottom: 6,
    borderLeftWidth: 3,
    borderLeftColor: "#e8c35a",
  },
  hypernymName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
    color: "#e8ecf2",
    letterSpacing: 1,
  },
  hypernymWords: {
    fontSize: 12,
    color: "#7a8fa8",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  culturalSection: {
    marginBottom: 20,
  },
  culturalCard: {
    backgroundColor: "#1a2535",
    borderRadius: 2,
    padding: 14,
    marginBottom: 6,
    borderLeftWidth: 3,
    borderLeftColor: "#4a88cc",
  },
  culturalLevelBadge: {
    backgroundColor: "#253548",
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: "flex-start",
    marginBottom: 8,
  },
  culturalLevel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#7ab0e0",
    letterSpacing: 2,
  },
  culturalPath: {
    fontSize: 15,
    fontWeight: "500",
    color: "#c0cce0",
    letterSpacing: 1,
  },
  groupCard: {
    backgroundColor: "#1a2535",
    borderRadius: 2,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#2a3a50",
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  groupBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#e8c35a",
    alignItems: "center",
    justifyContent: "center",
  },
  groupBadgeText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#121820",
  },
  groupLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#e8ecf2",
    letterSpacing: 1,
    flex: 1,
  },
  groupDivider: {
    height: 1,
    backgroundColor: "#2a3a50",
    marginVertical: 10,
  },
  relatedLabel: {
    fontSize: 10,
    color: "#7a8fa8",
    marginBottom: 8,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  relatedWordRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingLeft: 4,
    gap: 10,
  },
  relatedWordIndex: {
    fontSize: 11,
    color: "#5a6e85",
    fontWeight: "600",
    width: 22,
  },
  relatedWord: {
    fontSize: 15,
    color: "#c0cce0",
    letterSpacing: 0.5,
  },
  notConvincedButton: {
    marginTop: 12,
    backgroundColor: "#121820",
    borderRadius: 2,
    borderWidth: 1,
    borderColor: "#e8c35a",
    padding: 12,
    alignItems: "center",
  },
  notConvincedText: {
    color: "#e8c35a",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 3,
  },
});
