import { StatusBar } from "expo-status-bar";
import { useState, useRef, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { loadEmbeddings, type Embeddings } from "./src/embeddings";
import { groupWords, findRelatedWords, type GroupResult } from "./src/search";

export default function App() {
  const [input, setInput] = useState("");
  const [words, setWords] = useState<string[]>([]);
  const [results, setResults] = useState<GroupResult[]>([]);
  const [visibleCounts, setVisibleCounts] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const embeddingsRef = useRef<Embeddings | null>(null);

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
    setResults([]);
    setLoading(true);

    try {
      if (!embeddingsRef.current) {
        embeddingsRef.current = await loadEmbeddings();
      }

      const embeddings = embeddingsRef.current;

      if (words.length === 0) {
        setError("Please add at least one word.");
        setLoading(false);
        return;
      }

      const missing = words.filter((w) => !embeddings[w]);
      if (missing.length > 0) {
        setError(`Words not found in embeddings: ${missing.join(", ")}`);
        setLoading(false);
        return;
      }

      const groups = groupWords(words, embeddings);
      const groupResults = findRelatedWords(groups, embeddings);
      setResults(groupResults);
      setVisibleCounts(groupResults.map(() => 5));
    } catch (e) {
      setError(e instanceof Error ? e.message : "An error occurred");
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
      <StatusBar style="auto" />
      <Text style={styles.title}>Secret Code Finder</Text>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Enter a word"
          value={input}
          onChangeText={setInput}
          onSubmitEditing={handleAdd}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
          <Text style={styles.addButtonText}>Add</Text>
        </TouchableOpacity>
      </View>

      {words.length > 0 && (
        <View style={styles.wordList}>
          {words.map((word) => (
            <TouchableOpacity
              key={word}
              style={styles.wordChip}
              onPress={() => handleRemove(word)}
            >
              <Text style={styles.wordChipText}>{word} x</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity
        style={styles.button}
        onPress={handleSearch}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Search secret codes</Text>
        )}
      </TouchableOpacity>

      {error && <Text style={styles.error}>{error}</Text>}

      <ScrollView style={styles.results}>
        {results.map((group, i) => {
          const visible = visibleCounts[i] ?? 5;
          const shownWords = group.allRelated.slice(0, visible);
          const hasMore = visible < group.allRelated.length;

          return (
            <View key={i} style={styles.groupCard}>
              <Text style={styles.groupLabel}>
                Group {i + 1}: {group.words.join(", ")}
              </Text>
              <Text style={styles.relatedLabel}>Top related words:</Text>
              {shownWords.map((word, j) => (
                <Text key={j} style={styles.relatedWord}>
                  {j + 1}. {word}
                </Text>
              ))}
              {hasMore && (
                <TouchableOpacity
                  style={styles.notConvincedButton}
                  onPress={() => handleNotConvinced(i)}
                >
                  <Text style={styles.notConvincedText}>Not convinced</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
  },
  inputRow: {
    flexDirection: "row",
    marginBottom: 12,
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  addButton: {
    backgroundColor: "#34C759",
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  addButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  wordList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  wordChip: {
    backgroundColor: "#e0e0e0",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  wordChipText: {
    fontSize: 14,
  },
  button: {
    backgroundColor: "#007AFF",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginBottom: 16,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  error: {
    color: "red",
    marginBottom: 12,
    textAlign: "center",
  },
  results: {
    flex: 1,
  },
  groupCard: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
  },
  groupLabel: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 6,
  },
  relatedLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  relatedWord: {
    fontSize: 15,
    paddingLeft: 8,
    paddingVertical: 2,
  },
  notConvincedButton: {
    marginTop: 10,
    backgroundColor: "#FF9500",
    borderRadius: 8,
    padding: 10,
    alignItems: "center",
  },
  notConvincedText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});
