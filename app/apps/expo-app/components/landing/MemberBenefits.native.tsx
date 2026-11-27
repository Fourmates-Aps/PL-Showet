// eslint-disable-next-line no-restricted-imports -- mirrors the web MemberBenefits, which styles RN primitives directly.
import { Image, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { useScrollFade } from "@/components/landing/useScrollFade";
import { useMembershipBenefits } from "@/api/membershipBenefits";
import { webAsset } from "@/utils/webAsset";
import { antonLineBox } from "@/utils/antonLineBox";

/**
 * Native twin of `MemberBenefits.tsx` (see `NavBar.native.tsx`).
 *
 * Two adaptations: the panel's CSS `linear-gradient(150deg, …)` is drawn with
 * `expo-linear-gradient` along the same axis, and every image path — the bundled
 * fallbacks and the admin-managed `membership_benefits.image` rows alike — is
 * resolved through `webAsset`, because the database stores them root-relative.
 *
 * The hover state is dropped: it can never fire on a touch device.
 */

const GOLD = "#D0AE55";

type Benefit = { image: string; text: string; fit?: "cover" | "contain"; scale?: number };

/* Shown until the admin-managed `membership_benefits` table loads, or when it is
   empty. Same six rows the migration seeds. */
const BENEFITS: Benefit[] = [
  { image: "/images/app/pls-hosts.png", text: "Adgang til alt eksklusivt indhold – både på lyd & video." },
  { image: "/images/app/win-shirts.png", text: "Deltagelse i lodtrækninger om fodboldtrøjer – hver uge!" },
  { image: "/images/app/fixtures.png", text: "Få adgang til alle fordelene i vores gættespil Fixtures." },
  { image: "/images/app/plane-sunset.jpg", text: "Spar op til 10% på fodboldrejser til England." },
  { image: "/images/app/mystery-box.png", text: "Spar 10% på mystery boxes & vintage fodboldtrøjer." },
  { image: "/images/app/wine.jpg", text: "Skarpe barpriser til vores events!" },
];

/* linear-gradient(150deg, #1c0a26 0%, #12001a 55%, #0d0013 100%) — the 150°
   axis resolved to the start/end pair expo-linear-gradient takes. */
const PANEL_COLORS: readonly [string, string, ...string[]] = ["#1c0a26", "#12001a", "#0d0013"];
const PANEL_LOCATIONS: readonly [number, number, ...number[]] = [0, 0.55, 1];
const PANEL_START = { x: 0.25, y: 0.07 };
const PANEL_END = { x: 0.75, y: 0.93 };

/* `hideCta` is kept in the signature but deliberately ignored: the button it
   used to hide is gone on native (see below), and keeping the prop means this
   twin still accepts everything the website's MemberBenefits does, so a shared
   caller cannot break by passing it. */
export const MemberBenefits = (_props: { hideCta?: boolean } = {}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const { data: managed } = useMembershipBenefits();
  const benefits: Benefit[] = managed && managed.length > 0 ? managed : BENEFITS;

  const panelRef = useScrollFade({ y: 32 });

  return (
    <View style={styles.container}>
      <View ref={panelRef} style={[styles.panel, isDesktop && styles.panelDesktop]}>
        <LinearGradient colors={PANEL_COLORS} locations={PANEL_LOCATIONS} start={PANEL_START} end={PANEL_END} style={styles.panelGradient} />

        <Text style={[styles.title, isDesktop && styles.titleDesktop]}>
          Bliv medlem og få eksklusive <Text style={styles.titleGold}>fordele</Text>
        </Text>

        <View style={styles.cardsRow}>
          {benefits.map((b, i) => (
            <View key={`${b.text}-${i}`} style={[styles.card, isDesktop && styles.cardDesktop]}>
              <View style={styles.imageWrap}>
                <Image
                  source={{ uri: webAsset(b.image) }}
                  style={[styles.image, b.scale ? { transform: [{ scale: b.scale }] } : null]}
                  resizeMode={b.fit ?? "cover"}
                  // Admin-uploaded, so any size can arrive (wine.jpg is 3648×5472, 76 MB decoded). Android
                  // decodes network images at full size unless told to resize and crashes past 100 MB.
                  resizeMethod="resize"
                />
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{i + 1}</Text>
                </View>
              </View>
              <Text style={styles.cardText}>{b.text}</Text>
            </View>
          ))}
        </View>

        {/* IAP disabled: the "BLIV MEDLEM" button is removed here, the same as
            on the hero, the nav bar and the pricing page. It pushed to /priser,
            which no longer sells anything in the app — membership is bought on
            the website. The benefit cards above still make the case for joining;
            only the dead call to action is gone.

            The website's own copy (MemberBenefits.tsx) still renders this button
            and still takes `hideCta`; this file is only the phone twin, so the
            site is unchanged. Its `Pressable`, `router` and `IconArrowRight`
            imports were dropped here because nothing live uses them any more —
            restore them along with this block if the button ever comes back.

        {!hideCta && (
          <Pressable
            onPress={() => router.push("/priser")}
            style={[styles.ctaBtn, !isDesktop && styles.ctaBtnMobile]}
            accessibilityRole="button"
          >
            <Text style={styles.ctaText}>BLIV MEDLEM</Text>
            <IconArrowRight size={16} color="#0D0013" />
          </Pressable>
        )} */}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#0D0013",
    paddingVertical: 64,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
  },
  panel: {
    position: "relative",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(208,174,85,0.18)",
    backgroundColor: "#140019",
    padding: 24,
    overflow: "hidden",
  },
  panelDesktop: {
    padding: 40,
  },
  panelGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  title: {
    fontFamily: "Anton",
    fontSize: 24,
    color: "#FAF9FB",
    lineHeight: 30,
    ...antonLineBox(24, 30, 24),
  },
  titleDesktop: {
    fontSize: 30,
    lineHeight: 36,
    marginBottom: 32,
  },
  titleGold: {
    color: GOLD,
  },
  cardsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  card: {
    flexGrow: 1,
    flexBasis: 150,
    minWidth: 140,
    backgroundColor: "#0D0013",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 10,
  },
  cardDesktop: {
    flexGrow: 0,
    flexShrink: 0,
  },
  imageWrap: {
    position: "relative",
    width: "100%",
    aspectRatio: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#08000c",
    marginBottom: 14,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  badge: {
    position: "absolute",
    top: 8,
    left: 8,
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontFamily: "InterBold",
    fontSize: 12,
    color: "#0D0013",
  },
  cardText: {
    fontFamily: "Inter",
    fontSize: 12.5,
    color: "rgba(250,249,251,0.62)",
    lineHeight: 18,
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  ctaBtn: {
    alignSelf: "center",
    marginTop: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  ctaBtnMobile: {
    alignSelf: "stretch",
    marginTop: 24,
  },
  ctaText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: "#0D0013",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
});
