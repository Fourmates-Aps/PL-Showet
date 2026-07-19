import { Icon } from "@/components/icon/Icon";
import { IconOutline } from "@/components/icon/list";
import { Text } from "@/components/text/Text";
import { Slot, usePathname, useRouter } from "expo-router";
import { View, Pressable, ScrollView } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const ROUTES = [
  { name: "index", path: "/fixtures", label: "Overview", icon: "Menu2" as IconOutline },
  { name: "prizes", path: "/fixtures/prizes", label: "Prizes", icon: "Trophy" as IconOutline },
  { name: "rules", path: "/fixtures/rules", label: "Rules", icon: "Book2" as IconOutline },
  { name: "leaderboard", path: "/fixtures/leaderboard", label: "Position", icon: "Star" as IconOutline },
  { name: "league", path: "/fixtures/league", label: "Friendly leagues", icon: "User" as IconOutline },
  { name: "challenge", path: "/fixtures/challenge", label: "Challenge", icon: "Bolt" as IconOutline },
];

export default function FixturesLayoutWeb() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Sidebar Navigation */}
      <View style={styles.sidebar}>
        <ScrollView contentContainerStyle={styles.sidebarContent} showsVerticalScrollIndicator={false}>
          {ROUTES.map((route) => {
            const isActive = pathname === route.path || (route.path !== "/fixtures" && pathname.startsWith(route.path));
            return (
              <Pressable
                key={route.name}
                style={[styles.navItem, isActive && styles.navItemActive]}
                onPress={() => router.push(route.path as any)}
              >
                <View style={styles.iconContainer}>
                  {route.icon && (
                    <Icon
                      name={route.icon}
                      variant="outline"
                      color={isActive ? "primary" : "secondary"}
                      size="s"
                    />
                  )}
                </View>
                <Text style={[styles.navText, isActive && styles.navTextActive]}>
                  {route.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Main Content Area */}
      <View style={styles.content}>
        <View style={styles.contentInner}>
          <Slot />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: theme.color.background.primary,
  },
  sidebar: {
    width: 260,
    backgroundColor: theme.color.background.header || theme.color.background.secondary,
    borderRightWidth: 1,
    borderRightColor: "rgba(255,255,255,0.05)",
    paddingTop: 32,
  },
  sidebarContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  navItem: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    transition: "all 0.2s ease-in-out",
  },
  navItemActive: {
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  iconContainer: {
    marginRight: 12,
    width: 24,
    alignItems: "center",
  },
  navText: {
    fontSize: 16,
    color: "rgba(255,255,255,0.6)",
    fontWeight: "500",
  },
  navTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  content: {
    flex: 1,
    backgroundColor: theme.color.background.primary,
  },
  contentInner: {
    flex: 1,
    maxWidth: 800,
    marginHorizontal: "auto",
    width: "100%",
    padding: 32,
  },
}));
