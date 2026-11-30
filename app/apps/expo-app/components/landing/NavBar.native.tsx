import { ComponentType, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web NavBar, which styles RN primitives directly.
import { Image, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { router, type Href } from "expo-router";
import {
  IconCalendar,
  IconCreditCard,
  IconHelpCircle,
  IconLogout,
  IconMenu2,
  IconMicrophone,
  IconPlane,
  IconSearch,
  IconSettings,
  IconShoppingBag,
  IconUser,
  IconX,
} from "@tabler/icons-react-native";
import { useSelector } from "@/redux";
import { userSelectors } from "@/redux/user.slice";
import { useSignOut } from "@/auth/signOut";
import { NAVBAR_HEIGHT } from "./constants";

/**
 * Native twin of `NavBar.tsx`, and the app's single header.
 *
 * Metro resolves `.native.tsx` ahead of `.tsx` on iOS and Android, and never on
 * web — so the file the website builds from is untouched. Every colour, size,
 * weight and letter-spacing is copied from the web component; the only
 * differences are the three things a browser does for free:
 *
 *   1. `position: sticky` — callers render this absolutely over their scroll
 *      view instead (see `app/welcome.tsx`, `PageShell.native.tsx`).
 *   2. Root-relative image paths — resolved through `webAsset`.
 *   3. The status bar / notch — the bar keeps its 68px height and is pushed down
 *      by the top safe-area inset, so the bar itself measures the same.
 *
 * The menu has two sets, mirroring the site. Signed out it is the marketing menu
 * (Podcasts / Fixtures / Rejser / Bliv medlem / Om PL Showet / Log ind). Signed
 * in it becomes the app menu the website's sidebar shows — the same items, in
 * the same order, ending in Log ud — because Bliv medlem and Log ind mean
 * nothing to a member and Settings has to be reachable.
 */

// ── Signed out: the marketing menu ───────────────────────────────────────────
/* IAP disabled: "BLIV MEDLEM" removed — it led to /priser, which no longer sells
   anything. Was: [..., "REJSER", "BLIV MEDLEM", "OM PL SHOWET", ...] */
const NAV_LINKS = ["PODCASTS", "FIXTURES", "REJSER", "HAIRPLANT", "OM PL SHOWET", "LOG IND"];

/* Same destinations as the website's own NAV_ROUTES — every one now has a native
   screen. FIXTURES is resolved per-user, exactly as on the site: the game route
   is behind the auth guard, so a signed-out visitor goes to sign-in rather than
   being bounced by the guard. */
const NAV_ROUTES: Record<string, Href> = {
  PODCASTS: "/oplev-podcasts",
  REJSER: "/oplev-rejser",
  HAIRPLANT: "/hairplant",
  /* "BLIV MEDLEM": "/priser" — removed with the link above. */
  "OM PL SHOWET": "/om-pl-showet",
};

const routeForMarketing =
  (canPlay: boolean) =>
  (link: string): Href => {
    if (link === "FIXTURES") return canPlay ? "/fixtures" : "/auth";
    if (link === "PODCASTS" && canPlay) return "/podcasts";
    return NAV_ROUTES[link] ?? "/auth";
  };

// ── Signed in: the app menu, matching the website's sidebar ──────────────────
type MenuItem = { label: string; href: Href; Icon: ComponentType<{ size?: number; color?: string }> };

/* The same list the signed-in shell shows, so the menu reads identically
   wherever you open it — and it is exactly the site's, with no extra rows. */
const PRIMARY_NAV: MenuItem[] = [
  { label: "Profil", href: "/", Icon: IconUser },
  { label: "Podcasts", href: "/podcasts", Icon: IconMicrophone },
  { label: "Fixtures", href: "/fixtures", Icon: IconCalendar },
  { label: "Rejser", href: "/rejser", Icon: IconPlane },
  { label: "Shop", href: "/shop", Icon: IconShoppingBag },
];

const SECONDARY_NAV: MenuItem[] = [
  { label: "Indstillinger", href: "/settings", Icon: IconSettings },
  { label: "Abonnement", href: "/settings/subscription", Icon: IconCreditCard },
  { label: "Support", href: "/settings/contact", Icon: IconHelpCircle },
];

const GOLD = "#D0AE55";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";

/* Bundled rather than fetched. The landing header is the first thing a signed-out
   user sees at cold start, and the network copy failed to paint there on iOS
   while the hero on the same screen loaded — so the brand mark now ships inside
   the app. Byte-identical to the site's /images/pllogo.png (same sha256). */
const LOGO = require("@/assets/images/pllogo.png");

export const NavBar = () => {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isDesktop = width >= 1024;
  const [menuOpen, setMenuOpen] = useState(false);

  const isSignedIn = useSelector(userSelectors.selectIsSignedIn);
  const didCompleteOnboarding = useSelector(userSelectors.selectDidCompleteOnboarding);
  const canPlay = isSignedIn && didCompleteOnboarding;
  const { signOut } = useSignOut();

  const routeFor = routeForMarketing(canPlay);

  const go = (href: Href) => {
    setMenuOpen(false);
    router.push(href);
  };

  const handleSignOut = () => {
    setMenuOpen(false);
    signOut();
  };

  /* Signed in, the brand mark leads home rather than to the marketing landing —
     `/welcome` is behind the signed-out guard and would bounce. */
  const brandHref: Href = canPlay ? "/" : "/welcome";

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={[styles.inner, !isDesktop && styles.innerMobile]}>
        <Pressable
          onPress={() => go(brandHref)}
          style={[styles.brand, !isDesktop && styles.brandMobile]}
          accessibilityRole="link"
          accessibilityLabel="PL Showet — forside"
        >
          <Image source={LOGO} style={[styles.logo, !isDesktop && styles.logoMobile]} resizeMode="contain" />
          <Text style={[styles.brandText, !isDesktop && styles.brandTextMobile]} numberOfLines={1}>
            PL Showet
          </Text>
        </Pressable>

        {isDesktop && !canPlay && (
          <View style={styles.navLinks}>
            {NAV_LINKS.map((link) => (
              <Pressable key={link} onPress={() => go(routeFor(link))} style={styles.navItem}>
                <Text style={styles.navText}>{link}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={[styles.actions, !isDesktop && styles.actionsMobile]}>
          {/* Bliv medlem / Log ind are signed-out calls to action; a member gets
              neither, matching the site. */}
          {!canPlay && isDesktop && (
            <Pressable style={styles.searchBtn} onPress={() => go("/auth")} accessibilityLabel="Søg">
              <IconSearch size={18} color="rgba(250,249,251,0.6)" />
            </Pressable>
          )}
          {!canPlay && isDesktop && (
            <Pressable onPress={() => go("/auth")} style={styles.loginBtn}>
              <Text style={styles.loginText}>LOG IND</Text>
            </Pressable>
          )}
          {/* IAP disabled: the app does not sell memberships, so it no longer
              offers a way in. `NavBar.tsx` (the site) is untouched. */}
          {/* {!canPlay && (
            <Pressable onPress={() => go("/priser")} style={[styles.memberBtn, !isDesktop && styles.btnMobile]}>
              <Text style={[styles.memberText, !isDesktop && styles.btnTextMobile]}>BLIV MEDLEM</Text>
            </Pressable>
          )} */}
          {/* Phones: LOG IND sits between BLIV MEDLEM and the menu (desktop shows
              it to the left of BLIV MEDLEM above). */}
          {!canPlay && !isDesktop && (
            <Pressable onPress={() => go("/auth")} style={[styles.loginBtn, styles.btnMobile]}>
              <Text style={[styles.loginText, styles.btnTextMobile]}>LOG IND</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => setMenuOpen((open) => !open)}
            style={styles.menuBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={menuOpen ? "Luk menu" : "Åbn menu"}
            accessibilityState={{ expanded: menuOpen }}
          >
            {menuOpen ? <IconX size={24} color={CLOUD} /> : <IconMenu2 size={24} color={CLOUD} />}
          </Pressable>
        </View>
      </View>

      {menuOpen &&
        (canPlay ? (
          <View style={styles.appMenu}>
            {PRIMARY_NAV.map((item) => (
              <Pressable key={item.label} onPress={() => go(item.href)} style={styles.appItem}>
                <item.Icon size={18} color={GRAY} />
                <Text style={styles.appItemText}>{item.label}</Text>
              </Pressable>
            ))}

            <View style={styles.appDivider} />

            {SECONDARY_NAV.map((item) => (
              <Pressable key={item.label} onPress={() => go(item.href)} style={styles.appItem}>
                <item.Icon size={18} color={GRAY} />
                <Text style={styles.appItemText}>{item.label}</Text>
              </Pressable>
            ))}

            <View style={styles.appDivider} />

            <Pressable onPress={handleSignOut} style={styles.appItem}>
              <IconLogout size={18} color="#EF4444" />
              <Text style={styles.logoutText}>Log ud</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.mobileMenu}>
            {NAV_LINKS.map((link, index) => (
              <Pressable
                key={link}
                onPress={() => go(routeFor(link))}
                style={[styles.mobileItem, index === NAV_LINKS.length - 1 && styles.mobileItemLast]}
              >
                <Text style={styles.mobileText}>{link}</Text>
              </Pressable>
            ))}
          </View>
        ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#0D0013",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.07)",
    zIndex: 100,
  },
  inner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    height: NAVBAR_HEIGHT,
  },
  // Phones: tight side padding so the brand + Bliv medlem + Log ind + menu row
  // fits down to small devices.
  innerMobile: {
    paddingHorizontal: 14,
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
    /* The brand row is `flexShrink: 1`, and without this the Image is the item
       RN collapses first when the row is squeezed — the text survives because it
       has `numberOfLines`, so the crest silently disappears while its space
       stays reserved. That is exactly how it failed on the welcome screen. */
    flexShrink: 0,
  },
  brandText: {
    fontFamily: "InterBold",
    fontSize: 18,
    color: CLOUD,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  navLinks: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: "auto",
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
    marginLeft: "auto",
    flexShrink: 0,
  },
  actionsMobile: { gap: 8 },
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
    color: CLOUD,
    letterSpacing: 0.8,
  },
  memberBtn: {
    backgroundColor: GOLD,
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

  // ── Signed-out menu ────────────────────────────────────────────────────────
  mobileMenu: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.07)",
    paddingHorizontal: 24,
    paddingVertical: 8,
    backgroundColor: "#0D0013",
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
    color: CLOUD,
    letterSpacing: 0.7,
  },

  // ── Signed-in menu (the website's sidebar list) ────────────────────────────
  appMenu: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.07)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#0D0013",
  },
  appItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 12,
  },
  appItemText: {
    fontFamily: "Inter",
    fontSize: 14,
    color: GRAY,
  },
  appDivider: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.07)",
    marginVertical: 8,
    marginHorizontal: 12,
  },
  logoutText: {
    fontFamily: "Inter",
    fontSize: 14,
    color: "#EF4444",
  },
});
