import { useEffect, useRef, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Rabatkoder screen, which styles RN primitives directly.
import { ActivityIndicator, Clipboard, Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconCheck, IconCopy, IconGiftFilled, IconLock, IconStarFilled } from "@tabler/icons-react-native";
// import { router } from "expo-router"; // IAP disabled: only used by the /member CTA
import { useDiscountCodes, type DiscountCode } from "@/api/discountCodes";
import { useIsMember } from "@/utils/useUserProfile";
import { webAsset } from "@/utils/webAsset";

/**
 * Native twin of `rabatkoder.web.tsx`.
 *
 * Two things changed beyond styling, both to match what the site actually does:
 *
 *   • The deals were hard-coded here — three partners baked into the bundle —
 *     while the site reads the admin-managed `discount_codes` table. They now
 *     come from the same query, so adding or editing a code in the dashboard
 *     reaches the app without a release. Admin images are stored root-relative,
 *     so they resolve through `webAsset`.
 *   • A non-member was redirected straight to `/member`. The site shows the page
 *     with a locked card and a "Bliv medlem" call to action instead, which is
 *     what this now does.
 *
 * Copy uses React Native's own `Clipboard`. It is deprecated in favour of
 * `expo-clipboard`, but that is a native module and adding one means a new
 * build; the core API still works on both platforms today.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

interface Deal {
  key: string;
  name: string;
  image: { uri: string } | null;
  imageMode: "cover" | "contain";
  headline: string;
  code?: string;
}

// Discount codes are managed by admins in the dashboard and read from the
// `discount_codes` table. Map a DB row to the card's Deal shape.
const toDeal = (c: DiscountCode): Deal => ({
  key: c.id,
  name: c.name,
  image: c.image ? { uri: webAsset(c.image) as string } : null,
  imageMode: c.image_mode,
  headline: c.headline,
  code: c.code ?? undefined,
});

const DealCard = ({ deal, isDesktop, copied, onCopy }: { deal: Deal; isDesktop: boolean; copied: boolean; onCopy: () => void }) => (
  <View style={[styles.dealCard, isDesktop && styles.dealCardDesktop]}>
    {deal.image && (
      <View style={[styles.dealImageWrap, isDesktop && styles.dealImageWrapDesktop]}>
        <Image
          source={deal.image}
          style={[styles.dealImage, deal.imageMode === "contain" && styles.dealImageContain]}
          resizeMode={deal.imageMode}
        />
      </View>
    )}

    <View style={styles.dealBody}>
      <Text style={styles.dealLabel}>{deal.name}</Text>
      <Text style={styles.dealHeadline}>{deal.headline}</Text>

      {deal.code ? (
        <Pressable style={styles.codePill} onPress={onCopy}>
          <Text style={styles.codeLabel}>Kode:</Text>
          <Text style={styles.codeValue} selectable>
            {deal.code}
          </Text>
          <View style={styles.codeIconBtn}>{copied ? <IconCheck size={16} color={GOLD} /> : <IconCopy size={16} color={GOLD} />}</View>
        </Pressable>
      ) : (
        <View style={styles.giftBtn}>
          <IconGiftFilled size={20} color={GOLD} />
        </View>
      )}
    </View>
  </View>
);

export default function RabatkoderScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 700;
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isMember = useIsMember();
  const { data, isLoading } = useDiscountCodes();
  const deals = (data ?? []).map(toDeal);

  // Clear the pending "copied" reset if the screen goes away first.
  useEffect(() => () => void (resetTimer.current && clearTimeout(resetTimer.current)), []);

  const copyCode = (key: string, code: string) => {
    Clipboard.setString(code);
    setCopiedKey(key);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1600);
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / RABATKODER</Text>
        <Text style={styles.h1}>Rabatkoder</Text>
        <Text style={styles.subtitle}>Som medlem af PL Showet får du adgang til eksklusive rabatter hos vores samarbejdspartnere.</Text>

        {!isMember ? (
          <View style={styles.lockedCard}>
            <View style={styles.lockedIcon}>
              <IconLock size={24} color={GOLD} />
            </View>
            <Text style={styles.lockedTitle}>Kun for medlemmer</Text>
            {/* IAP disabled: prompt and button commented out. "Kun for medlemmer"
                above still explains why the section is locked. */}
            {/* <Text style={styles.lockedText}>
              Bliv medlem af PL Showet for at få adgang til eksklusive rabatter hos vores samarbejdspartnere.
            </Text>
            <Pressable style={styles.lockedCta} onPress={() => {}}>
              <Text style={styles.lockedCtaText}>Bliv medlem</Text>
            </Pressable> */}
          </View>
        ) : isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={GOLD} />
          </View>
        ) : deals.length > 0 ? (
          <View style={styles.dealsList}>
            {deals.map((deal) => (
              <DealCard
                key={deal.key}
                deal={deal}
                isDesktop={isDesktop}
                copied={copiedKey === deal.key}
                onCopy={() => deal.code && copyCode(deal.key, deal.code)}
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Der er ingen rabatkoder lige nu — kom snart tilbage!</Text>
          </View>
        )}

        <View style={styles.notice}>
          <View style={styles.noticeIcon}>
            <IconStarFilled size={18} color={GOLD} />
          </View>
          <View style={styles.noticeTextWrap}>
            <Text style={styles.noticeTitle}>Flere rabatter er på vej!</Text>
            <Text style={styles.noticeSub}>Vi arbejder løbende på at få endnu flere eksklusive fordele til dig som medlem.</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: DARK,
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 80,
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  innerDesktop: {
    paddingHorizontal: 40,
    paddingTop: 32,
  },
  breadcrumb: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
    marginBottom: 10,
  },
  h1: {
    fontFamily: "Anton",
    fontSize: 32,
    color: CLOUD,
    marginBottom: 10,
  },
  subtitle: {
    fontFamily: "Inter",
    fontSize: 14,
    color: GRAY,
    lineHeight: 22,
    marginBottom: 32,
    maxWidth: 560,
  },

  dealsList: {
    flexDirection: "column",
    gap: 16,
    marginBottom: 32,
  },
  dealCard: {
    flexDirection: "column",
    backgroundColor: PANEL,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
  },
  dealCardDesktop: {
    flexDirection: "row",
  },
  dealImageWrap: {
    width: "100%",
    height: 160,
    backgroundColor: "#12001a",
    alignItems: "center",
    justifyContent: "center",
  },
  dealImageWrapDesktop: {
    width: 260,
    height: "auto",
    flexShrink: 0,
  },
  dealImage: {
    width: "100%",
    height: "100%",
  },
  dealImageContain: {
    width: "72%",
    height: "72%",
  },
  dealBody: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    gap: 10,
  },
  dealLabel: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
  },
  dealHeadline: {
    fontFamily: "InterSemiBold",
    fontSize: 19,
    lineHeight: 26,
    color: CLOUD,
  },
  loading: {
    paddingVertical: 60,
    alignItems: "center",
    marginBottom: 32,
  },
  emptyState: {
    backgroundColor: PANEL,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 28,
    alignItems: "center",
    marginBottom: 32,
  },
  emptyText: {
    fontFamily: "Inter",
    fontSize: 14,
    color: GRAY,
    textAlign: "center",
  },
  lockedCard: {
    backgroundColor: PANEL,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 32,
    alignItems: "center",
    gap: 12,
  },
  lockedIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  lockedTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD },
  lockedText: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center", lineHeight: 21, maxWidth: 380 },
  lockedCta: { marginTop: 8, backgroundColor: GOLD, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 30 },
  lockedCtaText: { fontFamily: "Anton", fontSize: 15, letterSpacing: 0.5, color: DARK },
  codePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 6,
    alignSelf: "flex-start",
    backgroundColor: "rgba(0,0,0,0.35)",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
  },
  codeLabel: {
    fontFamily: "Inter",
    fontSize: 13,
    color: GRAY,
  },
  codeValue: {
    fontFamily: "InterSemiBold",
    fontSize: 14,
    color: GOLD,
    letterSpacing: 0.5,
  },
  codeIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 7,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  giftBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },

  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: PANEL,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 20,
  },
  noticeIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  noticeTextWrap: {
    flex: 1,
  },
  noticeTitle: {
    fontFamily: "InterSemiBold",
    fontSize: 14,
    color: CLOUD,
    marginBottom: 2,
  },
  noticeSub: {
    fontFamily: "Inter",
    fontSize: 12.5,
    color: GRAY,
  },
});
