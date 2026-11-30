import { useState } from "react";
import { Image, Pressable, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconMenu2, IconSearch, IconX } from "@tabler/icons-react-native";
import { useSelector } from "@/redux";
import { userSelectors } from "@/redux/user.slice";

const NAV_LINKS = ["PODCASTS", "FIXTURES", "REJSER", "HAIRPLANT", "BLIV MEDLEM", "OM PL SHOWET"];

// Marketing links point at their public pages. FIXTURES is resolved per-user in
// the component (see `routeFor`): the game route is protected, so a logged-out
// visitor is sent to login rather than bounced to /welcome by the auth guard.
const NAV_ROUTES: Record<string, string> = {
  PODCASTS: "/oplev-podcasts",
  REJSER: "/oplev-rejser",
  HAIRPLANT: "/hairplant",
  "BLIV MEDLEM": "/priser",
  "OM PL SHOWET": "/om-pl-showet",
};

export const NavBar = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const [menuOpen, setMenuOpen] = useState(false);

  // Only send users to the protected game once it will actually render — same
  // condition the root guard uses (app/_layout.tsx).
  const isSignedIn = useSelector(userSelectors.selectIsSignedIn);
  const didCompleteOnboarding = useSelector(userSelectors.selectDidCompleteOnboarding);
  const canPlay = isSignedIn && didCompleteOnboarding;

  const routeFor = (link: string) => {
    if (link === "FIXTURES") return canPlay ? "/fixtures" : "/auth";
    if (link === "PODCASTS" && canPlay) return "/podcasts";
    return NAV_ROUTES[link] ?? "/auth";
  };

  const go = (href: string) => {
    setMenuOpen(false);
    router.push(href as any);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.inner, !isDesktop && styles.innerMobile]}>
        <Pressable onPress={() => go("/welcome")} style={[styles.brand, !isDesktop && styles.brandMobile]} accessibilityRole="link" aria-label="PL Showet — forside">
          <Image source={{ uri: "/images/pllogo.png" }} style={[styles.logo, !isDesktop && styles.logoMobile]} resizeMode="contain" />
          <Text style={[styles.brandText, !isDesktop && styles.brandTextMobile]} numberOfLines={1}>
            PL Showet
          </Text>
        </Pressable>

        {isDesktop && (
          <View style={styles.navLinks}>
            {NAV_LINKS.map((link) => (
              <Pressable key={link} onPress={() => go(routeFor(link))} style={styles.navItem}>
                <Text style={styles.navText}>{link}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={[styles.actions, !isDesktop && styles.actionsMobile]}>
          {isDesktop && (
            <Pressable style={styles.searchBtn} onPress={() => go("/auth")} aria-label="Søg">
              <IconSearch size={18} color="rgba(250,249,251,0.6)" />
            </Pressable>
          )}
          {isDesktop && (
            <Pressable onPress={() => go("/auth")} style={styles.loginBtn}>
              <Text style={styles.loginText}>LOG IND</Text>
            </Pressable>
          )}
          <Pressable onPress={() => go("/priser")} style={[styles.memberBtn, !isDesktop && styles.btnMobile]}>
            <Text style={[styles.memberText, !isDesktop && styles.btnTextMobile]}>BLIV MEDLEM</Text>
          </Pressable>
          {/* Mobile: LOG IND sits between BLIV MEDLEM and the menu (desktop shows
              it to the left of BLIV MEDLEM above). */}
          {!isDesktop && (
            <Pressable onPress={() => go("/auth")} style={[styles.loginBtn, styles.btnMobile]}>
              <Text style={[styles.loginText, styles.btnTextMobile]}>LOG IND</Text>
            </Pressable>
          )}
          {!isDesktop && (
            <Pressable onPress={() => setMenuOpen((open) => !open)} style={styles.menuBtn} aria-label={menuOpen ? "Luk menu" : "Åbn menu"}>
              {menuOpen ? <IconX size={24} color="#FAF9FB" /> : <IconMenu2 size={24} color="#FAF9FB" />}
            </Pressable>
          )}
        </View>
      </View>

      {!isDesktop && menuOpen && (
        <View style={styles.mobileMenu}>
          {NAV_LINKS.map((link) => (
            <Pressable key={link} onPress={() => go(routeFor(link))} style={styles.mobileItem}>
              <Text style={styles.mobileText}>{link}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => go("/auth")} style={[styles.mobileItem, styles.mobileItemLast]}>
            <Text style={styles.mobileText}>LOG IND</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#0D0013",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.07)",
    zIndex: 100,
    _web: { position: "sticky" as any, top: 0 },
  },
  inner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    height: 68,
    _web: {
      maxWidth: 1280,
      marginHorizontal: "auto" as any,
      width: "100%",
      paddingHorizontal: 40,
    },
  },
  // Phones: tight side padding so the brand + Bliv medlem + Log ind + menu row fits
  // down to small devices (iPhone SE / XR).
  innerMobile: {
    paddingHorizontal: 14,
    _web: { paddingHorizontal: 14 },
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
    minWidth: 0,
  },
  logo: {
    width: 34,
    height: 40,
  },
  brandText: {
    fontFamily: "InterBold",
    fontSize: 18,
    color: "#FAF9FB",
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  navLinks: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: "auto" as any,
  },
  navItem: {
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  navText: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    color: "rgba(250,249,251,0.65)",
    letterSpacing: 0.7,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: "auto" as any,
    flexShrink: 0,
  },
  actionsMobile: { gap: 8 },
  // Phones: smaller buttons + brand so the row breathes (the freed width becomes
  // the gap between the brand and the actions via actions' marginLeft:auto).
  btnMobile: { paddingHorizontal: 11, paddingVertical: 7 },
  btnTextMobile: { fontSize: 10, letterSpacing: 0.4 },
  brandMobile: { gap: 8 },
  logoMobile: { width: 28, height: 33 },
  brandTextMobile: { fontSize: 15 },
  searchBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  loginBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    borderRadius: 3,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  loginText: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    color: "#FAF9FB",
    letterSpacing: 0.8,
  },
  memberBtn: {
    backgroundColor: "#D0AE55",
    borderRadius: 3,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  memberText: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    color: "#0D0013",
    letterSpacing: 0.8,
  },
  menuBtn: {
    paddingLeft: 6,
    paddingVertical: 4,
  },
  mobileMenu: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.07)",
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  mobileItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  mobileItemLast: {
    borderBottomWidth: 0,
  },
  mobileText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: "#FAF9FB",
    letterSpacing: 0.7,
  },
});
