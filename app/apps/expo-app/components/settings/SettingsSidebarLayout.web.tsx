import { useSignOut } from "@/auth/signOut";
import { Icon } from "@/components/icon/Icon";
import { IconOutline } from "@/components/icon/list";
import { Text } from "@/components/text/Text";
import { usePathname, useRouter } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const ROUTES = [
  { name: "account-overview", path: "/account", label: "Oversigt", icon: "User" as IconOutline },
  { name: "settings-account", path: "/settings/account", label: "Profil", icon: "UserCircle" as IconOutline },
  { name: "settings-select-club", path: "/settings/select-club", label: "Favorithold", icon: "Star" as IconOutline },
  { name: "settings-password", path: "/settings/password", label: "Adgangskode", icon: "Lock" as IconOutline },
  { name: "settings-notifications", path: "/settings/notifications", label: "Notifikationer", icon: "Bell" as IconOutline },
  { name: "settings-subscription", path: "/settings/subscription", label: "Abonnement", icon: "CreditCard" as IconOutline },
  { name: "settings-contact", path: "/settings/contact", label: "Kontakt support", icon: "MessageCircle" as IconOutline },
  { name: "settings-about", path: "/settings/about", label: "Teknisk info", icon: "InfoCircle" as IconOutline },
];

export function SettingsSidebarLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useSignOut();

  return (
    <View style={styles.container}>
      <View style={styles.sidebar}>
        <ScrollView contentContainerStyle={styles.sidebarContent} showsVerticalScrollIndicator={false}>
          {ROUTES.map((route) => {
            const isActive = pathname === route.path || (route.path !== "/account" && pathname.startsWith(route.path));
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

          <Pressable style={styles.navItem} onPress={signOut}>
            <View style={styles.iconContainer}>
              <Icon name={"Logout" as IconOutline} variant="outline" color="secondary" size="s" />
            </View>
            <Text style={styles.navText}>Log ud</Text>
          </Pressable>
        </ScrollView>
      </View>

      <View style={styles.content}>
        <View style={styles.contentInner}>{children}</View>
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
