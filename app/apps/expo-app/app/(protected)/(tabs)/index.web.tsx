import { useEffect, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- web home styles RN primitives directly (matches sibling web screens).
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { IconArrowRight, IconX } from "@tabler/icons-react-native";
import { useUserProfile, useUserProfileId } from "@/api/profile";
import { useFixturesLatestRound, useFixturesMatchdays } from "@/api/fixtures";
import { useCurrentDraw } from "@/api/draws";
import { BrandedLoader } from "@/components/BrandedLoader";
import { Fixture } from "@/components/fixtures/Fixture";
import { webAsset } from "@/utils/webAsset";

// Destinations not yet wired — fill these in to light up the tile/button.
const LINKS = {
  playerVote: "/hairplant", // banner → hairplant partner page
  events: "/events", // Events tile → events page
};

// Hairplant partner banner assets (real media; cut-out via rembg, official wordmark from hairplant.dk).
const HOSTS_CUTOUT = "/images/hairplant/hosts-cutout.png";
const HAIRPLANT_LOGO = "/images/hairplant/hairplant-wordmark-white.png";
const HP_STADIUM = "/images/hairplant/stadium.jpg";
// Hairplant partner brand palette (sampled from their mockup / hairplant.dk).
const HP_DARK = "#1E3233";
const HP_OLIVE = "#DADC9D";
const HP_BORDER = "rgba(218,220,157,0.3)";

const DESKTOP = 900; // matches the shell's sidebar breakpoint
const SIDEBAR_W = 256; // shell sidebar width — the sticky bar clears it on desktop

const openHref = (href: string) => {
  if (!href) return;
  if (href.startsWith("/")) router.push(href as never);
  else Linking.openURL(href);
};

type Feature = { key: string; label: string; img: string; href: string };
const FEATURES: Feature[] = [
  { key: "podcasts", label: "Podcasts", img: "/images/app/feat-podcasts.jpg", href: "/podcasts" },
  { key: "rejser", label: "Rejser", img: "/images/app/feat-rejser.jpg", href: "/rejser" },
  { key: "shop", label: "Shop", img: "/images/app/feat-shop.jpg", href: "/shop" },
  { key: "events", label: "Events", img: "/images/app/feat-events.jpg", href: LINKS.events },
  { key: "lodtraekninger", label: "Lodtrækninger", img: "/images/hairplant/jerseys.png", href: "/lykkehjul" },
  { key: "rabatter", label: "Rabatter", img: "/images/app/become-member-3.jpg", href: "/rabatkoder" },
];

const FeatureTile = ({ feature, desktop }: { feature: Feature; desktop: boolean }) => {
  const soon = !feature.href;
  return (
    <Pressable
      style={[styles.tile, desktop ? styles.tileDesktop : styles.tileMobile, soon && styles.tileSoon]}
      disabled={soon}
      onPress={() => openHref(feature.href)}
      accessibilityRole="button"
    >
      <Image source={{ uri: webAsset(feature.img) }} style={styles.tileImg} resizeMode="cover" />
      <LinearGradient colors={["rgba(10,7,16,0.12)", "rgba(10,7,16,0.5)", "rgba(10,7,16,0.12)"]} locations={[0, 0.5, 1]} style={styles.tileScrim} />
      <View style={styles.tileFoot}>
        <Text style={[styles.tileLabel, desktop && styles.tileLabelDesktop]} numberOfLines={2}>
          {feature.label}
        </Text>
        {soon && (
          <View style={styles.soonTag}>
            <Text style={styles.soonTagText}>Snart</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
};

const pad = (n: number) => String(n).padStart(2, "0");

const CountdownBar = ({ target, title, offset, onClose }: { target: number; title: string; offset: number; onClose: () => void }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const ms = target - now;
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return (
    /* Same link as native: the bar opens the draw it is counting down to. The
       nested close button swallows its own click, so it never navigates. */
    <Pressable
      style={[styles.cdBar, { left: offset }]}
      onPress={() => router.push("/lykkehjul")}
      accessibilityRole="button"
      accessibilityLabel={`Naeste lodtraekning: ${title}. Aabn lodtraekninger.`}
    >
      <Text style={styles.cdTime}>{ms <= 0 ? "TRÆKKES SNART" : `${d}D ${pad(h)}T ${pad(m)}M ${pad(s)}S`}</Text>
      <Text style={styles.cdLabel} numberOfLines={1}>
        NÆSTE LODTRÆKNING: {title}
      </Text>
      <Pressable style={styles.cdClose} onPress={onClose} accessibilityLabel="Luk">
        <IconX size={18} color={INK} strokeWidth={2.5} />
      </Pressable>
    </Pressable>
  );
};

export default function Home() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP;

  const { data: profile, isLoading } = useUserProfile();
  const { data: round } = useFixturesLatestRound();
  const { data: currentDraw } = useCurrentDraw();

  const userId = useUserProfileId();
  const { data: matchdays = [] } = useFixturesMatchdays({
    roundNumber: round?.number,
    seasonId: round?.season_id,
    userId,
  });
  // Home teaser: first matches of the round (3 on desktop, 2 on mobile), non-interactive (whole card → Fixtures).
  const previewMatches = matchdays.flatMap(([, day]) => day).slice(0, isDesktop ? 3 : 2);

  const [drawClosed, setDrawClosed] = useState(false);

  if (isLoading) {
    return (
      <View style={[styles.page, styles.loadingPage]}>
        <BrandedLoader size={84} label="Henter din profil" />
      </View>
    );
  }

  const firstName = (profile?.public_name || profile?.full_name || "ven").trim().split(/\s+/)[0];
  const drawTime = currentDraw?.prize?.draw_time;
  const drawTitle = currentDraw?.prize?.title ?? "Ugentlig lodtrækning";

  return (
    <View style={styles.page}>
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <Text style={styles.hi}>Hej {firstName}</Text>

          {/* Fixtures hero — top 3 match bars only, whole card redirects to Fixtures */}
          <Pressable style={styles.hero} onPress={() => router.push("/fixtures" as never)} accessibilityRole="button">
            {previewMatches.length > 0 ? (
              <View pointerEvents="none" style={styles.preview}>
                {previewMatches.map((f) => (
                  <View key={f.id} style={styles.matchRow}>
                    <Fixture match={f} userId={userId} isOverview />
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.heroEmpty}>Gæt resultaterne i denne runde og saml point.</Text>
            )}
            <View pointerEvents="none" style={styles.heroCtaWrap}>
              <View style={styles.heroCta}>
                <Text style={styles.heroCtaText}>Spil Fixtures</Text>
              </View>
            </View>
          </Pressable>

          {/* Hairplant sponsor vote banner — pitch-style card + cut-out hosts (platform gold/dark) */}
          <Pressable style={styles.vote} onPress={() => openHref(LINKS.playerVote)} disabled={!LINKS.playerVote} accessibilityRole="button">
            {/* Clipped pitch background (dark + gold floodlight glows) */}
            <View style={styles.voteBg} pointerEvents="none" />
            {/* Cut-out hosts — pops above the card top on the right */}
            <Image source={{ uri: webAsset(HOSTS_CUTOUT) }} style={[styles.voteHosts, isDesktop && styles.voteHostsWide]} resizeMode="contain" />
            <View style={styles.voteBody}>
              <Text style={[styles.voteTitle, isDesktop && styles.voteTitleWide]}>
                STEM PÅ{"\n"}
                <Text style={styles.voteAccent}>UGENS SPILLER</Text>
                {"\n"}I PL & VIND PRÆMIER!
              </Text>
              <View style={styles.voteCtaRow}>
                <View style={styles.voteCta}>
                  <Text style={styles.voteCtaText}>{LINKS.playerVote ? "STEM NU" : "ÅBNER SNART"}</Text>
                </View>
                <Image source={{ uri: webAsset(HAIRPLANT_LOGO) }} style={styles.voteLogo} resizeMode="contain" />
              </View>
            </View>
          </Pressable>

          {/* PL-Quizzen */}
          <Pressable style={styles.quiz} onPress={() => router.push("/quiz" as never)} accessibilityRole="button">
            <Text style={styles.quizText}>PL-Quizzen</Text>
            <IconArrowRight size={20} color={INK} />
          </Pressable>

          {/* Features */}
          <View style={styles.section}>
            <Text style={styles.sectionKicker}>Udforsk</Text>
            <Text style={styles.sectionTitle}>Alle funktioner</Text>
            <View style={styles.grid}>
              {FEATURES.map((f) => (
                <FeatureTile key={f.key} feature={f} desktop={isDesktop} />
              ))}
            </View>
          </View>

          {/* Secondary */}
          <View style={styles.pills}>
            <Pressable style={[styles.pill, styles.pillGold]} onPress={() => router.push("/medlemskort" as never)}>
              <Text style={[styles.pillText, styles.pillTextGold]} numberOfLines={1}>
                Medlemskort
              </Text>
            </Pressable>
            <Pressable style={styles.pill} onPress={() => router.push("/settings" as never)}>
              <Text style={styles.pillText} numberOfLines={1}>
                Indstillinger
              </Text>
            </Pressable>
            <Pressable style={styles.pill} onPress={() => router.push("/settings/subscription" as never)}>
              <Text style={styles.pillText} numberOfLines={1}>
                Abonnement
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {!!drawTime && !drawClosed && (
        <CountdownBar
          target={new Date(drawTime).getTime()}
          title={drawTitle}
          offset={isDesktop ? SIDEBAR_W : 0}
          onClose={() => setDrawClosed(true)}
        />
      )}
    </View>
  );
}

const INK = "#0E0A16";
const SLATE = "#171320";
const GOLD = "#E8C65A";
const CLOUD = "#F5F3F8";
const MUTED = "#9A93A6";
const BORDER = "rgba(255,255,255,0.08)";
const GOLD_BORDER = "rgba(232,198,90,0.38)";

// Cross-platform elevation: shadow* / elevation drive native; _web.boxShadow drives web.
const CARD_SHADOW = { shadowColor: "#000", shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.45, shadowRadius: 24, elevation: 10 };
const GOLD_SHADOW = { shadowColor: GOLD, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.4, shadowRadius: 20, elevation: 8 };

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: INK },
  loadingPage: { alignItems: "center", justifyContent: "center", minHeight: 400 },
  pageContent: { flexGrow: 1, paddingBottom: 96 },
  inner: { paddingHorizontal: 20, paddingTop: 20, gap: 20 },
  innerDesktop: { maxWidth: 1100, width: "100%", alignSelf: "center", paddingHorizontal: 40, paddingTop: 28, gap: 24 },

  hi: { fontFamily: "Anton", fontSize: 26, color: CLOUD, letterSpacing: 0.3 },

  // Fixtures hero
  hero: {
    backgroundColor: "rgba(20,15,30,0.22)",
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 20,
    padding: 20,
    gap: 10,
    ...CARD_SHADOW,
    _web: { cursor: "pointer" as never, boxShadow: "0 0 0 1px rgba(232,198,90,0.12), 0 24px 54px -18px rgba(0,0,0,0.9)" as never },
  },
  heroHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroKicker: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.4, color: GOLD },
  heroEmpty: { fontFamily: "Inter", fontSize: 14, color: MUTED, lineHeight: 21, paddingVertical: 4 },

  // Top-3 preview — blurred backdrop behind the floating CTA.
  preview: { gap: 10, _web: { filter: "blur(2.5px)" as never } },
  matchdayHeader: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 2, marginBottom: 12 },
  matchdayLine: { flex: 1, height: 1, backgroundColor: BORDER },
  matchdayTitle: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: MUTED, textTransform: "uppercase" },
  matchRow: { marginBottom: 10 },

  // Floating CTA — centered overlay over the match bars (whole card still redirects).
  heroCtaWrap: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", zIndex: 5 },
  heroCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(10,7,16,0.92)",
    borderWidth: 1.5,
    borderColor: GOLD,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 24,
    ...GOLD_SHADOW,
    _web: { boxShadow: "0 10px 30px -8px rgba(0,0,0,0.9), 0 0 0 4px rgba(10,7,16,0.6)" as never },
  },
  heroCtaText: { fontFamily: "Anton", fontSize: 15, letterSpacing: 0.6, color: GOLD, textTransform: "uppercase" },
  heroNote: { fontFamily: "Inter", fontSize: 13, color: MUTED },

  // Hairplant vote banner — pitch card + cut-out hosts (gold/dark)
  vote: {
    position: "relative",
    minHeight: 160,
    borderWidth: 1,
    borderColor: HP_BORDER,
    borderRadius: 18,
    ...CARD_SHADOW,
    _web: { cursor: "pointer" as never, overflow: "visible" as never, boxShadow: "0 20px 46px -20px rgba(0,0,0,0.85)" as never },
  },
  // Clipped background: hairplant teal + faint olive floodlight glows (echoes a lit pitch).
  voteBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 18,
    backgroundColor: HP_DARK,
    overflow: "hidden",
    _web: {
      backgroundImage:
        `radial-gradient(70% 90% at 12% -15%, rgba(218,220,157,0.16), rgba(218,220,157,0) 60%), radial-gradient(70% 90% at 88% -15%, rgba(218,220,157,0.12), rgba(218,220,157,0) 60%), linear-gradient(180deg, rgba(39,68,63,0.86) 0%, rgba(21,40,42,0.93) 100%), url("${HP_STADIUM}")` as never,
      backgroundSize: "auto, auto, auto, cover" as never,
      backgroundPosition: "center, center, center, 50% 32%" as never,
      backgroundRepeat: "no-repeat" as never,
    } as never,
  },
  // Cut-out hosts, bottom-anchored on the right, taller than the card so heads pop above its top edge.
  voteHosts: { position: "absolute", right: 2, bottom: 0, height: 186, width: 168, zIndex: 1 },
  voteHostsWide: { right: 20, height: 224, width: 202 },
  voteBody: { flex: 1, gap: 14, padding: 22, justifyContent: "center", zIndex: 2, maxWidth: "58%" },
  voteTitle: { fontFamily: "Anton", fontSize: 20, lineHeight: 23, letterSpacing: 0.3, color: CLOUD, textTransform: "uppercase" },
  voteTitleWide: { fontSize: 26, lineHeight: 29 },
  voteAccent: { color: HP_OLIVE },
  voteCtaRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  voteCta: { backgroundColor: HP_OLIVE, borderRadius: 999, paddingVertical: 11, paddingHorizontal: 26 },
  voteCtaText: { fontFamily: "Anton", fontSize: 14, letterSpacing: 0.6, color: HP_DARK },
  voteLogo: { width: 72, height: 20 },

  // PL-Quizzen
  quiz: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: GOLD,
    borderRadius: 16,
    paddingVertical: 20,
    ...GOLD_SHADOW,
    _web: { cursor: "pointer" as never, boxShadow: "0 18px 42px -14px rgba(232,198,90,0.55)" as never },
  },
  quizText: { fontFamily: "Anton", fontSize: 24, letterSpacing: 1, color: INK },

  // Features (photo tiles)
  section: { gap: 4 },
  sectionKicker: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.4, color: GOLD },
  sectionTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD, marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: {
    aspectRatio: 1.05,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: SLATE,
    justifyContent: "center",
    ...CARD_SHADOW,
    _web: { cursor: "pointer" as never, boxShadow: "0 16px 34px -18px rgba(0,0,0,0.8)" as never },
  },
  tileMobile: { flexBasis: "47%", flexGrow: 1, minWidth: 150 },
  tileDesktop: { flexBasis: "31%", flexGrow: 1, minWidth: 220 },
  tileSoon: { _web: { cursor: "default" as never } },
  tileImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  tileScrim: { ...StyleSheet.absoluteFillObject },
  tileFoot: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 16, zIndex: 2 },
  tileLabel: {
    fontFamily: "Anton",
    fontSize: 21,
    color: CLOUD,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    textAlign: "center",
    _web: { textShadow: "0 2px 16px rgba(0,0,0,0.95), 0 1px 4px rgba(0,0,0,0.9)" as never },
  },
  tileLabelDesktop: { fontSize: 30, letterSpacing: 0.8 },
  soonTag: { backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  soonTagText: { fontFamily: "InterSemiBold", fontSize: 9, letterSpacing: 0.4, color: CLOUD },

  // Secondary pills
  pills: { flexDirection: "row", gap: 8 },
  pill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    _web: { cursor: "pointer" as never },
  },
  pillGold: { backgroundColor: GOLD, borderColor: GOLD },
  pillText: { fontFamily: "InterSemiBold", fontSize: 13, color: GOLD, letterSpacing: 0.2, textAlign: "center" },
  pillTextGold: { color: INK },

  // Countdown bar (clears the sidebar on desktop via `offset`)
  cdBar: {
    position: "absolute",
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: GOLD,
    paddingVertical: 12,
    paddingHorizontal: 20,
    _web: { position: "fixed" as never, boxShadow: "0 -8px 24px rgba(0,0,0,0.4)" as never, cursor: "pointer" as never },
  },
  cdTime: { fontFamily: "Anton", fontSize: 15, letterSpacing: 0.5, color: INK },
  cdLabel: { flex: 1, fontFamily: "InterSemiBold", fontSize: 12.5, letterSpacing: 0.5, color: "rgba(14,10,22,0.82)" },
  cdClose: {
    width: 30,
    height: 30,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "rgba(14,10,22,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
});
