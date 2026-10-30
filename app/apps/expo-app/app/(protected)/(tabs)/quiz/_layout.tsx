// eslint-disable-next-line no-restricted-imports -- mirrors the web quiz layout, which styles RN primitives directly.
import { Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Stack, usePathname, useRouter } from "expo-router";

/**
 * Quiz section navigation — the same horizontal pill row the Fixtures section
 * uses, sitting below the app-wide header. Two destinations: the quiz list and
 * the overall leaderboard. The native twin renders a `Stack`; the web file a
 * `Slot`, matching how Fixtures splits.
 */

const TABS: { label: string; path: string }[] = [
  { label: "Quizzer", path: "/quiz" },
  { label: "Rangliste", path: "/quiz/leaderboard" },
];

export default function QuizLayout() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarInner}>
          {TABS.map((tab) => {
            const isActive = tab.path === "/quiz" ? pathname === "/quiz" : pathname.startsWith(tab.path);
            return (
              <Pressable
                key={tab.path}
                style={[styles.pill, isActive && styles.pillActive]}
                onPress={() => router.push(tab.path as never)}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
              >
                <Text style={[styles.pillText, isActive && styles.pillTextActive]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <View style={styles.content}>
        <Stack screenOptions={{ headerShown: false, contentStyle: styles.screen }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: "column", backgroundColor: "#0E0A16" },
  tabBar: { borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)", backgroundColor: "#0E0A16" },
  tabBarInner: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  pill: { borderRadius: 20, paddingVertical: 8, paddingHorizontal: 18, backgroundColor: "rgba(255,255,255,0.05)" },
  pillActive: { backgroundColor: "#F2C94C" },
  pillText: { fontFamily: "InterSemiBold", fontSize: 11, color: "rgba(250,249,251,0.55)", letterSpacing: 0.5 },
  pillTextActive: { color: "#0E0A16" },
  content: { flex: 1 },
  screen: { backgroundColor: "#0E0A16" },
});
