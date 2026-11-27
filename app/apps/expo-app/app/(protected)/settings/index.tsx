import { ReactNode } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Indstillinger screen, which styles RN primitives directly.
import { Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import {
  IconBell,
  IconChevronRight,
  IconCreditCard,
  IconInfoCircle,
  IconLock,
  IconLogout,
  IconMessageCircle,
  IconRss,
  IconShieldCheck,
  IconStar,
  IconUser,
} from "@tabler/icons-react-native";
import { Avatar } from "@/components/Avatar";
import { useProfile, useUserProfileId } from "@/api/profile";
import { useConfig } from "@/utils/useConfig";
import { useIsMember } from "@/utils/useUserProfile";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { useSignOut } from "@/auth/signOut";
import { isWeb } from "@/utils/isIOS";

/**
 * Native twin of `settings/index.web.tsx` — the settings hub.
 *
 * Same profile card, same grouped rows, same legal links and log-out button. Two
 * rows have no web counterpart and are kept from the screen this replaces, both
 * behind the flags that already gated them:
 *
 *   • Notifikationer — push permissions and topic toggles, which only exist on a
 *     device (`config.isNotificationsEnabled`).
 *   • Teknisk info — build, runtime and update channel, used for support.
 *
 * The legal links now open the app's own `/privatlivspolitik` and `/betingelser`
 * screens, as the site does, instead of leaving for the website in a browser.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const RED = "#F87171";
const BORDER = "rgba(255,255,255,0.08)";
const GOLD_SOFT = "rgba(242,201,76,0.12)";

type RowProps = {
  icon: ReactNode;
  label: string;
  sublabel?: string;
  onPress: () => void;
  last?: boolean;
  accent?: boolean;
};

const Row = ({ icon, label, sublabel, onPress, last, accent }: RowProps) => (
  <Pressable style={[styles.row, !last && styles.rowDivider]} onPress={onPress}>
    <View style={[styles.rowIcon, accent && styles.rowIconAccent]}>{icon}</View>
    <View style={styles.rowText}>
      <Text style={[styles.rowLabel, accent && styles.rowLabelAccent]}>{label}</Text>
      {!!sublabel && <Text style={styles.rowSub}>{sublabel}</Text>}
    </View>
    <IconChevronRight size={18} color={GRAY} />
  </Pressable>
);

/**
 * Settings is presented as a modal (`presentation: "modal"` in the protected
 * layout), while these legal pages live in the root stack. On iOS a modal is
 * drawn in its own layer above the stack, so pushing from inside it placed the
 * page *underneath* the sheet, which stayed open on top.
 *
 * Close the sheet first, then open the page. `dismissAll` is the call this app
 * already uses to leave these modals (see the offboarding screens); one is enough
 * here because Settings is a single modal level. Back from the page then returns
 * to wherever the sheet was opened from.
 */
const openLegalPage = (href: "/privatlivspolitik" | "/betingelser") => {
  router.dismissAll();
  router.push(href);
};

export default function Settings() {
  const userId = useUserProfileId();
  const { data: profile } = useProfile(userId);
  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const { signOut } = useSignOut();
  /* `isInAppPurchasesEnabled` no longer read: the app does not sell memberships. */
  const { isNotificationsEnabled, isContactSupportEnabled } = useConfig();

  const displayName = profile?.public_name ?? "Bruger";
  /* IN-APP PURCHASE DISABLED — memberships are bought on plshowet.dk. A member
     still sees "Abonnement" to manage what they have; a free user is no longer
     offered "Bliv medlem", because the app does not sell anything.
     Original: `const showMembership = isInAppPurchasesEnabled || isMember;` */
  const showMembership = isMember;
  const showNotifications = isNotificationsEnabled && !isWeb;

  const handleMembership = () => {
    if (isMember) {
      router.push("/settings/subscription");
      return;
    }
    subscribe({ source: "settings" });
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={styles.container}>
        <Text style={styles.h1}>Indstillinger</Text>
        <Text style={styles.subtitle}>Administrer din profil, dit medlemskab og dine præferencer.</Text>

        {/* Profile summary */}
        <Pressable style={styles.profileCard} onPress={() => router.push("/settings/account")}>
          <Avatar profile={profile} size="xxl" />
          <View style={styles.profileText}>
            <Text style={styles.profileName} numberOfLines={1}>
              {displayName}
            </Text>
            <View style={[styles.pill, isMember ? styles.pillGold : styles.pillMuted]}>
              {isMember && <IconShieldCheck size={12} color={DARK} />}
              <Text style={[styles.pillText, isMember ? styles.pillTextGold : styles.pillTextMuted]}>
                {isMember ? "Premium medlem" : "Gratis bruger"}
              </Text>
            </View>
          </View>
          <IconChevronRight size={20} color={GRAY} />
        </Pressable>

        {/* Konto */}
        <Text style={styles.groupLabel}>KONTO</Text>
        <View style={styles.group}>
          <Row
            icon={<IconUser size={18} color={GOLD} />}
            label="Profil"
            sublabel="Billede, email og profiloplysninger"
            onPress={() => router.push("/settings/account")}
          />
          <Row
            icon={<IconStar size={18} color={GOLD} />}
            label="Favorithold"
            sublabel="Vælg dit hold — eller intet hold"
            onPress={() => router.push("/settings/select-club")}
          />
          <Row
            icon={<IconLock size={18} color={GOLD} />}
            label="Adgangskode"
            sublabel="Skift din adgangskode"
            onPress={() => router.push("/settings/password")}
            last={!showNotifications}
          />
          {/* Device-only. */}
          {showNotifications && (
            <Row
              icon={<IconBell size={18} color={GOLD} />}
              label="Notifikationer"
              sublabel="Vælg hvad du vil have besked om"
              onPress={() => router.push("/settings/notifications")}
              last
            />
          )}
        </View>

        {/* Medlemskab */}
        {showMembership && (
          <>
            <Text style={styles.groupLabel}>MEDLEMSKAB</Text>
            <View style={styles.group}>
              <Row
                icon={<IconCreditCard size={18} color={isMember ? GOLD : DARK} />}
                label={isMember ? "Abonnement" : "Bliv medlem"}
                sublabel={isMember ? "Administrer dit medlemskab" : "Lås op for alt indhold og en lang række fordele & rabatter!"}
                onPress={handleMembership}
                accent={!isMember}
                last={!isMember}
              />
              {/* The private podcast feed is a membership benefit and the screen
                  only has anything to show a member, so the row follows the same
                  rule rather than leading somewhere empty. */}
              {isMember && (
                <Row
                  icon={<IconRss size={18} color={GOLD} />}
                  label="Podcast-feed"
                  sublabel="Lyt til alle afsnit i din egen podcast-app"
                  onPress={() => router.push("/settings/podcast-feed")}
                  last
                />
              )}
            </View>
          </>
        )}

        {/* Support */}
        {isContactSupportEnabled && (
          <>
            <Text style={styles.groupLabel}>SUPPORT</Text>
            <View style={styles.group}>
              <Row
                icon={<IconMessageCircle size={18} color={GOLD} />}
                label="Kontakt support"
                sublabel="Få hjælp fra PL Showet-teamet"
                onPress={() => router.push("/settings/contact")}
                last={isWeb}
              />
              {/* Device-only: build, runtime and update channel. */}
              {!isWeb && (
                <Row
                  icon={<IconInfoCircle size={18} color={GOLD} />}
                  label="Teknisk info"
                  sublabel="Version og teknisk information om appen"
                  onPress={() => router.push("/settings/about")}
                  last
                />
              )}
            </View>
          </>
        )}

        {/* Legal */}
        <View style={styles.legalRow}>
          <Pressable onPress={() => openLegalPage("/privatlivspolitik")}>
            <Text style={styles.legalLink}>Privatlivspolitik</Text>
          </Pressable>
          <View style={styles.legalDot} />
          <Pressable onPress={() => openLegalPage("/betingelser")}>
            <Text style={styles.legalLink}>Betingelser</Text>
          </Pressable>
        </View>

        {/* Log out */}
        <Pressable style={styles.logout} onPress={signOut}>
          <IconLogout size={18} color={RED} />
          <Text style={styles.logoutText}>Log ud</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  container: { paddingHorizontal: 20, paddingTop: 28 },
  h1: { fontFamily: "Anton", fontSize: 30, color: CLOUD, marginBottom: 8 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 24, maxWidth: 520 },

  // Profile card
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 18,
    marginBottom: 28,
  },
  profileText: { flex: 1, minWidth: 0, gap: 8 },
  profileName: { fontFamily: "Anton", fontSize: 20, color: CLOUD },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
    alignSelf: "flex-start",
  },
  pillGold: { backgroundColor: GOLD },
  pillMuted: { backgroundColor: "rgba(255,255,255,0.06)" },
  pillText: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 0.3 },
  pillTextGold: { color: DARK },
  pillTextMuted: { color: GRAY },

  // Groups
  groupLabel: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.6, color: GRAY, marginBottom: 10, marginLeft: 4 },
  group: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 26,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 15, paddingHorizontal: 16 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: BORDER },
  rowIcon: { width: 38, height: 38, borderRadius: 11, backgroundColor: GOLD_SOFT, alignItems: "center", justifyContent: "center" },
  rowIconAccent: { backgroundColor: GOLD },
  rowText: { flex: 1, minWidth: 0 },
  rowLabel: { fontFamily: "InterSemiBold", fontSize: 15, color: CLOUD },
  rowLabelAccent: { color: GOLD },
  rowSub: { fontFamily: "Inter", fontSize: 12.5, color: GRAY, marginTop: 2 },

  // Legal
  legalRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 4, marginBottom: 24 },
  legalLink: { fontFamily: "Inter", fontSize: 13, color: GRAY, textDecorationLine: "underline" },
  legalDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.25)" },

  // Log out
  logout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(248,113,113,0.1)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.28)",
    borderRadius: 12,
    paddingVertical: 15,
  },
  logoutText: { fontFamily: "InterSemiBold", fontSize: 14, color: RED, letterSpacing: 0.3 },
});
