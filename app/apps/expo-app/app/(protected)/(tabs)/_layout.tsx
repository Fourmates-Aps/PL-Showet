import { ComponentType, useEffect, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web app shell, which styles RN primitives directly.
import { BackHandler, Pressable, Text, useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { Stack, usePathname, useRouter, type Href } from "expo-router";
import {
  IconArrowLeft,
  IconBrain,
  IconCalendar,
  IconChevronDown,
  // IconChevronRight, // upgrade bar (commented out)
  IconCreditCard,
  // IconCrown, // upgrade bar (commented out)
  IconHelpCircle,
  IconLogout,
  IconMenu2,
  IconMicrophone,
  IconPlane,
  IconSettings,
  IconShoppingBag,
  IconTrophy,
  IconUser,
  IconX,
} from "@tabler/icons-react-native";
import { useProfile, useUserProfileId } from "@/api/profile";
import { useSignOut } from "@/auth/signOut";
// import { useSubscribe } from "@/services/subscription/useSubscribe"; // upgrade bar (commented out)
import { Avatar } from "@/components/Avatar";
/* expo-image, not React Native's Image. The crest was the one image left in the
   app still going through RN's loader, whose iOS decode queue is shared and
   concurrency-limited — so this 24pt logo waited behind the full-size remote
   photos the same screens request, and appeared seconds late. The Avatar beside
   it in this very top bar already used expo-image and always painted at once.
   Android never showed the problem because its RN images go through Fresco. */
import { Image } from "@/components/Image";
import { MediaPlayerBottomSheet as MediaPlayer } from "@/components/mediaPlayer/BottomSheet";
import { DOCK_TOTAL_HEIGHT } from "@/components/mediaPlayer/constants";
import { useSelector } from "@/redux";
import { mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { antonLineBox } from "@/utils/antonLineBox";

/**
 * The signed-in app shell — the native twin of `_layout.web.tsx` as it renders
 * on a phone: a 56px top bar (menu / brand / avatar), an off-canvas drawer, and
 * the persistent upgrade bar free users see at the foot of every screen.
 *
 * This replaced a bottom tab bar that also hosted the play/pause button and the
 * media sheet's snap geometry. Consequences worth stating:
 *
 *   • Navigation is a Stack, so the Android back button steps back through where
 *     you have been. The tab bar used to keep each section's scroll position;
 *     a section is now rebuilt when you return to it.
 *   • The sheet is only mounted while something is loaded — otherwise an empty
 *     dock would sit at the foot of every screen. Sub-flows outside this group
 *     (settings, episode, member) present over it, so playback survives them
 *     exactly as it did before.
 *
 * Four things the browser does for free are stated explicitly here:
 *
 *   1. `position: fixed` — the drawer, backdrop and upgrade bar are absolutely
 *      positioned inside this full-screen container instead, and their paint
 *      order comes from sibling order rather than `zIndex`, which Android only
 *      honours together with `elevation`.
 *   2. The CSS `transform` transition on the drawer is a Reanimated spring-free
 *      timing with the same 280ms / cubic-bezier(0.4, 0, 0.2, 1) curve.
 *   3. Escape closes the drawer on web; the Android hardware back button is the
 *      same gesture, so it is wired to the same handler.
 *   4. The status bar and home indicator — the bar keeps its 56px height and is
 *      pushed down by the top inset, and the upgrade bar clears the bottom one.
 *
 * No footer, matching the site: plshowet.dk shows its marketing footer on the
 * public pages only, never inside the signed-in app.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

/* Bundled rather than fetched from the site: the network copy of this crest failed to paint on iOS
   on the landing page (see NavBar.native), and here it sits on every signed-in screen. */
const CREST = require("@/assets/images/pllogo.png");

const TOPBAR_HEIGHT = 56;
/* const UPGRADE_BAR_HEIGHT = 58; — restore with the upgrade bar below. */
const DRAWER_WIDTH = 300;
const DRAWER_DURATION = 280;
/* cubic-bezier(0.4, 0, 0.2, 1) — the same curve the web drawer transitions on. */
const DRAWER_EASING = Easing.bezier(0.4, 0, 0.2, 1);

interface NavItem {
  label: string;
  path: Href;
  Icon: ComponentType<{ size?: number; color?: string }>;
}

/* The same items, in the same order, as the website's sidebar. `/` is labelled
   "Profil" there because that route *is* the member dashboard; it is the same
   screen here, and the avatar leads to it too, as on the site.

   The list is exactly the site's — no extra rows. The app's own player profile
   at `/account` is reached from the membership card on the profile screen, so it
   and `/medlemskort` stay reachable without adding a row the site does not have. */
const PRIMARY_NAV: NavItem[] = [
  { label: "Profil", path: "/", Icon: IconUser },
  { label: "Podcasts", path: "/podcasts", Icon: IconMicrophone },
  { label: "Fixtures", path: "/fixtures", Icon: IconCalendar },
  { label: "Quiz", path: "/quiz", Icon: IconBrain },
  { label: "Rejser", path: "/rejser", Icon: IconPlane },
  { label: "Shop", path: "/shop", Icon: IconShoppingBag },
  { label: "Ugens spiller", path: "/hairplant/player-of-the-week", Icon: IconTrophy },
];

const SECONDARY_NAV: NavItem[] = [
  { label: "Indstillinger", path: "/settings", Icon: IconSettings },
  { label: "Abonnement", path: "/settings/subscription", Icon: IconCreditCard },
  { label: "Support", path: "/settings/contact", Icon: IconHelpCircle },
];

export default function AppLayout() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pathname = usePathname();
  const router = useRouter();

  const userId = useUserProfileId();
  const { data: profile } = useProfile(userId);
  const { signOut } = useSignOut();
  // const subscribe = useSubscribe(); // upgrade bar (commented out)
  const isMember = !!profile?.is_member || !!profile?.is_legacy_member;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const media = useSelector(mediaPlayerSelectors.selectCurrentlyPlaying);
  const hasDock = !!media;

  const drawerWidth = Math.min(DRAWER_WIDTH, width * 0.82);
  const progress = useSharedValue(0);
  /* Drives the dock's fade as the sheet is dragged open. */
  const bottomSheetPosition = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(drawerOpen ? 1 : 0, { duration: DRAWER_DURATION, easing: DRAWER_EASING });
  }, [drawerOpen, progress]);

  const drawerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -drawerWidth + progress.value * drawerWidth }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  /* Route change closes the drawer — the same effect the web shell runs. */
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  /* Android's back button is this platform's Escape key. */
  useEffect(() => {
    if (!drawerOpen) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setDrawerOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [drawerOpen]);

  const go = (path: Href) => {
    setDrawerOpen(false);
    router.push(path);
  };

  const isActive = (path: Href) => {
    const p = String(path);
    return pathname === p || (p !== "/" && pathname.startsWith(p));
  };

  /* 0 while the upgrade bar is commented out below (IAP disabled). It used to
     be `isMember ? 0 : UPGRADE_BAR_HEIGHT + insets.bottom`, which went on
     reserving 58pt plus the home-indicator inset for a bar that no longer
     renders — a blank strip at the foot of every tab screen that only free
     users ever saw, since members already got 0. Restore the conditional along
     with the bar. */
  const upgradeHeight = 0;
  const dockHeight = hasDock ? DOCK_TOTAL_HEIGHT : 0;

  const renderNavItem = (item: NavItem) => {
    const active = isActive(item.path);
    return (
      <Pressable key={item.label} style={[styles.navItem, active && styles.navItemActive]} onPress={() => go(item.path)}>
        {active && <View style={styles.navActiveBar} />}
        <item.Icon size={18} color={active ? GOLD : GRAY} />
        <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      {/* ── Top bar ─────────────────────────────────────── */}
      <View style={[styles.topbar, { paddingTop: insets.top, height: TOPBAR_HEIGHT + insets.top }]}>
        {/* Back arrow whenever there's somewhere to go back to (Stack history).
            Keeps the hamburger — the drawer is this app's main nav hub. pathname
            is read above, so this re-evaluates on every navigation. */}
        {router.canGoBack() && (
          <Pressable
            style={styles.hamburgerBtn}
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Gå tilbage"
          >
            <IconArrowLeft size={22} color={CLOUD} />
          </Pressable>
        )}
        <Pressable
          style={styles.hamburgerBtn}
          onPress={() => setDrawerOpen(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Åbn menu"
        >
          <IconMenu2 size={22} color={CLOUD} />
        </Pressable>
        <Pressable style={styles.topbarBrand} onPress={() => go("/")}>
          <Image source={CREST} style={styles.topbarCrest} contentFit="contain" />
          <Text style={styles.topbarWordmark}>PL SHOWET</Text>
        </Pressable>
        {/* Gold Medlemskort button + profile avatar, top-right. */}
        <Pressable
          style={styles.membershipBtn}
          onPress={() => go("/medlemskort")}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Medlemskort"
        >
          <Text style={styles.membershipBtnText}>Medlemskort</Text>
        </Pressable>
        <Pressable
          style={styles.topbarAvatar}
          onPress={() => go("/")}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Gå til din profil"
        >
          <Avatar profile={profile ?? null} size="s" />
        </Pressable>
      </View>

      {/* ── Screen ──────────────────────────────────────── */}
      <View style={[styles.main, { paddingBottom: dockHeight + upgradeHeight }]}>
        <Stack screenOptions={{ headerShown: false, contentStyle: styles.screen }} />
      </View>

      {/* ── Persistent upgrade bar (free users) ─────────── */}
      {/* COMMENTED OUT — in-app purchase is disabled; memberships are bought on
          plshowet.dk and the database is the source of truth for entitlement.
          Kept verbatim so restoring it is uncommenting this block.
          `_layout.web.tsx` is untouched, so the site still shows its bar. */}
      {/* {!isMember && (
        <Pressable
          style={[styles.upgradeBar, { bottom: dockHeight, paddingBottom: 12 + insets.bottom }]}
          onPress={() => subscribe({ source: "upgrade_bar" })}
        >
          <View style={styles.upgradeLeft}>
            <View style={styles.upgradeIcon}>
              <IconCrown size={16} color={DARK} />
            </View>
            <Text style={styles.upgradeText} numberOfLines={1}>
              Få adgang til det hele som PL-fan
            </Text>
          </View>
          <View style={styles.upgradeBtn}>
            <Text style={styles.upgradeBtnText}>BLIV MEDLEM</Text>
            <IconChevronRight size={15} color={GOLD} />
          </View>
        </Pressable>
      )} */}

      {hasDock && <MediaPlayer animatedPosition={bottomSheetPosition} />}

      {/* ── Drawer ──────────────────────────────────────── */}
      {/* Last in the tree so it paints over the dock and the upgrade bar: Android
          orders overlapping siblings by draw order, not by `zIndex` alone. */}
      {drawerOpen && (
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable style={styles.backdropFill} onPress={() => setDrawerOpen(false)} accessibilityLabel="Luk menu" />
        </Animated.View>
      )}

      <Animated.View
        style={[styles.drawer, { width: drawerWidth, paddingTop: insets.top }, drawerStyle]}
        pointerEvents={drawerOpen ? "auto" : "none"}
      >
        <View style={styles.sidebarScroll}>
          <View style={styles.sidebarTopRow}>
            <Pressable style={styles.brand} onPress={() => go("/")}>
              <Image source={CREST} style={styles.brandCrest} contentFit="contain" />
              <View>
                <Text style={styles.brandLine}>PL</Text>
                <Text style={styles.brandLine}>SHOWET</Text>
              </View>
            </Pressable>
            <Pressable style={styles.closeBtn} onPress={() => setDrawerOpen(false)} hitSlop={8} accessibilityLabel="Luk menu">
              <IconX size={20} color={GRAY} />
            </Pressable>
          </View>

          <View style={styles.nav}>
            {PRIMARY_NAV.map(renderNavItem)}

            <View style={styles.divider} />

            {SECONDARY_NAV.map(renderNavItem)}

            <Pressable
              style={[styles.navItem, styles.logoutItem]}
              onPress={() => {
                setDrawerOpen(false);
                signOut();
              }}
            >
              <IconLogout size={18} color="#EF4444" />
              <Text style={styles.logoutLabel}>Log ud</Text>
            </Pressable>
          </View>
        </View>

        <Pressable style={[styles.userRow, { marginBottom: 16 + insets.bottom }]} onPress={() => go("/settings/account")}>
          <Avatar profile={profile ?? null} size="m" />
          <View style={styles.userTextWrap}>
            <Text style={styles.userName} numberOfLines={1}>
              {profile?.public_name ?? "—"}
            </Text>
            <Text style={styles.userTier}>{isMember ? "Premium medlem" : "Gratis bruger"}</Text>
          </View>
          <IconChevronDown size={14} color={GRAY} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
  },

  // ── Top bar ──────────────────────────────────────────
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    backgroundColor: DARK,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  hamburgerBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  topbarBrand: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  topbarCrest: {
    width: 24,
    height: 24,
  },
  topbarWordmark: {
    fontFamily: "Anton",
    fontSize: 13,
    letterSpacing: 0.5,
    color: CLOUD,
  },
  topbarAvatar: {
    borderRadius: 999,
  },
  membershipBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: GOLD,
  },
  membershipBtnText: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    letterSpacing: 0.3,
    color: DARK,
    textTransform: "uppercase",
  },

  // ── Screen ───────────────────────────────────────────
  main: {
    flex: 1,
    backgroundColor: DARK,
  },
  screen: {
    backgroundColor: DARK,
  },

  // ── Backdrop ─────────────────────────────────────────
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  backdropFill: {
    flex: 1,
  },

  // ── Drawer ───────────────────────────────────────────
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: DARK,
    borderRightWidth: 1,
    borderRightColor: BORDER,
    justifyContent: "space-between",
  },
  sidebarScroll: {
    padding: 24,
  },
  sidebarTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 40,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  brandCrest: {
    width: 40,
    height: 40,
  },
  brandLine: {
    fontFamily: "Anton",
    fontSize: 15,
    lineHeight: 17,
    ...antonLineBox(15, 17),
    letterSpacing: 0.5,
    color: CLOUD,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PANEL,
  },
  nav: {
    gap: 4,
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    position: "relative",
  },
  navItemActive: {
    backgroundColor: PANEL,
  },
  navActiveBar: {
    position: "absolute",
    left: 0,
    top: "50%",
    transform: [{ translateY: -16 }],
    width: 3,
    height: 32,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: GOLD,
  },
  navLabel: {
    fontFamily: "Inter",
    fontSize: 14,
    color: GRAY,
  },
  navLabelActive: {
    fontFamily: "InterSemiBold",
    color: GOLD,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: BORDER,
    marginVertical: 16,
  },
  logoutItem: {
    marginTop: 16,
  },
  logoutLabel: {
    fontFamily: "Inter",
    fontSize: 14,
    color: "#EF4444",
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: PANEL,
  },
  userTextWrap: {
    flex: 1,
  },
  userName: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: CLOUD,
  },
  userTier: {
    fontFamily: "Inter",
    fontSize: 11,
    color: GRAY,
    marginTop: 2,
  },

  // ── Persistent upgrade bar (free users) ──────────────
  upgradeBar: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: GOLD,
    paddingTop: 12,
    paddingHorizontal: 20,
  },
  upgradeLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexShrink: 1,
  },
  upgradeIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "rgba(14,10,22,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  upgradeText: {
    fontFamily: "InterSemiBold",
    fontSize: 14,
    color: DARK,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  upgradeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: DARK,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 16,
    flexShrink: 0,
  },
  upgradeBtnText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    letterSpacing: 0.6,
    color: GOLD,
  },
});
