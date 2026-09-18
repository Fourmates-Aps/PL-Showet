import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Find venneliga screen, which styles RN primitives directly.
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconArrowLeft, IconChevronRight, IconSearch } from "@tabler/icons-react-native";
import { useFixturesLeagueSearch } from "@/api/fixtures";

/**
 * Native twin of `fixtures/league/find.web.tsx`. Same search, same result rows,
 * same destination — `join` with the league id and name in the query string.
 * The `Input` + `List` components are replaced by the site's own search box and
 * rows; nothing about the query or navigation changes.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

export default function FindLeague() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const [search, setSearch] = useState("");
  const { data: results } = useFixturesLeagueSearch(search);

  const handleItemPress = (league: { id: string; name: string }) => {
    router.navigate(`/fixtures/league/join?id=${league.id}&name=${encodeURIComponent(league.name)}`);
  };

  const hasQuery = search.trim().length > 0;
  const hasResults = !!results && results.length > 0;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.pageContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <IconArrowLeft size={16} color={GRAY} />
          <Text style={styles.backText}>Venneligaer</Text>
        </Pressable>

        <Text style={styles.h1}>Find venneliga</Text>
        <Text style={styles.body}>Søg efter en liga og bliv en del af den med kodeordet fra din ven.</Text>

        <View style={styles.searchBox}>
          <IconSearch size={18} color={GRAY} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Søg efter liga…"
            placeholderTextColor={GRAY}
            style={styles.searchInput}
            autoFocus
            autoComplete="off"
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
        </View>

        {hasResults ? (
          <View style={styles.list}>
            {results.map((league) => (
              <Pressable key={league.id} style={styles.row} onPress={() => handleItemPress(league)}>
                <Text style={styles.rowName} numberOfLines={1}>
                  {league.name}
                </Text>
                <IconChevronRight size={18} color={GRAY} />
              </Pressable>
            ))}
          </View>
        ) : hasQuery ? (
          <Text style={styles.emptyText}>Ingen ligaer matcher &quot;{search.trim()}&quot;.</Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80, paddingTop: 24 },
  inner: { paddingHorizontal: 20 },
  innerDesktop: { paddingHorizontal: 40 },
  back: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 18 },
  backText: { fontFamily: "InterSemiBold", fontSize: 12, color: GRAY, letterSpacing: 0.3 },
  h1: { fontFamily: "Anton", fontSize: 30, color: CLOUD, marginBottom: 8 },
  body: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 22, maxWidth: 460 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter",
    fontSize: 15,
    color: CLOUD,
    // Android adds its own padding and font padding; zeroing them keeps the box
    // the same height on both platforms.
    padding: 0,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  list: { gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  rowName: { flex: 1, fontFamily: "InterSemiBold", fontSize: 15, color: CLOUD },
  emptyText: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center", paddingVertical: 30 },
});
