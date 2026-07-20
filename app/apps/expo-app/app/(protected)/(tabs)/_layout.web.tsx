import { Icon } from "@/components/icon/Icon";
import { IconOutline } from "@/components/icon/list";
import { Text } from "@/components/text/Text";
import { Link, Slot, usePathname, useRouter } from "expo-router";
import { View, Pressable, ScrollView } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const GLOBAL_ROUTES = [
  { name: "index", path: "/", label: "Cards", icon: "Cards" as IconOutline },
  { name: "fixtures", path: "/fixtures", label: "Trophy", icon: "Trophy" as IconOutline },
  { name: "rejser", path: "/rejser", label: "Rejser", icon: "Plane" as IconOutline },
  { name: "account", path: "/account", label: "User", icon: "User" as IconOutline },
];

export default function TabLayoutWeb() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Top Navbar */}
      <View style={styles.navbar}>
        <View style={styles.navLeft}>
          <Text style={styles.logoText}>PL Showet</Text>
        </View>
        <View style={styles.navCenter}>
          {GLOBAL_ROUTES.map((route) => {
            const isActive = pathname === route.path || (route.path !== "/" && pathname.startsWith(route.path));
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
        </View>
        <View style={styles.navRight} />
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
    flexDirection: "column",
    backgroundColor: theme.color.background.primary,
  },
  navbar: {
    height: 72,
    backgroundColor: theme.color.background.header || theme.color.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    justifyContent: "space-between",
  },
  navLeft: {
    flex: 1,
  },
  navCenter: {
    flexDirection: "row",
    gap: 16,
    justifyContent: "center",
    flex: 2,
  },
  navRight: {
    flex: 1,
  },
  logoText: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
  },
  navItem: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    transition: "all 0.2s ease-in-out",
  },
  navItemActive: {
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  iconContainer: {
    marginRight: 8,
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
    maxWidth: 1000,
    marginHorizontal: "auto",
    width: "100%",
  },
}));
